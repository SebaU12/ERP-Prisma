'use client';

import { useState } from 'react';
import {
	CalendarClock,
	ChevronLeft,
	ChevronRight,
	RefreshCw,
	ExternalLink,
	Play,
	RotateCcw,
	CheckCircle2,
	Clock,
	MapPin,
	FileSpreadsheet,
	Loader2,
	AlertCircle,
	FolderOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	useDetectarArchivos,
	useArchivosPendientes,
	useProcesarArchivo,
} from '@/hooks/useTareo';
import type { ArchivoTareoInfo } from '@/lib/api';

// ─── Month/year navigation ────────────────────────────────────────────────────

const MESES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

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

// ─── File card ────────────────────────────────────────────────────────────────

interface ArchivoCardProps {
	archivo: ArchivoTareoInfo;
	isPending: boolean;  // true → not processed yet
	isProcessing: boolean;
	onProcesar: (forzar: boolean) => void;
	disabled?: boolean;
}

function ArchivoCard({ archivo, isPending, isProcessing, onProcesar, disabled }: ArchivoCardProps) {
	const alreadyProcessed = !isPending;

	return (
		<div
			className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border transition-colors ${
				alreadyProcessed
					? 'border-green-200 bg-green-50/50'
					: 'border-gray-200 bg-white hover:bg-gray-50'
			}`}
		>
			{/* Icon + status */}
			<div className="flex-shrink-0 flex items-center gap-3">
				<div
					className={`p-2.5 rounded-lg ${
						alreadyProcessed ? 'bg-green-100' : 'bg-gray-100'
					}`}
				>
					<FileSpreadsheet
						className={`h-5 w-5 ${alreadyProcessed ? 'text-green-600' : 'text-text-secondary'}`}
					/>
				</div>
				{alreadyProcessed ? (
					<CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
				) : (
					<Clock className="h-4 w-4 text-amber-500 flex-shrink-0" />
				)}
			</div>

			{/* Info */}
			<div className="flex-1 min-w-0">
				<p
					className="text-sm font-semibold text-text-main truncate"
					title={archivo.nombre}
				>
					{archivo.nombre}
				</p>
				<div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1">
					<span className="flex items-center gap-1 text-xs text-text-secondary">
						<MapPin className="h-3 w-3" />
						{archivo.ubicacion || 'Sin ubicación'}
					</span>
					{archivo.turno && (
						<span className="text-xs text-text-secondary">
							Turno: {archivo.turno}
						</span>
					)}
					<span className="text-xs text-text-secondary">
						{archivo.mes_anio}
					</span>
				</div>
			</div>

			{/* Status badge */}
			<span
				className={`flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
					alreadyProcessed
						? 'bg-green-100 text-green-700'
						: 'bg-amber-100 text-amber-700'
				}`}
			>
				{alreadyProcessed ? 'PROCESADO' : 'PENDIENTE'}
			</span>

			{/* Actions */}
			<div className="flex items-center gap-2 flex-shrink-0">
				<a
					href={archivo.drive_url}
					target="_blank"
					rel="noopener noreferrer"
					className="p-1.5 rounded-lg text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors"
					title="Abrir en Google Drive"
				>
					<ExternalLink className="h-4 w-4" />
				</a>

				{alreadyProcessed ? (
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onProcesar(true)}
						disabled={isProcessing || disabled}
						className="text-xs"
						title="Re-procesar este archivo (forzar)"
					>
						{isProcessing ? (
							<Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
						) : (
							<RotateCcw className="h-3.5 w-3.5 mr-1.5" />
						)}
						Re-procesar
					</Button>
				) : (
					<Button
						type="button"
						size="sm"
						onClick={() => onProcesar(false)}
						disabled={isProcessing || disabled}
						className="text-xs"
					>
						{isProcessing ? (
							<Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
						) : (
							<Play className="h-3.5 w-3.5 mr-1.5" />
						)}
						Procesar
					</Button>
				)}
			</div>
		</div>
	);
}

// ─── Result toast ─────────────────────────────────────────────────────────────

interface ProcessResult {
	driveId: string;
	success: boolean;
	mensaje: string;
	errores?: string[];
	advertencias?: string[];
}

function ResultBanner({ result, onClose }: { result: ProcessResult; onClose: () => void }) {
	return (
		<div
			className={`flex items-start gap-3 p-4 rounded-xl border ${
				result.success
					? 'bg-green-50 border-green-200 text-green-800'
					: 'bg-red-50 border-red-200 text-red-800'
			}`}
		>
			{result.success ? (
				<CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
			) : (
				<AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
			)}
			<div className="flex-1 min-w-0">
				<p className="text-sm font-semibold">{result.success ? 'Procesado correctamente' : 'Error al procesar'}</p>
				<p className="text-xs mt-0.5">{result.mensaje}</p>
				{result.errores && result.errores.length > 0 && (
					<ul className="mt-1 space-y-0.5">
						{result.errores.map((e, i) => (
							<li key={i} className="text-xs">• {e}</li>
						))}
					</ul>
				)}
				{result.advertencias && result.advertencias.length > 0 && (
					<ul className="mt-1 space-y-0.5 text-amber-700">
						{result.advertencias.map((a, i) => (
							<li key={i} className="text-xs">⚠ {a}</li>
						))}
					</ul>
				)}
			</div>
			<button
				type="button"
				onClick={onClose}
				className="text-current opacity-60 hover:opacity-100 flex-shrink-0"
			>
				✕
			</button>
		</div>
	);
}

// ─── Main view ────────────────────────────────────────────────────────────────

export function TareosView() {
	const now = new Date();
	const [mes, setMes] = useState(now.getMonth() + 1);
	const [anio, setAnio] = useState(now.getFullYear());
	const [processingId, setProcessingId] = useState<string | null>(null);
	const [lastResult, setLastResult] = useState<ProcessResult | null>(null);
	const [procesandoTodos, setProcesandoTodos] = useState(false);

	const {
		data: todosData,
		isLoading: loadingTodos,
		error: errorTodos,
		refetch: refetchTodos,
		isFetching: fetchingTodos,
	} = useDetectarArchivos(mes, anio);

	const {
		data: pendientesData,
		isLoading: loadingPendientes,
		refetch: refetchPendientes,
	} = useArchivosPendientes(mes, anio);

	const procesarArchivo = useProcesarArchivo();

	const todos: ArchivoTareoInfo[] = todosData?.data?.archivos ?? [];
	const pendienteIds = new Set(
		(pendientesData?.data?.archivos ?? []).map((a) => a.drive_id)
	);

	const handlePrev = () => {
		if (mes === 1) {
			setMes(12);
			setAnio((y) => y - 1);
		} else {
			setMes((m) => m - 1);
		}
		setLastResult(null);
	};

	const handleNext = () => {
		if (mes === 12) {
			setMes(1);
			setAnio((y) => y + 1);
		} else {
			setMes((m) => m + 1);
		}
		setLastResult(null);
	};

	const handleRefresh = () => {
		refetchTodos();
		refetchPendientes();
		setLastResult(null);
	};

	const handleProcesar = (archivo: ArchivoTareoInfo, forzar: boolean) => {
		setProcessingId(archivo.drive_id);
		setLastResult(null);
		procesarArchivo.mutate(
			{ driveId: archivo.drive_id, forzar },
			{
				onSuccess: (res) => {
					setLastResult({
						driveId: archivo.drive_id,
						success: res.data.success,
						mensaje: res.data.mensaje,
						errores: res.data.errores,
						advertencias: res.data.advertencias,
					});
				},
				onError: (err) => {
					setLastResult({
						driveId: archivo.drive_id,
						success: false,
						mensaje: err.message || 'Error desconocido al procesar el archivo',
					});
				},
				onSettled: () => setProcessingId(null),
			}
		);
	};

	const handleProcesarTodos = async () => {
		if (todos.length === 0 || procesandoTodos) return;

		setProcesandoTodos(true);
		setLastResult(null);

		for (const archivo of todos) {
			setProcessingId(archivo.drive_id);
			await new Promise<void>((resolve) => {
				procesarArchivo.mutate(
					{ driveId: archivo.drive_id, forzar: true },
					{
						onSuccess: (res) => {
							setLastResult({
								driveId: archivo.drive_id,
								success: res.data.success,
								mensaje: res.data.mensaje,
								errores: res.data.errores,
								advertencias: res.data.advertencias,
							});
						},
						onError: (err) => {
							setLastResult({
								driveId: archivo.drive_id,
								success: false,
								mensaje: err.message || 'Error al procesar el archivo',
							});
						},
						onSettled: () => {
							setProcessingId(null);
							resolve();
						},
					}
				);
			});
		}

		setProcesandoTodos(false);
		refetchPendientes();
	};

	const isLoading = loadingTodos || loadingPendientes;

	return (
		<div className="space-y-5 max-w-5xl mx-auto">
			{/* Header card */}
			<div className="bg-white rounded-xl p-6 shadow-sm">
				<div className="flex items-center gap-4">
					<div className="p-3 bg-blue-50 rounded-xl">
						<CalendarClock className="h-6 w-6 text-blue-600" />
					</div>
					<div>
						<h1 className="text-2xl font-bold text-text-main">Tareos</h1>
						<p className="text-sm text-text-secondary mt-0.5">
							Archivos de tareo detectados en Google Drive
						</p>
					</div>
				</div>

				{/* Controls */}
				<div className="mt-5 flex flex-wrap items-center justify-between gap-3">
					<PeriodSelector
						mes={mes}
						anio={anio}
						onPrev={handlePrev}
						onNext={handleNext}
					/>

					<div className="flex items-center gap-3">
						{/* Summary counts */}
						{!isLoading && todos.length > 0 && (
							<div className="flex items-center gap-3 text-xs text-text-secondary">
								<span className="flex items-center gap-1">
									<CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
									{todos.length - pendienteIds.size} procesados
								</span>
								<span className="flex items-center gap-1">
									<Clock className="h-3.5 w-3.5 text-amber-500" />
									{pendienteIds.size} pendientes
								</span>
							</div>
						)}

						{!isLoading && todos.length > 0 && (
							<Button
								size="sm"
								onClick={handleProcesarTodos}
								disabled={procesandoTodos}
								className="text-xs"
							>
								{procesandoTodos ? (
									<Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
								) : (
									<RotateCcw className="h-3.5 w-3.5 mr-1.5" />
								)}
								Re-procesar todos ({todos.length})
							</Button>
						)}

						<Button
							size="sm"
							variant="outline"
							onClick={handleRefresh}
							disabled={fetchingTodos || procesandoTodos}
						>
							<RefreshCw className={`h-3.5 w-3.5 ${fetchingTodos ? 'animate-spin' : ''}`} />
						</Button>
					</div>
				</div>
			</div>

			{/* Result banner */}
			{lastResult && (
				<ResultBanner result={lastResult} onClose={() => setLastResult(null)} />
			)}

			{/* Files list */}
			<div className="bg-white rounded-xl shadow-sm overflow-hidden">
				<div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
					<h2 className="text-sm font-bold text-text-main">
						Archivos detectados
					</h2>
					{!isLoading && (
						<span className="text-xs text-text-secondary">
							{todos.length} archivo{todos.length !== 1 ? 's' : ''} en {MESES[mes - 1]} {anio}
						</span>
					)}
				</div>

				<div className="p-4">
					{isLoading ? (
						<div className="flex items-center justify-center py-16 text-text-secondary gap-2">
							<Loader2 className="h-5 w-5 animate-spin" />
							<span className="text-sm">Buscando archivos en Drive...</span>
						</div>
					) : errorTodos ? (
						<div className="flex flex-col items-center justify-center py-16 gap-3 text-alert">
							<AlertCircle className="h-8 w-8 opacity-60" />
							<p className="text-sm text-center">
								Error al detectar archivos. Verifica la conexión con Google Drive y la configuración de la carpeta.
							</p>
							<Button size="sm" variant="outline" onClick={handleRefresh}>
								Reintentar
							</Button>
						</div>
					) : todos.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-16 gap-3 text-text-secondary">
							<FolderOpen className="h-10 w-10 opacity-30" />
							<p className="text-sm">No se encontraron archivos de tareo para {MESES[mes - 1]} {anio}.</p>
						</div>
					) : (
						<div className="space-y-2">
							{todos.map((archivo) => (
								<ArchivoCard
									key={archivo.drive_id}
									archivo={archivo}
									isPending={pendienteIds.has(archivo.drive_id)}
									isProcessing={processingId === archivo.drive_id}
									onProcesar={(forzar) => handleProcesar(archivo, forzar)}
									disabled={procesandoTodos}
								/>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
