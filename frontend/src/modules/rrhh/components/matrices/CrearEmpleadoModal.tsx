'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from 'react-hook-form';
import { X, ChevronDown, ChevronUp, Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCrearEmpleado } from '@/modules/rrhh/hooks/useMatrizEmpleados';
import type { CrearEmpleadoRequest, TipoEmpleado } from '@/lib/api';

interface CrearEmpleadoModalProps {
	onClose: () => void;
	tipoInicial?: TipoEmpleado;
}

type FormData = {
	dni: string;
	estado: string;
	nacionalidad: string;
	apellido_paterno: string;
	apellido_materno: string;
	nombres: string;
	sexo: string;
	fecha_nacimiento: string;
	estado_civil: string;
	cargo_ocupacion: string;
	area: string;
	ubicacion: string;
	turno: string;
	fecha_ingreso: string;
	fecha_ingreso_planilla: string;
	cargo_politica_salarial: string;
	remuneracion_basico: string;
	asignacion_familiar: string;
	tipo_pension: string;
	afp: string;
	scui_spp: string;
	comision: string;
	fi_spp: string;
	banco_cuenta_haberes: string;
	cuenta_haberes: string;
	cci_cuenta_haberes: string;
	banco_cts: string;
	cuenta_cts: string;
	cci_cts: string;
	direccion: string;
	movil: string;
};

const formatDateForBackend = (htmlDate: string): string => {
	if (!htmlDate) return '';
	const [year, month, day] = htmlDate.split('-');
	return `${day}/${month}/${year}`;
};

interface CollapsibleSectionProps {
	title: string;
	children: React.ReactNode;
	defaultOpen?: boolean;
}

function CollapsibleSection({ title, children, defaultOpen = false }: CollapsibleSectionProps) {
	const [isOpen, setIsOpen] = useState(defaultOpen);
	return (
		<div className="border border-gray-200 rounded-lg overflow-hidden">
			<button
				type="button"
				onClick={() => setIsOpen(!isOpen)}
				className="w-full flex justify-between items-center px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-semibold text-text-main"
			>
				{title}
				{isOpen ? (
					<ChevronUp className="h-4 w-4 text-text-secondary" />
				) : (
					<ChevronDown className="h-4 w-4 text-text-secondary" />
				)}
			</button>
			{isOpen && <div className="p-4">{children}</div>}
		</div>
	);
}

export function CrearEmpleadoModal({
	onClose,
	tipoInicial = 'OPERATIVO',
}: CrearEmpleadoModalProps) {
	const [mounted, setMounted] = useState(false);
	useEffect(() => { setMounted(true); }, []);
	const crearEmpleado = useCrearEmpleado();
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
	} = useForm<FormData>({
		defaultValues: {
			estado: tipoInicial,
			nacionalidad: 'PERUANA',
			sexo: '',
			tipo_pension: 'SNP',
		},
	});

	const tipoPension = watch('tipo_pension');

	const onSubmit = (data: FormData) => {
		setError(null);
		setSuccess(null);

		const payload: CrearEmpleadoRequest = {
			dni: data.dni.trim(),
			estado: data.estado,
			nacionalidad: data.nacionalidad.trim(),
			apellido_paterno: data.apellido_paterno.trim().toUpperCase(),
			apellido_materno: data.apellido_materno.trim().toUpperCase(),
			nombres: data.nombres.trim().toUpperCase(),
		};

		if (data.sexo) payload.sexo = data.sexo;
		if (data.fecha_nacimiento)
			payload.fecha_nacimiento = formatDateForBackend(data.fecha_nacimiento);
		if (data.estado_civil) payload.estado_civil = data.estado_civil;

		if (data.cargo_ocupacion) payload.cargo_ocupacion = data.cargo_ocupacion.trim().toUpperCase();
		if (data.area) payload.area = data.area.trim().toUpperCase();
		if (data.ubicacion) payload.ubicacion = data.ubicacion.trim().toUpperCase();
		if (data.turno) payload.turno = data.turno.trim().toUpperCase();
		if (data.fecha_ingreso) payload.fecha_ingreso = formatDateForBackend(data.fecha_ingreso);
		if (data.fecha_ingreso_planilla)
			payload.fecha_ingreso_planilla = formatDateForBackend(data.fecha_ingreso_planilla);
		if (data.cargo_politica_salarial)
			payload.cargo_politica_salarial = data.cargo_politica_salarial.trim().toUpperCase();

		if (data.remuneracion_basico) payload.remuneracion_basico = data.remuneracion_basico;
		if (data.asignacion_familiar) payload.asignacion_familiar = data.asignacion_familiar;

		if (tipoPension === 'AFP') {
			if (data.afp) payload.afp = data.afp.trim().toUpperCase();
			if (data.scui_spp) payload.scui_spp = data.scui_spp.trim();
			if (data.comision) payload.comision = data.comision;
			if (data.fi_spp) payload.fi_spp = data.fi_spp.trim().toUpperCase();
		}

		if (data.banco_cuenta_haberes)
			payload.banco_cuenta_haberes = data.banco_cuenta_haberes.trim().toUpperCase();
		if (data.cuenta_haberes) payload.cuenta_haberes = data.cuenta_haberes.trim();
		if (data.cci_cuenta_haberes) payload.cci_cuenta_haberes = data.cci_cuenta_haberes.trim();
		if (data.banco_cts) payload.banco_cts = data.banco_cts.trim().toUpperCase();
		if (data.cuenta_cts) payload.cuenta_cts = data.cuenta_cts.trim();
		if (data.cci_cts) payload.cci_cts = data.cci_cts.trim();

		if (data.direccion) payload.direccion = data.direccion.trim().toUpperCase();
		if (data.movil) payload.movil = data.movil.trim();

		crearEmpleado.mutate(payload, {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			onSuccess: (response: any) => {
				setSuccess(
					`Empleado ${response.data?.nombre_completo || ''} creado exitosamente.`
				);
				setTimeout(() => onClose(), 2000);
			},
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			onError: (err: any) => {
				const msg =
					err?.response?.data?.message || err.message || 'Error al crear el empleado';
				setError(msg);
			},
		});
	};

	const modal = (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
			<div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
				{/* Header */}
				<div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 flex-shrink-0">
					<div className="flex items-center gap-3">
						<div className="p-2 bg-primary/10 rounded-lg">
							<UserPlus className="h-5 w-5 text-primary" />
						</div>
						<div>
							<h2 className="text-xl font-bold text-text-main">Nuevo Empleado</h2>
							<p className="text-sm text-text-secondary">
								Complete los datos para registrar un nuevo empleado
							</p>
						</div>
					</div>
					<button
						type="button"
						onClick={onClose}
						className="p-2 rounded-lg hover:bg-gray-100 text-text-secondary transition-colors"
					>
						<X className="h-5 w-5" />
					</button>
				</div>

				{/* Form */}
				<form
					onSubmit={handleSubmit(onSubmit)}
					className="flex flex-col flex-1 overflow-hidden"
				>
					<div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
						{/* Datos Básicos */}
						<div className="border border-primary/30 rounded-lg overflow-hidden">
							<div className="px-4 py-3 bg-primary/10">
								<h3 className="text-sm font-semibold text-primary">
									DATOS BÁSICOS — Requeridos
								</h3>
							</div>
							<div className="p-4 grid grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										DNI *
									</label>
									<Input
										{...register('dni', {
											required: 'DNI requerido',
											pattern: {
												value: /^\d{7,8}$/,
												message: 'DNI debe tener 7 u 8 dígitos',
											},
										})}
										placeholder="12345678"
										maxLength={8}
									/>
									{errors.dni && (
										<p className="text-xs text-alert mt-1">{errors.dni.message}</p>
									)}
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Tipo de Empleado *
									</label>
									<select
										{...register('estado', { required: true })}
										className="w-full h-9 px-3 py-1 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
									>
										<option value="OPERATIVO">OPERATIVO</option>
										<option value="ADMINISTRATIVO">ADMINISTRATIVO</option>
									</select>
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Apellido Paterno *
									</label>
									<Input
										{...register('apellido_paterno', {
											required: 'Apellido paterno requerido',
										})}
										placeholder="PEREZ"
									/>
									{errors.apellido_paterno && (
										<p className="text-xs text-alert mt-1">
											{errors.apellido_paterno.message}
										</p>
									)}
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Apellido Materno *
									</label>
									<Input
										{...register('apellido_materno', {
											required: 'Apellido materno requerido',
										})}
										placeholder="GARCIA"
									/>
									{errors.apellido_materno && (
										<p className="text-xs text-alert mt-1">
											{errors.apellido_materno.message}
										</p>
									)}
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Nombres *
									</label>
									<Input
										{...register('nombres', { required: 'Nombres requeridos' })}
										placeholder="JUAN CARLOS"
									/>
									{errors.nombres && (
										<p className="text-xs text-alert mt-1">{errors.nombres.message}</p>
									)}
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Nacionalidad *
									</label>
									<Input
										{...register('nacionalidad', { required: 'Nacionalidad requerida' })}
										placeholder="PERUANA"
									/>
									{errors.nacionalidad && (
										<p className="text-xs text-alert mt-1">
											{errors.nacionalidad.message}
										</p>
									)}
								</div>
							</div>
						</div>

						{/* Datos Personales */}
						<CollapsibleSection title="DATOS PERSONALES — Opcional">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Sexo
									</label>
									<select
										{...register('sexo')}
										className="w-full h-9 px-3 py-1 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
									>
										<option value="">Seleccionar...</option>
										<option value="M">Masculino</option>
										<option value="F">Femenino</option>
									</select>
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Estado Civil
									</label>
									<select
										{...register('estado_civil')}
										className="w-full h-9 px-3 py-1 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
									>
										<option value="">Seleccionar...</option>
										<option value="SOLTERO">SOLTERO</option>
										<option value="CASADO">CASADO</option>
										<option value="DIVORCIADO">DIVORCIADO</option>
										<option value="VIUDO">VIUDO</option>
										<option value="CONVIVIENTE">CONVIVIENTE</option>
									</select>
								</div>
								<div className="col-span-2">
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Fecha de Nacimiento
									</label>
									<Input type="date" {...register('fecha_nacimiento')} />
								</div>
							</div>
						</CollapsibleSection>

						{/* Información Laboral */}
						<CollapsibleSection title="INFORMACIÓN LABORAL — Opcional">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Cargo / Ocupación
									</label>
									<Input {...register('cargo_ocupacion')} placeholder="OPERADOR" />
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Área
									</label>
									<Input {...register('area')} placeholder="OPERACIONES" />
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Ubicación
									</label>
									<Input {...register('ubicacion')} placeholder="LIMA" />
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Turno
									</label>
									<Input {...register('turno')} placeholder="TURNO A" />
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Fecha de Ingreso
									</label>
									<Input type="date" {...register('fecha_ingreso')} />
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Fecha Ingreso Planilla
									</label>
									<Input type="date" {...register('fecha_ingreso_planilla')} />
								</div>
								<div className="col-span-2">
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Cargo Política Salarial
									</label>
									<Input
										{...register('cargo_politica_salarial')}
										placeholder="OPERADOR CATEGORÍA A"
									/>
								</div>
							</div>
						</CollapsibleSection>

						{/* Información Salarial */}
						<CollapsibleSection title="INFORMACIÓN SALARIAL — Opcional">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Remuneración Básica (S/)
									</label>
									<Input
										type="number"
										step="0.01"
										min="0"
										{...register('remuneracion_basico')}
										placeholder="0.00"
									/>
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Asignación Familiar (S/)
									</label>
									<Input
										type="number"
										step="0.01"
										min="0"
										{...register('asignacion_familiar')}
										placeholder="0.00"
									/>
								</div>
							</div>
						</CollapsibleSection>

						{/* Fondos de Pensión */}
						<CollapsibleSection title="FONDOS DE PENSIÓN — Opcional">
							<div className="grid grid-cols-2 gap-4">
								<div className="col-span-2">
									<label className="block text-xs font-medium text-text-secondary mb-2">
										Tipo de Pensión
									</label>
									<div className="flex gap-6">
										<label className="flex items-center gap-2 cursor-pointer">
											<input
												type="radio"
												value="SNP"
												{...register('tipo_pension')}
												className="accent-primary"
											/>
											<span className="text-sm font-medium">SNP / ONP</span>
										</label>
										<label className="flex items-center gap-2 cursor-pointer">
											<input
												type="radio"
												value="AFP"
												{...register('tipo_pension')}
												className="accent-primary"
											/>
											<span className="text-sm font-medium">AFP (SPP)</span>
										</label>
									</div>
								</div>
								{tipoPension === 'AFP' && (
									<>
										<div>
											<label className="block text-xs font-medium text-text-secondary mb-1">
												Nombre AFP
											</label>
											<Input {...register('afp')} placeholder="INTEGRA" />
										</div>
										<div>
											<label className="block text-xs font-medium text-text-secondary mb-1">
												CUSPP / SCUI-SPP
											</label>
											<Input
												{...register('scui_spp')}
												placeholder="123456789012"
												maxLength={12}
											/>
										</div>
										<div>
											<label className="block text-xs font-medium text-text-secondary mb-1">
												Comisión (%)
											</label>
											<Input
												type="number"
												step="0.01"
												min="0"
												{...register('comision')}
												placeholder="1.55"
											/>
										</div>
										<div>
											<label className="block text-xs font-medium text-text-secondary mb-1">
												F.I. SPP
											</label>
											<Input {...register('fi_spp')} placeholder="FONDO 2" />
										</div>
									</>
								)}
							</div>
						</CollapsibleSection>

						{/* Información Bancaria */}
						<CollapsibleSection title="INFORMACIÓN BANCARIA — Opcional">
							<div className="space-y-4">
								<div>
									<p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
										Cuenta de Haberes
									</p>
									<div className="grid grid-cols-3 gap-3">
										<div>
											<label className="block text-xs text-text-secondary mb-1">
												Banco
											</label>
											<Input
												{...register('banco_cuenta_haberes')}
												placeholder="BCP"
											/>
										</div>
										<div>
											<label className="block text-xs text-text-secondary mb-1">
												Nro. Cuenta
											</label>
											<Input
												{...register('cuenta_haberes')}
												placeholder="1234567890"
											/>
										</div>
										<div>
											<label className="block text-xs text-text-secondary mb-1">
												CCI
											</label>
											<Input
												{...register('cci_cuenta_haberes')}
												placeholder="00219..."
											/>
										</div>
									</div>
								</div>
								<div>
									<p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
										Cuenta CTS
									</p>
									<div className="grid grid-cols-3 gap-3">
										<div>
											<label className="block text-xs text-text-secondary mb-1">
												Banco
											</label>
											<Input {...register('banco_cts')} placeholder="BCP" />
										</div>
										<div>
											<label className="block text-xs text-text-secondary mb-1">
												Nro. Cuenta
											</label>
											<Input {...register('cuenta_cts')} placeholder="1234567890" />
										</div>
										<div>
											<label className="block text-xs text-text-secondary mb-1">
												CCI
											</label>
											<Input {...register('cci_cts')} placeholder="00219..." />
										</div>
									</div>
								</div>
							</div>
						</CollapsibleSection>

						{/* Contacto */}
						<CollapsibleSection title="CONTACTO — Opcional">
							<div className="grid grid-cols-2 gap-4">
								<div className="col-span-2">
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Dirección
									</label>
									<Input {...register('direccion')} placeholder="AV. PRINCIPAL 123" />
								</div>
								<div>
									<label className="block text-xs font-medium text-text-secondary mb-1">
										Móvil
									</label>
									<Input
										{...register('movil')}
										placeholder="987654321"
										maxLength={9}
									/>
								</div>
							</div>
						</CollapsibleSection>
					</div>

					{/* Footer */}
					<div className="px-6 py-4 border-t border-gray-200 flex-shrink-0">
						{error && (
							<div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
								{error}
							</div>
						)}
						{success && (
							<div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
								{success}
							</div>
						)}
						<div className="flex gap-3 justify-end">
							<Button
								type="button"
								variant="outline"
								onClick={onClose}
								disabled={crearEmpleado.isPending}
							>
								Cancelar
							</Button>
							<Button type="submit" disabled={crearEmpleado.isPending}>
								{crearEmpleado.isPending ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										Creando...
									</>
								) : (
									'Crear Empleado'
								)}
							</Button>
						</div>
					</div>
				</form>
			</div>
		</div>
	);

	if (!mounted) return null;
	return createPortal(modal, document.body);
}
