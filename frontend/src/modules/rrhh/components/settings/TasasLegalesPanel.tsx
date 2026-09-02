'use client';

import { useState, useEffect } from 'react';
import {
	ChevronLeft,
	ChevronRight,
	Loader2,
	Save,
	CheckCircle2,
	AlertCircle,
	RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePayrollConfig, useActualizarPayrollConfig } from '@/modules/rrhh/hooks/usePayrollConfig';

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** Display: decimal → percentage string  (0.13 → "13") */
const toDisplay = (v: number) => (v * 100).toFixed(4).replace(/\.?0+$/, '');

/** Parse: percentage string → decimal  ("13" → 0.13) */
const fromDisplay = (s: string): number => {
	const n = parseFloat(s);
	return isNaN(n) ? 0 : parseFloat((n / 100).toFixed(6));
};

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
				className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors"
			>
				<ChevronRight className="h-4 w-4" />
			</button>
		</div>
	);
}

// ─── Main panel ───────────────────────────────────────────────────────────────

interface FormValues {
	snp_onp: string;
	essalud: string;
	bonificacion_gratificacion: string;
}

export function TasasLegalesPanel() {
	const now = new Date();
	const [mes, setMes] = useState(now.getMonth() + 1);
	const [anio, setAnio] = useState(now.getFullYear());
	const [saveResult, setSaveResult] = useState<{ ok: boolean; msg: string } | null>(null);
	const [form, setForm] = useState<FormValues>({ snp_onp: '', essalud: '', bonificacion_gratificacion: '' });

	const { data, isLoading, error, refetch, isFetching } = usePayrollConfig(mes, anio);
	const actualizar = useActualizarPayrollConfig();

	useEffect(() => {
		if (!data?.data) return;
		setForm({
			snp_onp: toDisplay(data.data.snp_onp),
			essalud: toDisplay(data.data.essalud),
			bonificacion_gratificacion: toDisplay(data.data.bonificacion_gratificacion),
		});
		setSaveResult(null);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [data]);

	const handlePrev = () => {
		setSaveResult(null);
		if (mes === 1) { setMes(12); setAnio((y) => y - 1); }
		else setMes((m) => m - 1);
	};

	const handleNext = () => {
		setSaveResult(null);
		if (mes === 12) { setMes(1); setAnio((y) => y + 1); }
		else setMes((m) => m + 1);
	};

	const handleSave = () => {
		actualizar.mutate(
			{
				mes,
				anio,
				snp_onp: fromDisplay(form.snp_onp),
				essalud: fromDisplay(form.essalud),
				bonificacion_gratificacion: fromDisplay(form.bonificacion_gratificacion),
			},
			{
				onSuccess: (res) => setSaveResult({ ok: true, msg: res.message }),
				onError: (err) => setSaveResult({ ok: false, msg: err.message }),
			}
		);
	};

	const isBusy = isLoading || isFetching || actualizar.isPending;

	const fields: { key: keyof FormValues; label: string; hint: string }[] = [
		{ key: 'snp_onp', label: 'SNP / ONP (%)', hint: 'Tasa del sistema nacional de pensiones (ej. 13 = 13%)' },
		{ key: 'essalud', label: 'ESSALUD (%)', hint: 'Aporte del empleador a ESSALUD (ej. 9 = 9%)' },
		{ key: 'bonificacion_gratificacion', label: 'Bonificación Gratificación (%)', hint: 'Bonificación extraordinaria sobre gratificación (ej. 9 = 9%)' },
	];

	return (
		<div className="space-y-5">
			{/* Header row */}
			<div className="flex items-center justify-between flex-wrap gap-3">
				<p className="text-xs text-text-secondary">
					Valores en porcentaje (ej. 13 = 13%). Vigentes desde el período seleccionado.
				</p>
				<div className="flex items-center gap-2">
					<PeriodSelector mes={mes} anio={anio} onPrev={handlePrev} onNext={handleNext} />
					<Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
						<RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
					</Button>
				</div>
			</div>

			{/* Result banner */}
			{saveResult && (
				<div
					className={`flex items-start gap-3 rounded-xl border p-4 ${
						saveResult.ok ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
					}`}
				>
					{saveResult.ok
						? <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
						: <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
					}
					<p className={`text-sm ${saveResult.ok ? 'text-green-800' : 'text-red-700'}`}>
						{saveResult.msg}
					</p>
					<button type="button" onClick={() => setSaveResult(null)} className="ml-auto opacity-60 hover:opacity-100 text-sm">✕</button>
				</div>
			)}

			{/* Content */}
			{isLoading ? (
				<div className="flex items-center justify-center py-12 text-text-secondary gap-2">
					<Loader2 className="h-5 w-5 animate-spin" />
					<span className="text-sm">Cargando tasas...</span>
				</div>
			) : error ? (
				<div className="text-center py-8 text-alert text-sm">
					Error al cargar las tasas legales. Revisa la conexión con el backend.
				</div>
			) : (
				<>
					<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
						{fields.map(({ key, label, hint }) => (
							<div key={key} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
								<label className="block text-xs font-semibold text-text-main mb-1">{label}</label>
								<Input
									type="number"
									step="0.0001"
									min="0"
									max="100"
									value={form[key]}
									onChange={(e) => {
										setForm((prev) => ({ ...prev, [key]: e.target.value }));
										setSaveResult(null);
									}}
									disabled={isBusy}
									className="bg-white text-sm h-9"
								/>
								<p className="text-xs text-text-secondary mt-1.5 leading-snug">{hint}</p>
							</div>
						))}
					</div>

					<div className="flex justify-end pt-1">
						<Button onClick={handleSave} disabled={isBusy} size="sm">
							{actualizar.isPending
								? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
								: <Save className="mr-2 h-4 w-4" />
							}
							Guardar desde {MESES[mes - 1]} {anio}
						</Button>
					</div>
				</>
			)}
		</div>
	);
}
