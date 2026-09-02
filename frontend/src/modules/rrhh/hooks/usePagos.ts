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

const HIDDEN_COLUMNS = new Set(['AO']);

async function parsePlanillaExcel(blob: Blob): Promise<PlanillaRowData> {
	const buffer = await blob.arrayBuffer();
	const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
	const ws = wb.Sheets[wb.SheetNames[0]];

	const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
		header: 1,
		defval: null,
		raw: true,
	});

	// Locate the detalle header row: find the row where column A (index 0) = "ITEM".
	// In the new structure this is row 22 (index 21). Search up to row 30.
	let headerRowIdx = -1;
	for (let i = 0; i < Math.min(rawRows.length, 30); i++) {
		const row = rawRows[i] as unknown[];
		const cellA = row[0];
		if (
			cellA !== null &&
			cellA !== undefined &&
			String(cellA).toUpperCase().trim() === 'ITEM'
		) {
			headerRowIdx = i;
			break;
		}
	}

	if (headerRowIdx === -1) return { rowData: [], colDefs: [], totalEmpleados: 0 };

	// Layout: rows 22-24 are headers (3 rows), row 25 is blank, row 26 is first data row.
	const DATA_OFFSET  = 4;
	const dataStartIdx = headerRowIdx + DATA_OFFSET;

	const headerRow = rawRows[headerRowIdx] as unknown[];

	// Extract non-empty columns from the detalle header row (A–AI).
	// Resumen headers (AL–AW) are at row 24 only, so they appear null here and are skipped.
	const columns = headerRow
		.map((h, idx) => ({ idx, header: h ? String(h).trim() : '' }))
		.filter((c) => c.header !== '' && !HIDDEN_COLUMNS.has(XLSX.utils.encode_col(c.idx)));

	// Column headers that represent day counts (integers), not monetary amounts.
	const INTEGER_HEADERS = new Set(['TOTAL DIAS', 'DIAS DOBLE T.']);

	// Build AG Grid colDefs.
	// Column positions (pos, 0-based) in the new detalle layout:
	//   0: ITEM (A) · 1: APELLIDOS Y NOMBRES (B) · 2: SISTEMA PENSIONARIO (C)
	//   3: 0=SNP/1=AFP (D) · 4: FECHA PAGO (E) · 5: TOTAL DIAS (F) · 6+: monetary
	const colDefs: ColDef[] = columns.map((col, pos) => {
		const isPinned = pos === 1;              // APELLIDOS Y NOMBRES pinned left
		const isText   = pos < 5;               // ITEM, APELLIDOS, SISTEMA, AFP code, FECHA PAGO
		const isDay    = pos === 5 || INTEGER_HEADERS.has(col.header.toUpperCase()); // integer columns

		return {
			field: `c${col.idx}`,
			headerName: col.header,
			width: pos === 1 ? 240 : isText ? 120 : 105,
			pinned: isPinned ? ('left' as const) : undefined,
			type: isText ? undefined : 'numericColumn',
			valueFormatter: isText ? undefined : isDay ? numFormatter : currencyFormatter,
			filter: isText,
			floatingFilter: isText,
			sortable: true,
			resizable: true,
		};
	});

	// No column groups in the new structure (rows above header contain tasas / rates).
	const groupedColDefs = buildColumnGroups(columns, colDefs, []);

	// Data rows: filter by ITEM column (pos 0) being a positive number.
	// This excludes the TOTALES row and any blank rows.
	const itemColIdx = columns[0]?.idx;

	const dataRows = rawRows.slice(dataStartIdx).filter((row) => {
		const arr      = row as unknown[];
		const itemCell = itemColIdx !== undefined ? arr[itemColIdx] : null;
		if (itemCell === null || itemCell === undefined || itemCell === '') return false;
		const n = Number(itemCell);
		return !isNaN(n) && n > 0;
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
