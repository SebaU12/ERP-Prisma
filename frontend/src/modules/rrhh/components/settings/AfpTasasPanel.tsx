'use client';

import { useState, useEffect } from 'react';
import {
	ChevronLeft,
	ChevronRight,
	Loader2,
	Save,
	Pin,
	CheckCircle2,
	AlertCircle,
	RefreshCw,
	Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAfpTasas, useActualizarAfpTasas } from '@/modules/rrhh/hooks/useAfpTasas';
import type { AfpNombre, AfpTasaInput } from '@/lib/api';

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const AFP_NOMBRES: AfpNombre[] = ['HABITAT', 'INTEGRA', 'PROFUTURO', 'PRIMA'];

const AFP_COLORS: Record<AfpNombre, string> = {
	HABITAT:  'bg-blue-50 border-blue-200 text-blue-700',
	INTEGRA:  'bg-orange-50 border-orange-200 text-orange-700',
	PROFUTURO: 'bg-purple-50 border-purple-200 text-purple-700',
	PRIMA:    'bg-teal-50 border-teal-200 text-teal-700',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Display: decimal → percentage string  (0.1 → "10") */
const toDisplay = (v: number) => (v * 100).toFixed(4).replace(/\.?0+$/, '');

/** Parse: percentage string → decimal  ("10" → 0.1) */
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

// ─── AFP tasa row ─────────────────────────────────────────────────────────────

interface TasaRowProps {
	nombre: AfpNombre;
	values: { fp: string; seguro: string; comision_ra: string; comision_mixta: string };
	onChange: (field: keyof TasaRowProps['values'], value: string) => void;
	disabled: boolean;
}

function TasaRow({ nombre, values, onChange, disabled }: TasaRowProps) {
	const colorClass = AFP_COLORS[nombre];
	return (
		<div className={`rounded-xl border p-4 ${colorClass}`}>
			<div className="flex items-center justify-between mb-3">
				<span className="text-sm font-bold tracking-wide">{nombre}</span>
			</div>
			<div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
				{(
					[
						['fp', 'Fondo Pensiones (%)'],
						['seguro', 'Seguro (%)'],
						['comision_ra', 'Comisión RA (%)'],
						['comision_mixta', 'Com. Mixta (%)'],
					] as [keyof TasaRowProps['values'], string][]
				).map(([field, label]) => (
					<div key={field}>
						<label className="block text-xs font-medium opacity-80 mb-1">{label}</label>
						<Input
							type="number"
							step="0.0001"
							min="0"
							value={values[field]}
							onChange={(e) => onChange(field, e.target.value)}
							disabled={disabled}
							className="bg-white text-sm h-8"
						/>
					</div>
				))}
			</div>
		</div>
	);
}

// ─── Default empty tasa form values ──────────────────────────────────────────

type TasaFormValues = {
	fp: string;
	seguro: string;
	comision_ra: string;
	comision_mixta: string;
};

const emptyTasa = (): TasaFormValues => ({
	fp: '',
	seguro: '',
	comision_ra: '',
	comision_mixta: '',
});

// ─── Main panel ───────────────────────────────────────────────────────────────

export function AfpTasasPanel() {
	const now = new Date();
	const [mes, setMes] = useState(now.getMonth() + 1);
	const [anio, setAnio] = useState(now.getFullYear());
	const [saveResult, setSaveResult] = useState<{ ok: boolean; msg: string } | null>(null);
	const [fixResult, setFixResult] = useState<{ ok: boolean; msg: string } | null>(null);
	const [fixed, setFixed] = useState(false);

	// Form state: one entry per AFP
	const [form, setForm] = useState<Record<AfpNombre, TasaFormValues>>({
		HABITAT:   emptyTasa(),
		INTEGRA:   emptyTasa(),
		PROFUTURO: emptyTasa(),
		PRIMA:     emptyTasa(),
	});

	const { data, isLoading, error, refetch, isFetching } = useAfpTasas(mes, anio);
	const actualizar = useActualizarAfpTasas();

	// Sync form when data loads
	useEffect(() => {
		if (!data?.data) return;
		const next = { ...form };
		for (const tasa of data.data) {
			const nombre = tasa.afp_nombre as AfpNombre;
			next[nombre] = {
				fp:            toDisplay(tasa.fp),
				seguro:        toDisplay(tasa.seguro),
				comision_ra:   toDisplay(tasa.comision_ra),
				comision_mixta: toDisplay(tasa.comision_mixta),
			};
		}
		setForm(next);
		setSaveResult(null);
		setFixResult(null);
		setFixed(false);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [data]);

	const handlePrev = () => {
		setSaveResult(null);
		setFixResult(null);
		setFixed(false);
		if (mes === 1) { setMes(12); setAnio((y) => y - 1); }
		else setMes((m) => m - 1);
	};

	const handleNext = () => {
		setSaveResult(null);
		setFixResult(null);
		setFixed(false);
		if (mes === 12) { setMes(1); setAnio((y) => y + 1); }
		else setMes((m) => m + 1);
	};

	const handleChange = (
		nombre: AfpNombre,
		field: keyof TasaFormValues,
		value: string
	) => {
		setForm((prev) => ({
			...prev,
			[nombre]: { ...prev[nombre], [field]: value },
		}));
		setSaveResult(null);
	};

	// Fijar: pin the currently loaded (vigent) values explicitly for this period
	const handleFijar = () => {
		if (!data?.data) return;
		const tasas: AfpTasaInput[] = data.data.map((t) => ({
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

	const handleSave = () => {
		const tasas: AfpTasaInput[] = AFP_NOMBRES.map((nombre) => ({
			afp_nombre:    nombre,
			fp:            fromDisplay(form[nombre].fp),
			seguro:        fromDisplay(form[nombre].seguro),
			comision_ra:   fromDisplay(form[nombre].comision_ra),
			comision_mixta: fromDisplay(form[nombre].comision_mixta),
		}));

		actualizar.mutate(
			{ mes, anio, tasas },
			{
				onSuccess: (res) => setSaveResult({ ok: true, msg: res.message }),
				onError:   (err) => setSaveResult({ ok: false, msg: err.message }),
			}
		);
	};

	const isBusy = isLoading || isFetching || actualizar.isPending;

	return (
		<div className="space-y-5">
			{/* Header row */}
			<div className="flex items-center justify-between flex-wrap gap-3">
				<div>
					<p className="text-xs text-text-secondary">
						Los valores se ingresan como porcentaje (ej. 10 = 10%). Vigentes desde el período seleccionado.
					</p>
				</div>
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
						saveResult.ok
							? 'bg-green-50 border-green-200'
							: 'bg-red-50 border-red-200'
					}`}
				>
					{saveResult.ok ? (
						<CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
					) : (
						<AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
					)}
					<p className={`text-sm ${saveResult.ok ? 'text-green-800' : 'text-red-700'}`}>
						{saveResult.msg}
					</p>
					<button
						type="button"
						onClick={() => setSaveResult(null)}
						className="ml-auto opacity-60 hover:opacity-100 text-sm"
					>
						✕
					</button>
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
					Error al cargar las tasas AFP. Revisa la conexión con el backend.
				</div>
			) : (
				<>
					<div className="space-y-3">
						{AFP_NOMBRES.map((nombre) => (
							<TasaRow
								key={nombre}
								nombre={nombre}
								values={form[nombre]}
								onChange={(field, value) => handleChange(nombre, field, value)}
								disabled={isBusy}
							/>
						))}
					</div>

					{/* Fijar section */}
					<div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
						<div className="flex items-start gap-2.5">
							<Info className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
							<p className="text-xs text-amber-700">
								<strong>Fijar tasas:</strong> guarda las tasas vigentes explícitamente para{' '}
								<strong>{MESES[mes - 1]} {anio}</strong>. Útil cuando generas la planilla y quieres
								asegurarte de que este período siempre use estos valores, sin importar cambios futuros.
							</p>
						</div>

						{fixResult && (
							<div className={`flex items-start gap-2 rounded-lg border p-3 ${fixResult.ok ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
								{fixResult.ok
									? <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
									: <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
								}
								<p className={`text-xs ${fixResult.ok ? 'text-green-800' : 'text-red-700'}`}>
									{fixResult.msg}
								</p>
							</div>
						)}

						<div className="flex justify-end">
							<Button
								size="sm"
								variant="outline"
								onClick={handleFijar}
								disabled={isBusy || fixed || !data?.data?.length}
								className="border-amber-300 text-amber-700 hover:bg-amber-100"
							>
								{actualizar.isPending ? (
									<Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
								) : fixed ? (
									<CheckCircle2 className="mr-2 h-3.5 w-3.5" />
								) : (
									<Pin className="mr-2 h-3.5 w-3.5" />
								)}
								{fixed ? 'Tasas fijadas' : `Fijar para ${MESES[mes - 1]} ${anio}`}
							</Button>
						</div>
					</div>

					<div className="flex justify-end pt-1">
						<Button onClick={handleSave} disabled={isBusy} size="sm">
							{actualizar.isPending ? (
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							) : (
								<Save className="mr-2 h-4 w-4" />
							)}
							Guardar tasas desde {MESES[mes - 1]} {anio}
						</Button>
					</div>
				</>
			)}
		</div>
	);
}
