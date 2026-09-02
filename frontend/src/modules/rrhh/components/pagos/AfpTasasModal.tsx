'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
	X,
	Loader2,
	Pin,
	CheckCircle2,
	AlertCircle,
	Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAfpTasas, useActualizarAfpTasas } from '@/modules/rrhh/hooks/useAfpTasas';
import type { AfpNombre } from '@/lib/api';

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const AFP_NOMBRES: AfpNombre[] = ['HABITAT', 'INTEGRA', 'PROFUTURO', 'PRIMA'];

const AFP_COLORS: Record<AfpNombre, { row: string; badge: string }> = {
	HABITAT:   { row: 'border-blue-100 bg-blue-50/40',    badge: 'bg-blue-100 text-blue-700' },
	INTEGRA:   { row: 'border-orange-100 bg-orange-50/40', badge: 'bg-orange-100 text-orange-700' },
	PROFUTURO: { row: 'border-purple-100 bg-purple-50/40', badge: 'bg-purple-100 text-purple-700' },
	PRIMA:     { row: 'border-teal-100 bg-teal-50/40',    badge: 'bg-teal-100 text-teal-700' },
};

const pct = (v: number) => `${(v * 100).toFixed(4).replace(/\.?0+$/, '')}%`;

// ─── Component ────────────────────────────────────────────────────────────────

interface AfpTasasModalProps {
	mes: number;
	anio: number;
	onClose: () => void;
}

export function AfpTasasModal({ mes, anio, onClose }: AfpTasasModalProps) {
	const [mounted, setMounted] = useState(false);
	const [fixResult, setFixResult] = useState<{ ok: boolean; msg: string } | null>(null);
	const [fixed, setFixed] = useState(false);

	useEffect(() => { setMounted(true); }, []);

	const { data, isLoading, error } = useAfpTasas(mes, anio);
	const actualizar = useActualizarAfpTasas();

	// Reset when period changes
	useEffect(() => {
		setFixResult(null);
		setFixed(false);
	}, [mes, anio]);

	const handleFijar = () => {
		if (!data?.data) return;
		const tasas = data.data.map((t) => ({
			afp_nombre:    t.afp_nombre,
			fp:            t.fp,
			seguro:        t.seguro,
			comision_ra:   t.comision_ra,
			comision_mixta: t.comision_mixta,
		}));

		actualizar.mutate(
			{ mes, anio, tasas },
			{
				onSuccess: (res) => {
					setFixResult({ ok: true, msg: res.message });
					setFixed(true);
				},
				onError: (err) => setFixResult({ ok: false, msg: err.message }),
			}
		);
	};

	// Build a lookup by AFP name for display
	const tasaMap = Object.fromEntries(
		(data?.data ?? []).map((t) => [t.afp_nombre, t])
	) as Record<AfpNombre, NonNullable<typeof data>['data'][number] | undefined>;

	const modal = (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
			<div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
				{/* Header */}
				<div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 flex-shrink-0">
					<Pin className="h-5 w-5 text-emerald-600" />
					<div className="flex-1 min-w-0">
						<h2 className="text-base font-bold text-text-main">
							Tasas AFP — {MESES[mes - 1]} {anio}
						</h2>
						<p className="text-xs text-text-secondary mt-0.5">
							Tasas vigentes para este período. Fíjalas para que no cambien si actualizas la configuración.
						</p>
					</div>
					<button
						type="button"
						onClick={onClose}
						className="p-1.5 rounded-lg hover:bg-gray-100 text-text-secondary transition-colors"
					>
						<X className="h-4 w-4" />
					</button>
				</div>

				{/* Body */}
				<div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
					{/* Info note */}
					<div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl">
						<Info className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
						<p className="text-xs text-amber-700">
							Al fijar las tasas, se guarda un registro explícito para{' '}
							<strong>{MESES[mes - 1]} {anio}</strong>. Si luego actualizas las tasas
							desde configuración para meses posteriores, este período conservará sus
							propios valores y la planilla los usará correctamente.
						</p>
					</div>

					{/* Result banner */}
					{fixResult && (
						<div
							className={`flex items-start gap-3 rounded-xl border p-3 ${
								fixResult.ok
									? 'bg-green-50 border-green-200'
									: 'bg-red-50 border-red-200'
							}`}
						>
							{fixResult.ok ? (
								<CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
							) : (
								<AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
							)}
							<p className={`text-xs ${fixResult.ok ? 'text-green-800' : 'text-red-700'}`}>
								{fixResult.msg}
							</p>
						</div>
					)}

					{/* Tasas table */}
					{isLoading ? (
						<div className="flex items-center justify-center py-12 text-text-secondary gap-2">
							<Loader2 className="h-5 w-5 animate-spin" />
							<span className="text-sm">Cargando tasas...</span>
						</div>
					) : error ? (
						<div className="text-center py-8 text-alert text-sm">
							Error al cargar las tasas AFP para este período.
						</div>
					) : (
						<div className="space-y-2">
							{/* Column headers */}
							<div className="grid grid-cols-5 gap-2 px-3 pb-1">
								<span className="text-xs font-semibold text-text-secondary uppercase tracking-wide">AFP</span>
								<span className="text-xs font-semibold text-text-secondary uppercase tracking-wide text-right">Fondo Pens.</span>
								<span className="text-xs font-semibold text-text-secondary uppercase tracking-wide text-right">Seguro</span>
								<span className="text-xs font-semibold text-text-secondary uppercase tracking-wide text-right">Com. RA</span>
								<span className="text-xs font-semibold text-text-secondary uppercase tracking-wide text-right">Com. Mixta</span>
							</div>

							{AFP_NOMBRES.map((nombre) => {
								const t = tasaMap[nombre];
								const colors = AFP_COLORS[nombre];
								return (
									<div
										key={nombre}
										className={`grid grid-cols-5 gap-2 items-center px-3 py-3 rounded-xl border ${colors.row}`}
									>
										<span
											className={`text-xs font-bold px-2 py-1 rounded-lg w-fit ${colors.badge}`}
										>
											{nombre}
										</span>
										<span className="text-sm font-mono text-text-main text-right">
											{t ? pct(t.fp) : '—'}
										</span>
										<span className="text-sm font-mono text-text-main text-right">
											{t ? pct(t.seguro) : '—'}
										</span>
										<span className="text-sm font-mono text-text-main text-right">
											{t ? pct(t.comision_ra) : '—'}
										</span>
										<span className="text-sm font-mono text-text-main text-right">
											{t ? pct(t.comision_mixta) : '—'}
										</span>
									</div>
								);
							})}
						</div>
					)}
				</div>

				{/* Footer */}
				<div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
					<Button variant="outline" size="sm" onClick={onClose}>
						Cerrar
					</Button>
					<Button
						size="sm"
						onClick={handleFijar}
						disabled={isLoading || !!error || actualizar.isPending || fixed || !data?.data?.length}
						className="bg-emerald-600 hover:bg-emerald-700 text-white"
					>
						{actualizar.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : fixed ? (
							<CheckCircle2 className="mr-2 h-4 w-4" />
						) : (
							<Pin className="mr-2 h-4 w-4" />
						)}
						{fixed
							? 'Tasas fijadas'
							: `Fijar tasas para ${MESES[mes - 1]} ${anio}`}
					</Button>
				</div>
			</div>
		</div>
	);

	if (!mounted) return null;
	return createPortal(modal, document.body);
}
