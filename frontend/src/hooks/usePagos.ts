'use client';

import * as XLSX from 'xlsx';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import {
	pagosApi,
	type PagosGenerarParams,
	type PagosGenerarResponse,
	type PagosActualizarResponse,
} from '@/lib/api';

// ─── Excel parser ─────────────────────────────────────────────────────────────

export interface PlanillaRowData {
	rowData: Record<string, unknown>[];
	colDefs: ColDef[];
	totalEmpleados: number;
}

const currencyFormatter = (params: ValueFormatterParams) => {
	const v = params.value;
	if (v === null || v === undefined || v === '') return '-';
	const n = Number(v);
	if (isNaN(n)) return String(v);
	return `S/ ${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
};

const numFormatter = (params: ValueFormatterParams) => {
	const v = params.value;
	if (v === null || v === undefined || v === '') return '-';
	const n = Number(v);
	return isNaN(n) ? String(v) : String(n);
};

async function parsePlanillaExcel(blob: Blob): Promise<PlanillaRowData> {
	const buffer = await blob.arrayBuffer();
	const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
	const ws = wb.Sheets[wb.SheetNames[0]];

	const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
		header: 1,
		defval: null,
		raw: true,
	});

	// Dynamically locate the column header row by finding the row that contains
	// a cell equal to "DNI". This is robust against ExcelJS skipping empty rows
	// 1-2 and any future structure changes.
	let headerRowIdx = -1;
	for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
		const row = rawRows[i] as unknown[];
		const hasDni = row.some(
			(cell) =>
				cell !== null &&
				cell !== undefined &&
				String(cell).toUpperCase().trim() === 'DNI'
		);
		if (hasDni) {
			headerRowIdx = i;
			break;
		}
	}

	if (headerRowIdx === -1) return { rowData: [], colDefs: [], totalEmpleados: 0 };

	const groupRowIdx = headerRowIdx - 1; // group headers (ASISTENCIA, INGRESOS…) sit one row above
	const dataStartIdx = headerRowIdx + 1;

	const headerRow = rawRows[headerRowIdx] as unknown[];
	const groupRow = (groupRowIdx >= 0 ? rawRows[groupRowIdx] : []) as unknown[];

	// Extract non-empty columns preserving their original Excel column index
	const columns = headerRow
		.map((h, idx) => ({ idx, header: h ? String(h).trim() : '' }))
		.filter((c) => c.header !== '');

	// Build AG Grid colDefs using POSITION in the filtered columns array (pos),
	// not the raw Excel column index, for formatting decisions.
	// Expected column order (pos 0-based):
	//   0: ITEM · 1: DNI · 2: APELLIDOS Y NOMBRES · 3: SISTEMA PENSIÓN
	//   4: CÓDIGO AFP/SNP · 5: TOTAL DÍAS MES · 6: DÍAS TRABAJADOS
	//   7+: monetary fields
	const colDefs: ColDef[] = columns.map((col, pos) => {
		const isPinned = pos === 1 || pos === 2; // DNI and APELLIDOS pinned left
		const isText   = pos < 5;               // first 5 cols are text
		const isDay    = pos === 5 || pos === 6; // integer day counts

		return {
			field: `c${col.idx}`,
			headerName: col.header,
			width: pos === 2 ? 240 : isText ? 120 : 105,
			pinned: isPinned ? ('left' as const) : undefined,
			type: isText ? undefined : 'numericColumn',
			valueFormatter: isText ? undefined : isDay ? numFormatter : currencyFormatter,
			filter: isText,
			floatingFilter: isText,
			sortable: true,
			resizable: true,
		};
	});

	// Build column groups using the group header row (one row above column headers)
	const groupedColDefs = buildColumnGroups(columns, colDefs, groupRow);

	// Data rows: start after header, filter out TOTALES row and empty rows
	const dniColIdx  = columns[1]?.idx;   // DNI is the 2nd visible column (pos 1)
	const itemColIdx = columns[0]?.idx;   // ITEM is the 1st visible column (pos 0)

	const dataRows = rawRows.slice(dataStartIdx).filter((row) => {
		const arr = row as unknown[];
		const dniCell = dniColIdx !== undefined ? arr[dniColIdx] : null;
		if (dniCell === null || dniCell === undefined || dniCell === '') return false;
		const itemCell = String(itemColIdx !== undefined ? (arr[itemColIdx] ?? '') : '').toUpperCase();
		return !itemCell.includes('TOTAL');
	});

	const rowData = dataRows.map((row) => {
		const arr = row as unknown[];
		const obj: Record<string, unknown> = {};
		columns.forEach((c) => {
			obj[`c${c.idx}`] = arr[c.idx];
		});
		return obj;
	});

	return { rowData, colDefs: groupedColDefs, totalEmpleados: rowData.length };
}

// Build column groups from the group header row
function buildColumnGroups(
	columns: { idx: number; header: string }[],
	flatDefs: ColDef[],
	groupRow: unknown[]
): ColDef[] {
	// Map column index → group name
	let currentGroup = '';
	const colGroupMap: Record<number, string> = {};
	(groupRow as unknown[]).forEach((cell, idx) => {
		if (cell !== null && cell !== undefined && String(cell).trim() !== '')
			currentGroup = String(cell).trim();
		colGroupMap[idx] = currentGroup;
	});

	// Group colDefs by group name, preserving order
	const groups: Map<string, ColDef[]> = new Map();
	columns.forEach((col, i) => {
		const group = colGroupMap[col.idx] || '';
		if (!groups.has(group)) groups.set(group, []);
		groups.get(group)!.push(flatDefs[i]);
	});

	// Build final colDef list with group headers where applicable
	const result: ColDef[] = [];
	groups.forEach((children, groupName) => {
		if (!groupName) {
			result.push(...children);
		} else {
			result.push({
				headerName: groupName,
				children,
			} as ColDef);
		}
	});

	return result;
}

// ─── Query key ───────────────────────────────────────────────────────────────

const PLANILLA_KEY = 'planilla-mensual';

// ─── Hooks ───────────────────────────────────────────────────────────────────

/** Downloads and parses the monthly payroll Excel for display in AG Grid */
export const usePlanillaMensual = (mes: number, anio: number) => {
	return useQuery<PlanillaRowData, Error>({
		queryKey: [PLANILLA_KEY, mes, anio],
		queryFn: async () => {
			const blob = await pagosApi.descargarExcel(mes, anio);
			return parsePlanillaExcel(blob);
		},
		staleTime: 2 * 60 * 1000,
		refetchOnWindowFocus: false,
		retry: false, // don't retry if period has no data
	});
};

/** Generates (or recalculates) the monthly payroll */
export const useGenerarPlanilla = () => {
	const queryClient = useQueryClient();
	return useMutation<PagosGenerarResponse, Error, PagosGenerarParams>({
		mutationFn: pagosApi.generarPlanilla,
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({
				queryKey: [PLANILLA_KEY, variables.mes, variables.anio],
			});
		},
	});
};

/** Downloads the Excel file and triggers a browser save-as */
export const useDescargarPlanillaExcel = () => {
	return useMutation<void, Error, { mes: number; anio: number; mesNombre: string }>({
		mutationFn: async ({ mes, anio, mesNombre }) => {
			const blob = await pagosApi.descargarExcel(mes, anio);
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `Planilla_${mesNombre}_${anio}.xlsx`;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			window.URL.revokeObjectURL(url);
		},
	});
};

/** Updates payroll from an uploaded Excel file */
export const useActualizarPlanillaExcel = () => {
	const queryClient = useQueryClient();
	return useMutation<
		PagosActualizarResponse,
		Error,
		{ mes: number; anio: number; file: File }
	>({
		mutationFn: ({ mes, anio, file }) => pagosApi.actualizarDesdeExcel(mes, anio, file),
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({
				queryKey: [PLANILLA_KEY, variables.mes, variables.anio],
			});
		},
	});
};
