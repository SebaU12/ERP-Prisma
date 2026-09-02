'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
	X,
	FileText,
	Download,
	Loader2,
	AlertCircle,
	Eye,
	Printer,
	Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBoletasMasivas } from '@/modules/rrhh/hooks/useBoletas';
import { previewBoleta, downloadAllBoletas, printBoletas } from '@/lib/generateBoletaPdf';
import type { BoletaPago } from '@/lib/api';

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

// ─── DNI search with autocomplete ─────────────────────────────────────────────

interface DniSearchProps {
	boletas: BoletaPago[];
	selectedDnis: Set<string>;
	onSelect: (dni: string) => void;
}

function DniSearch({ boletas, selectedDnis, onSelect }: DniSearchProps) {
	const [query, setQuery] = useState('');
	const [open, setOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);

	const suggestions = query.trim().length > 0
		? boletas.filter((b) => {
				const t = b.datos_trabajador;
				return (
					!selectedDnis.has(t.dni) &&
					(t.dni.includes(query.trim()) ||
						t.apellidos_y_nombres.toLowerCase().includes(query.toLowerCase().trim()))
				);
			}).slice(0, 8)
		: [];

	// Close on outside click
	useEffect(() => {
		const handler = (e: MouseEvent) => {
			if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener('mousedown', handler);
		return () => document.removeEventListener('mousedown', handler);
	}, []);

	const handleSelect = (dni: string) => {
		onSelect(dni);
		setQuery('');
		setOpen(false);
	};

	return (
		<div ref={containerRef} className="relative flex-1 max-w-xs">
			<div className="relative">
				<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
				<input
					type="text"
					value={query}
					onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
					onFocus={() => setOpen(true)}
					placeholder="Buscar DNI o nombre..."
					className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white"
				/>
			</div>

			{open && suggestions.length > 0 && (
				<div className="absolute top-full left-0 right-0 z-30 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-52 overflow-y-auto">
					{suggestions.map((b) => {
						const t = b.datos_trabajador;
						return (
							<button
								key={t.dni}
								type="button"
								onMouseDown={() => handleSelect(t.dni)}
								className="w-full px-3 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm transition-colors"
							>
								<span className="font-mono text-text-secondary flex-shrink-0 w-20">{t.dni}</span>
								<span className="text-text-main truncate">{t.apellidos_y_nombres}</span>
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
}

// ─── Table row ────────────────────────────────────────────────────────────────

interface BoletaRowProps {
	boleta: BoletaPago;
	index: number;
	selected: boolean;
	onToggle: (dni: string) => void;
}

function BoletaRow({ boleta, index, selected, onToggle }: BoletaRowProps) {
	const [previewing, setPreviewing] = useState(false);
	const t = boleta.datos_trabajador;

	const handlePreview = useCallback(() => {
		setPreviewing(true);
		previewBoleta(boleta).finally(() => setPreviewing(false));
	}, [boleta]);

	return (
		<tr
			className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
				selected ? 'bg-blue-50 hover:bg-blue-100' : ''
			}`}
		>
			<td className="pl-4 pr-2 py-2.5 w-10">
				<input
					type="checkbox"
					checked={selected}
					onChange={() => onToggle(t.dni)}
					className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
				/>
			</td>
			<td className="px-2 py-2.5 text-sm text-text-secondary text-right w-8">{index + 1}</td>
			<td className="px-3 py-2.5 text-sm font-mono text-text-main">{t.dni}</td>
			<td className="px-3 py-2.5 text-sm text-text-main">{t.apellidos_y_nombres}</td>
			<td className="px-3 py-2.5 text-sm text-text-secondary">{t.ocupacion}</td>
			<td className="px-3 py-2.5 text-sm text-text-secondary text-right">{t.dias_trabajados}</td>
			<td className="px-4 py-2.5 text-right">
				<button
					type="button"
					onClick={handlePreview}
					disabled={previewing}
					className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
				>
					{previewing ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : (
						<Eye className="h-3.5 w-3.5" />
					)}
					Ver PDF
				</button>
			</td>
		</tr>
	);
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface BoletasModalProps {
	mes: number;
	anio: number;
	onClose: () => void;
}

export function BoletasModal({ mes, anio, onClose }: BoletasModalProps) {
	const [mounted, setMounted] = useState(false);
	const [downloading, setDownloading] = useState(false);
	const [printing, setPrinting] = useState(false);
	const [printingSelected, setPrintingSelected] = useState(false);
	const [selectedDnis, setSelectedDnis] = useState<Set<string>>(new Set());

	useEffect(() => { setMounted(true); }, []);

	const mesNombre = MESES[mes - 1] ?? '';
	const { data, isLoading, error } = useBoletasMasivas(mes, anio, true);
	const boletas: BoletaPago[] = data?.boletas ?? [];
	const hasData = boletas.length > 0;

	// ── Selection helpers ─────────────────────────────────────────────────────
	const toggleDni = useCallback((dni: string) => {
		setSelectedDnis((prev) => {
			const next = new Set(prev);
			if (next.has(dni)) next.delete(dni);
			else next.add(dni);
			return next;
		});
	}, []);

	const toggleAll = useCallback(() => {
		setSelectedDnis((prev) =>
			prev.size === boletas.length
				? new Set()
				: new Set(boletas.map((b) => b.datos_trabajador.dni))
		);
	}, [boletas]);

	// ── Actions ───────────────────────────────────────────────────────────────
	const handleDownloadAll = useCallback(() => {
		if (!hasData) return;
		setDownloading(true);
		downloadAllBoletas(boletas, mesNombre, anio).finally(() => setDownloading(false));
	}, [boletas, mesNombre, anio, hasData]);

	const handlePrintAll = useCallback(() => {
		if (!hasData) return;
		setPrinting(true);
		printBoletas(boletas).finally(() => setPrinting(false));
	}, [boletas, hasData]);

	const handlePrintSelected = useCallback(() => {
		const subset = boletas.filter((b) => selectedDnis.has(b.datos_trabajador.dni));
		if (subset.length === 0) return;
		setPrintingSelected(true);
		printBoletas(subset).finally(() => setPrintingSelected(false));
	}, [boletas, selectedDnis]);

	// ── Backdrop click ────────────────────────────────────────────────────────
	const handleBackdrop = useCallback(
		(e: React.MouseEvent<HTMLDivElement>) => {
			if (e.target === e.currentTarget) onClose();
		},
		[onClose]
	);

	const allSelected = boletas.length > 0 && selectedDnis.size === boletas.length;
	const someSelected = selectedDnis.size > 0 && !allSelected;

	const modal = (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
			onClick={handleBackdrop}
		>
			<div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[88vh] flex flex-col mx-4">

				{/* ── Header ──────────────────────────────────────────────────────── */}
				<div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
					<div className="flex items-center gap-3">
						<div className="p-2 bg-blue-50 rounded-lg">
							<FileText className="h-5 w-5 text-blue-600" />
						</div>
						<div>
							<h2 className="text-base font-bold text-text-main">Boletas de Pago</h2>
							<p className="text-xs text-text-secondary mt-0.5">
								{mesNombre} {anio}
								{hasData && (
									<span className="ml-2 font-medium text-primary">
										· {boletas.length} empleado{boletas.length !== 1 ? 's' : ''}
									</span>
								)}
							</p>
						</div>
					</div>

					<div className="flex items-center gap-2">
						{hasData && (
							<>
								<Button size="sm" variant="outline" onClick={handleDownloadAll} disabled={downloading}>
									{downloading
										? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
										: <Download className="mr-2 h-3.5 w-3.5" />}
									Descargar Todas
								</Button>
								<Button size="sm" variant="outline" onClick={handlePrintAll} disabled={printing}>
									{printing
										? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
										: <Printer className="mr-2 h-3.5 w-3.5" />}
									Imprimir Todas
								</Button>
							</>
						)}
						<button
							type="button"
							onClick={onClose}
							className="p-1.5 rounded-lg text-text-secondary hover:text-text-main hover:bg-gray-100 transition-colors"
						>
							<X className="h-5 w-5" />
						</button>
					</div>
				</div>

				{/* ── Search bar (only when there is data) ────────────────────────── */}
				{hasData && !isLoading && !error && (
					<div className="px-6 py-3 border-b border-gray-100 flex-shrink-0">
						<DniSearch
							boletas={boletas}
							selectedDnis={selectedDnis}
							onSelect={toggleDni}
						/>
					</div>
				)}

				{/* ── Selected chips + print-selected button ───────────────────────── */}
				{selectedDnis.size > 0 && (
					<div className="px-6 py-2.5 border-b border-blue-100 bg-blue-50 flex-shrink-0 flex flex-wrap items-center gap-2">
						<span className="text-xs font-semibold text-blue-600 flex-shrink-0">
							Seleccionados:
						</span>
						<div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
							{Array.from(selectedDnis).map((dni) => {
								const boleta = boletas.find((b) => b.datos_trabajador.dni === dni);
								const firstName = boleta?.datos_trabajador.apellidos_y_nombres.split(' ')[0] ?? '';
								return (
									<span
										key={dni}
										className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-blue-200 rounded-full text-xs text-blue-700 max-w-[160px]"
									>
										<span className="font-mono flex-shrink-0">{dni}</span>
										{firstName && (
											<span className="text-blue-500 truncate">{firstName}</span>
										)}
										<button
											type="button"
											onClick={() => toggleDni(dni)}
											className="text-blue-400 hover:text-blue-600 flex-shrink-0 ml-0.5"
										>
											<X className="h-3 w-3" />
										</button>
									</span>
								);
							})}
						</div>
						<Button
							size="sm"
							onClick={handlePrintSelected}
							disabled={printingSelected}
							className="flex-shrink-0 h-7 text-xs"
						>
							{printingSelected
								? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
								: <Printer className="mr-1.5 h-3 w-3" />}
							Imprimir ({selectedDnis.size})
						</Button>
					</div>
				)}

				{/* ── Body ────────────────────────────────────────────────────────── */}
				<div className="flex-1 overflow-y-auto min-h-0">
					{isLoading ? (
						<div className="flex flex-col items-center justify-center py-20 gap-3 text-text-secondary">
							<Loader2 className="h-6 w-6 animate-spin text-primary" />
							<p className="text-sm">Generando boletas...</p>
						</div>
					) : error ? (
						<div className="flex flex-col items-center justify-center py-20 gap-3">
							<AlertCircle className="h-10 w-10 text-alert opacity-40" />
							<p className="text-sm font-medium text-text-main">Error al obtener las boletas</p>
							<p className="text-xs text-text-secondary max-w-sm text-center">{error.message}</p>
						</div>
					) : !hasData ? (
						<div className="flex flex-col items-center justify-center py-20 gap-3 text-text-secondary">
							<FileText className="h-10 w-10 opacity-20" />
							<p className="text-sm">No hay boletas para {mesNombre} {anio}</p>
						</div>
					) : (
						<table className="w-full text-left">
							<thead className="sticky top-0 bg-gray-50 border-b border-gray-200 z-10">
								<tr>
									<th className="pl-4 pr-2 py-3 w-10">
										<input
											type="checkbox"
											checked={allSelected}
											ref={(el) => {
												if (el) el.indeterminate = someSelected;
											}}
											onChange={toggleAll}
											className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
										/>
									</th>
									<th className="px-2 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider text-right w-8">#</th>
									<th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">DNI</th>
									<th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Apellidos y Nombres</th>
									<th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Cargo</th>
									<th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider text-right">Días</th>
									<th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider text-right">PDF</th>
								</tr>
							</thead>
							<tbody>
								{boletas.map((boleta, i) => (
									<BoletaRow
										key={boleta.datos_trabajador.dni}
										boleta={boleta}
										index={i}
										selected={selectedDnis.has(boleta.datos_trabajador.dni)}
										onToggle={toggleDni}
									/>
								))}
							</tbody>
						</table>
					)}
				</div>

				{/* ── API partial-failure warnings ────────────────────────────────── */}
				{data?.errores && data.errores.length > 0 && (
					<div className="px-6 py-3 border-t border-amber-100 bg-amber-50 flex-shrink-0">
						<p className="text-xs font-semibold text-amber-700 mb-1">
							Advertencias ({data.errores.length}):
						</p>
						<ul className="space-y-0.5">
							{data.errores.slice(0, 4).map((e, i) => (
								<li key={i} className="text-xs text-amber-700">• {e}</li>
							))}
							{data.errores.length > 4 && (
								<li className="text-xs text-amber-600 italic">
									... y {data.errores.length - 4} más
								</li>
							)}
						</ul>
					</div>
				)}
			</div>
		</div>
	);

	if (!mounted) return null;
	return createPortal(modal, document.body);
}
