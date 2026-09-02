'use client';

import { useMemo, useRef, useState, useCallback } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
import {
	ChevronLeft,
	ChevronRight,
	RefreshCw,
	Download,
	Upload,
	Loader2,
	Play,
	CheckCircle2,
	AlertCircle,
	FileSpreadsheet,
	Users,
	FileText,
	Pin,
	Landmark,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	usePlanillaMensual,
	useGenerarPlanilla,
	useDescargarPlanillaExcel,
	useActualizarPlanillaExcel,
} from '@/modules/rrhh/hooks/usePagos';
import { useAfpTasas } from '@/modules/rrhh/hooks/useAfpTasas';
import { BoletasModal } from '@/components/pagos/BoletasModal';
import { AfpTasasModal } from '@/components/pagos/AfpTasasModal';
import { bancosApi } from '@/lib/api';
import type { PagosGenerarResultado, ResultadoActualizacionPlanilla, AfpNombre } from '@/lib/api';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

ModuleRegistry.registerModules([AllCommunityModule]);

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

// ─── Period selector ──────────────────────────────────────────────────────────

interface PeriodSelectorProps {
	mes: number;
	anio: number;
	onPrev: () => void;
	onNext: () => void;
}

function PeriodSelector({ mes, anio, onPrev, onNext }: PeriodSelectorProps) {
	const now = new Date();
	const isCurrentMonth = mes === now.getMonth() + 1 && anio === now.getFullYear();
	return (
		<div className="flex items-center gap-2">
			<button
				type="button"
				onClick={onPrev}
				className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors"
			>
				<ChevronLeft className="h-4 w-4" />
			</button>
			<div className="min-w-[160px] text-center">
				<span className="text-sm font-semibold text-text-main">
					{MESES[mes - 1]} {anio}
				</span>
				{isCurrentMonth && (
					<span className="ml-2 text-xs text-primary font-medium">(actual)</span>
				)}
			</div>
			<button
				type="button"
				onClick={onNext}
				disabled={isCurrentMonth}
				className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
			>
				<ChevronRight className="h-4 w-4" />
			</button>
		</div>
	);
}

// ─── Generate result banner ───────────────────────────────────────────────────

function GenerarResultBanner({
	result,
	onClose,
}: {
	result: PagosGenerarResultado;
	onClose: () => void;
}) {
	const [showAllIncidencias, setShowAllIncidencias] = useState(false);
	const incidenciasVisibles = showAllIncidencias ? result.incidencias : result.incidencias.slice(0, 5);

	return (
		<div className="bg-green-50 border border-green-200 rounded-xl p-4">
			<div className="flex items-start gap-3">
				<CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
				<div className="flex-1 min-w-0">
					<p className="text-sm font-semibold text-green-800">
						Planilla {result.modo === 'CREACION' ? 'creada' : 'recalculada'} correctamente
					</p>
					<div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-green-700">
						<span>Empleados incluidos: <strong>{result.empleados_incluidos}</strong></span>
						<span>Creados: <strong>{result.registros_creados}</strong></span>
						<span>Actualizados: <strong>{result.registros_actualizados}</strong></span>
						<span>Omitidos: <strong>{result.registros_omitidos}</strong></span>
					</div>
					{result.incidencias.length > 0 && (
						<div className="mt-2">
							<p className="text-xs font-semibold text-amber-700 mb-1">
								Incidencias ({result.incidencias.length}):
							</p>
							{(result.resumen_incidencias?.length ?? 0) > 0 && (
								<ul className="mb-2 space-y-0.5">
									{result.resumen_incidencias?.map((item, i) => (
										<li key={i} className="text-xs text-amber-800 font-medium">
											• {item.tipo}: {item.total}
										</li>
									))}
								</ul>
							)}
							<ul className="space-y-0.5">
								{incidenciasVisibles.map((inc, i) => (
									<li key={i} className="text-xs text-amber-700">
										• {inc.dni ? `DNI ${inc.dni}: ` : ''}{inc.mensaje}
									</li>
								))}
								{result.incidencias.length > 5 && (
									<li>
										<button
											type="button"
											onClick={() => setShowAllIncidencias((prev) => !prev)}
											className="text-xs text-amber-700 underline underline-offset-2 hover:text-amber-900"
										>
											{showAllIncidencias
												? 'Ver menos incidencias'
												: `Ver las ${result.incidencias.length} incidencias completas`}
										</button>
									</li>
								)}
							</ul>
						</div>
					)}
				</div>
				<button
					type="button"
					onClick={onClose}
					className="text-green-700 opacity-60 hover:opacity-100 flex-shrink-0 text-sm"
				>
					✕
				</button>
			</div>
		</div>
	);
}

// ─── Update result banner ─────────────────────────────────────────────────────

function ActualizarResultBanner({
	result,
	onClose,
}: {
	result: ResultadoActualizacionPlanilla;
	onClose: () => void;
}) {
	const hasErrors = result.errores.length > 0;
	return (
		<div
			className={`rounded-xl border p-4 ${
				hasErrors
					? 'bg-amber-50 border-amber-200'
					: 'bg-green-50 border-green-200'
			}`}
		>
			<div className="flex items-start gap-3">
				{hasErrors ? (
					<AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
				) : (
					<CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
				)}
				<div className="flex-1 min-w-0">
					<p className={`text-sm font-semibold ${hasErrors ? 'text-amber-800' : 'text-green-800'}`}>
						{result.success
							? `Planilla actualizada: ${result.actualizados}/${result.total_filas} registros`
							: 'Error al actualizar la planilla'}
					</p>
					{result.errores.length > 0 && (
						<ul className="mt-1.5 space-y-0.5">
							{result.errores.slice(0, 5).map((e, i) => (
								<li key={i} className="text-xs text-amber-700">• {e}</li>
							))}
							{result.errores.length > 5 && (
								<li className="text-xs text-amber-600 italic">
									... y {result.errores.length - 5} más
								</li>
							)}
						</ul>
					)}
					{result.advertencias.length > 0 && (
						<ul className="mt-1 space-y-0.5">
							{result.advertencias.slice(0, 3).map((a, i) => (
								<li key={i} className="text-xs text-amber-600">⚠ {a}</li>
							))}
						</ul>
					)}
				</div>
				<button
					type="button"
					onClick={onClose}
					className="opacity-60 hover:opacity-100 flex-shrink-0 text-sm"
				>
					✕
				</button>
			</div>
		</div>
	);
}

// ─── AFP Tasas summary table ──────────────────────────────────────────────────

const AFP_NOMBRES: AfpNombre[] = ['HABITAT', 'INTEGRA', 'PROFUTURO', 'PRIMA'];

const AFP_HEADER_COLORS: Record<AfpNombre, string> = {
	HABITAT:   'bg-green-200 text-green-900',
	INTEGRA:   'bg-gray-100 text-gray-800',
	PROFUTURO: 'bg-blue-200 text-blue-900',
	PRIMA:     'bg-orange-300 text-orange-900',
};

function pct(v: number) {
	return `${(v * 100).toFixed(2)}%`;
}

interface AfpTasasTableProps {
	mes: number;
	anio: number;
}

function AfpTasasTable({ mes, anio }: AfpTasasTableProps) {
	const { data, isLoading } = useAfpTasas(mes, anio);

	const tasaMap = Object.fromEntries(
		(data?.data ?? []).map((t) => [t.afp_nombre, t])
	) as Record<AfpNombre, NonNullable<typeof data>['data'][number] | undefined>;

	const rows: { label: string; getValue: (afp: AfpNombre) => string; bold?: boolean; topBorder?: boolean }[] = [
		{ label: 'F.P.',      getValue: (a) => { const t = tasaMap[a]; return t ? pct(t.fp) : '—'; } },
		{ label: 'I.P.S.S.', getValue: () => '0.00%' },
		{ label: 'SEGURO',   getValue: (a) => { const t = tasaMap[a]; return t ? pct(t.seguro) : '—'; } },
		{ label: 'COMIS MIX',getValue: (a) => { const t = tasaMap[a]; return t ? pct(t.comision_mixta) : '—'; } },
		{ label: 'COMIS R.A.',getValue: (a) => { const t = tasaMap[a]; return t ? pct(t.comision_ra) : '—'; } },
		{
			label: 'TOTAL', bold: true, topBorder: true,
			getValue: (a) => {
				const t = tasaMap[a];
				return t ? pct(t.fp + t.seguro + t.comision_ra) : '—';
			},
		},
		{
			label: 'TOTAL M.', bold: true,
			getValue: (a) => {
				const t = tasaMap[a];
				return t ? pct(t.fp + t.seguro + t.comision_mixta) : '—';
			},
		},
		{
			label: 'TOTAL R.', bold: true,
			getValue: (a) => {
				const t = tasaMap[a];
				return t ? pct(t.fp + t.seguro + t.comision_ra) : '—';
			},
		},
	];

	if (isLoading) {
		return (
			<div className="flex items-center gap-2 py-3 px-4 text-text-secondary text-xs">
				<Loader2 className="h-3.5 w-3.5 animate-spin" />
				Cargando tasas AFP...
			</div>
		);
	}

	if (!data?.data?.length) return null;

	return (
		<div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
			<table className="w-full text-xs border-collapse">
				<thead>
					<tr>
						<th className="border border-gray-300 bg-gray-50 px-3 py-1.5 text-left font-semibold text-gray-600 w-28" />
						{AFP_NOMBRES.map((nombre, i) => (
							<th
								key={nombre}
								className={`border border-gray-300 px-3 py-1.5 text-center font-bold ${AFP_HEADER_COLORS[nombre]}`}
							>
								<div className="text-gray-400 font-normal text-[10px] mb-0.5">{i + 1}</div>
								{nombre}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr
							key={row.label}
							className={row.topBorder ? 'border-t-2 border-gray-400' : ''}
						>
							<td
								className={`border border-gray-200 px-3 py-1 bg-gray-50 ${
									row.bold ? 'font-bold text-gray-800' : 'text-gray-600'
								}`}
							>
								{row.label}
							</td>
							{AFP_NOMBRES.map((nombre) => (
								<td
									key={nombre}
									className={`border border-gray-200 px-3 py-1 text-right font-mono ${
										row.bold ? 'font-bold text-gray-800 bg-gray-50' : 'text-gray-700'
									}`}
								>
									{row.getValue(nombre)}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

// ─── Main grid component ──────────────────────────────────────────────────────

export function PagosGrid() {
	const now = new Date();
	const [mes, setMes] = useState(now.getMonth() + 1);
	const [anio, setAnio] = useState(now.getFullYear());
	const [generarResult, setGenerarResult] = useState<PagosGenerarResultado | null>(null);
	const [actualizarResult, setActualizarResult] = useState<ResultadoActualizacionPlanilla | null>(null);
	const [boletasOpen, setBoletasOpen] = useState(false);
	const [tasasOpen, setTasasOpen] = useState(false);
	const [bancosLoading, setBancosLoading] = useState(false);

	const gridRef = useRef<AgGridReact>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const { data, isLoading, error, isFetching, refetch } = usePlanillaMensual(mes, anio);
	const generar = useGenerarPlanilla();
	const descargar = useDescargarPlanillaExcel();
	const actualizar = useActualizarPlanillaExcel();

	const defaultColDef = useMemo(
		() => ({ sortable: true, resizable: true }),
		[]
	);

	const handlePrev = () => {
		setGenerarResult(null);
		setActualizarResult(null);
		if (mes === 1) { setMes(12); setAnio((y) => y - 1); }
		else setMes((m) => m - 1);
	};

	const handleNext = () => {
		setGenerarResult(null);
		setActualizarResult(null);
		if (mes === 12) { setMes(1); setAnio((y) => y + 1); }
		else setMes((m) => m + 1);
	};

	const handleGenerar = () => {
		setGenerarResult(null);
		setActualizarResult(null);
		generar.mutate(
			{ mes, anio },
			{
				onSuccess: (res) => setGenerarResult(res.data),
				onError: (err) => alert(`Error al generar planilla: ${err.message}`),
			}
		);
	};

	const handleFormatosBancos = async () => {
		setBancosLoading(true);
		try {
			const blob = await bancosApi.descargarFormatos(mes, anio);
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `Formatos_Bancos_${MESES[mes - 1]}_${anio}.zip`;
			document.body.appendChild(a);
			a.click();
			a.remove();
			window.URL.revokeObjectURL(url);
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : 'Error al generar formatos';
			alert(`Error: ${msg}`);
		} finally {
			setBancosLoading(false);
		}
	};

	const handleDescargar = () => {
		descargar.mutate(
			{ mes, anio, mesNombre: MESES[mes - 1] },
			{ onError: (err) => alert(`Error al descargar: ${err.message}`) }
		);
	};

	const handleUploadClick = useCallback(() => {
		fileInputRef.current?.click();
	}, []);

	const handleFileChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (!file) return;
			setActualizarResult(null);
			setGenerarResult(null);
			actualizar.mutate(
				{ mes, anio, file },
				{
					onSuccess: (res) => setActualizarResult(res.data),
					onError: (err) => alert(`Error al actualizar planilla: ${err.message}`),
				}
			);
			if (fileInputRef.current) fileInputRef.current.value = '';
		},
		[actualizar, mes, anio]
	);

	const rowData = data?.rowData ?? [];
	const colDefs = data?.colDefs ?? [];
	const totalEmpleados = data?.totalEmpleados ?? 0;
	const noData = !isLoading && !isFetching && (error || rowData.length === 0);

	return (
		<div className="space-y-4">
			{/* Toolbar */}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-col gap-1">
					<PeriodSelector mes={mes} anio={anio} onPrev={handlePrev} onNext={handleNext} />
					{!isLoading && !error && (
						<p className="text-xs text-text-secondary pl-1">
							{totalEmpleados > 0
								? `${totalEmpleados} empleado${totalEmpleados !== 1 ? 's' : ''} en planilla`
								: 'Sin datos para este período'}
						</p>
					)}
				</div>

				<div className="flex gap-2 flex-wrap">
					<Button
						variant="outline"
						size="sm"
						onClick={() => { setGenerarResult(null); setActualizarResult(null); refetch(); }}
						disabled={isFetching}
					>
						<RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
						Actualizar
					</Button>

					<Button
						variant="outline"
						size="sm"
						onClick={handleDescargar}
						disabled={descargar.isPending || rowData.length === 0}
					>
						{descargar.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Download className="mr-2 h-4 w-4" />
						)}
						Descargar Excel
					</Button>

					<Button
						variant="outline"
						size="sm"
						onClick={handleUploadClick}
						disabled={actualizar.isPending}
					>
						{actualizar.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Upload className="mr-2 h-4 w-4" />
						)}
						Subir Excel
					</Button>

					<div className="w-px bg-gray-200 mx-1" />

					<Button
						size="sm"
						onClick={handleGenerar}
						disabled={generar.isPending}
					>
						{generar.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Play className="mr-2 h-4 w-4" />
						)}
						Generar Planilla
					</Button>

					<Button
						size="sm"
						variant="outline"
						onClick={() => setBoletasOpen(true)}
					>
						<FileText className="mr-2 h-4 w-4" />
						Generar Boleta
					</Button>

					<Button
						size="sm"
						variant="outline"
						onClick={handleFormatosBancos}
						disabled={bancosLoading}
						className="border-blue-200 text-blue-700 hover:bg-blue-50"
					>
						{bancosLoading ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Landmark className="mr-2 h-4 w-4" />
						)}
						Formato Bancos
					</Button>

					<Button
						size="sm"
						variant="outline"
						onClick={() => setTasasOpen(true)}
						className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
					>
						<Pin className="mr-2 h-4 w-4" />
						Tasas AFP
					</Button>

					<input
						ref={fileInputRef}
						type="file"
						accept=".xlsx,.xls"
						onChange={handleFileChange}
						style={{ display: 'none' }}
					/>
				</div>
			</div>

			{/* Result banners */}
			{generarResult && (
				<GenerarResultBanner result={generarResult} onClose={() => setGenerarResult(null)} />
			)}
			{actualizarResult && (
				<ActualizarResultBanner result={actualizarResult} onClose={() => setActualizarResult(null)} />
			)}

			{/* AFP Tasas summary table */}
			<AfpTasasTable mes={mes} anio={anio} />

			{/* Grid */}
			<div className="bg-white rounded-lg shadow-sm">
				{isLoading || isFetching ? (
					<div className="flex items-center justify-center py-24 gap-2 text-text-secondary">
						<Loader2 className="h-5 w-5 animate-spin" />
						<span className="text-sm">Cargando planilla...</span>
					</div>
				) : noData ? (
					<div className="flex flex-col items-center justify-center py-24 gap-4 text-text-secondary">
						<FileSpreadsheet className="h-12 w-12 opacity-20" />
						<div className="text-center">
							<p className="text-sm font-medium">
								No hay planilla para {MESES[mes - 1]} {anio}
							</p>
							<p className="text-xs mt-1 text-text-secondary">
								Genera la planilla del período para visualizar los datos
							</p>
						</div>
						<Button size="sm" onClick={handleGenerar} disabled={generar.isPending}>
							{generar.isPending ? (
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							) : (
								<Play className="mr-2 h-4 w-4" />
							)}
							Generar Planilla
						</Button>
					</div>
				) : (
					<>
						<div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
							<Users className="h-4 w-4 text-text-secondary" />
							<span className="text-sm font-semibold text-text-main">
								Planilla {MESES[mes - 1]} {anio}
							</span>
							<span className="text-xs text-text-secondary ml-auto">
								{totalEmpleados} empleado{totalEmpleados !== 1 ? 's' : ''}
							</span>
						</div>
						<div
							className="pagos-ag-grid ag-theme-alpine"
							style={{ height: '600px', width: '100%' }}
						>
							<AgGridReact
								ref={gridRef}
								theme="legacy"
								rowData={rowData}
								columnDefs={colDefs}
								defaultColDef={defaultColDef}
								animateRows
								rowSelection="multiple"
								suppressRowClickSelection
								enableCellTextSelection={true}
								ensureDomOrder={true}
							/>
						</div>
					</>
				)}
			</div>

			{boletasOpen && (
				<BoletasModal
					mes={mes}
					anio={anio}
					onClose={() => setBoletasOpen(false)}
				/>
			)}

			{tasasOpen && (
				<AfpTasasModal
					mes={mes}
					anio={anio}
					onClose={() => setTasasOpen(false)}
				/>
			)}
		</div>
	);
}
