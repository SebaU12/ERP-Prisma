'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Loader2, UserX, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCesarEmpleado, useMatrizEmpleados } from '@/modules/rrhh/hooks/useMatrizEmpleados';
import type { EmpleadoMatriz } from '@/lib/api';

interface CesarEmpleadoModalProps {
	onClose: () => void;
	dniPreseleccionado?: string;
}

const formatDateForBackend = (htmlDate: string): string => {
	if (!htmlDate) return '';
	const [year, month, day] = htmlDate.split('-');
	return `${day}/${month}/${year}`;
};

export function CesarEmpleadoModal({ onClose, dniPreseleccionado }: CesarEmpleadoModalProps) {
	const [mounted, setMounted] = useState(false);
	useEffect(() => { setMounted(true); }, []);
	const cesarEmpleado = useCesarEmpleado();
	const { data: empleadosData } = useMatrizEmpleados();

	const [dniSearch, setDniSearch] = useState(dniPreseleccionado || '');
	const [fechaCeses, setFechaCeses] = useState('');
	const [selectedEmployee, setSelectedEmployee] = useState<EmpleadoMatriz | null>(null);
	const [showDropdown, setShowDropdown] = useState(false);
	const [confirmStep, setConfirmStep] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);
	const [formErrors, setFormErrors] = useState<{ dni?: string; fecha?: string }>({});

	const wrapperRef = useRef<HTMLDivElement>(null);

	// Filter active employees (no fecha_ceses) by the typed DNI
	const allEmpleados = empleadosData?.data?.empleados || [];
	const suggestions =
		dniSearch.length >= 1
			? allEmpleados
					.filter((e) => !e.fecha_ceses && e.dni.startsWith(dniSearch))
					.slice(0, 8)
			: [];

	// Close dropdown on outside click
	useEffect(() => {
		const handler = (e: MouseEvent) => {
			if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
				setShowDropdown(false);
			}
		};
		document.addEventListener('mousedown', handler);
		return () => document.removeEventListener('mousedown', handler);
	}, []);

	const handleDniChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const val = e.target.value.replace(/\D/g, '').slice(0, 8);
		setDniSearch(val);
		setSelectedEmployee(null);
		setShowDropdown(val.length >= 1);
		setFormErrors((prev) => ({ ...prev, dni: undefined }));
	};

	const handleSelect = (emp: EmpleadoMatriz) => {
		setDniSearch(emp.dni);
		setSelectedEmployee(emp);
		setShowDropdown(false);
		setFormErrors((prev) => ({ ...prev, dni: undefined }));
	};

	const validate = () => {
		const errs: { dni?: string; fecha?: string } = {};
		if (!dniSearch || !/^\d{7,8}$/.test(dniSearch)) {
			errs.dni = 'DNI debe tener 7 u 8 dígitos';
		}
		if (!fechaCeses) {
			errs.fecha = 'Fecha de cese requerida';
		}
		setFormErrors(errs);
		return Object.keys(errs).length === 0;
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!validate()) return;
		setConfirmStep(true);
	};

	const handleConfirm = () => {
		setError(null);
		cesarEmpleado.mutate(
			{ dni: dniSearch.trim(), fecha_ceses: formatDateForBackend(fechaCeses) },
			{
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				onSuccess: (response: any) => {
					setSuccess(
						`Empleado ${response.data?.nombre_completo || dniSearch} cesado exitosamente.`
					);
					setConfirmStep(false);
					setTimeout(() => onClose(), 2500);
				},
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				onError: (err: any) => {
					setConfirmStep(false);
					setError(
						err?.response?.data?.message || err.message || 'Error al cesar el empleado'
					);
				},
			}
		);
	};

	const nombreCompleto = selectedEmployee
		? `${selectedEmployee.apellido_paterno} ${selectedEmployee.apellido_materno}, ${selectedEmployee.nombres}`
		: null;

	const modal = (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
			<div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
				{/* Header */}
				<div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
					<div className="flex items-center gap-3">
						<div className="p-2 bg-red-50 rounded-lg">
							<UserX className="h-5 w-5 text-destructive" />
						</div>
						<div>
							<h2 className="text-xl font-bold text-text-main">Cesar Empleado</h2>
							<p className="text-sm text-text-secondary">
								Registrar baja del empleado en el sistema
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

				{/* Body */}
				<div className="px-6 py-5">
					{!confirmStep ? (
						<form onSubmit={handleSubmit} className="space-y-4">
							<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex gap-2">
								<AlertTriangle className="h-4 w-4 text-yellow-600 flex-shrink-0 mt-0.5" />
								<p className="text-sm text-yellow-800">
									Esta acción cambiará el tipo del empleado a{' '}
									<strong>CESADO</strong> y registrará su fecha de baja.
								</p>
							</div>

							{/* DNI autocomplete */}
							<div ref={wrapperRef} className="relative">
								<label className="block text-sm font-medium text-text-main mb-1.5">
									DNI del Empleado *
								</label>
								<div className="relative">
									<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
									<Input
										type="text"
										inputMode="numeric"
										value={dniSearch}
										onChange={handleDniChange}
										onFocus={() =>
											dniSearch.length >= 1 && setShowDropdown(true)
										}
										placeholder="Escriba el DNI..."
										className="pl-9"
										maxLength={8}
										autoComplete="off"
									/>
								</div>

								{formErrors.dni && (
									<p className="text-xs text-alert mt-1">{formErrors.dni}</p>
								)}

								{/* Suggestions dropdown */}
								{showDropdown && suggestions.length > 0 && (
									<div className="absolute z-10 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
										{suggestions.map((emp) => (
											<button
												key={emp.dni}
												type="button"
												onMouseDown={(e) => e.preventDefault()}
												onClick={() => handleSelect(emp)}
												className="w-full text-left px-4 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0 flex items-baseline gap-3"
											>
												<span className="font-mono text-sm font-bold text-text-main shrink-0">
													{emp.dni}
												</span>
												<span className="text-sm text-text-secondary truncate">
													{emp.apellido_paterno} {emp.apellido_materno},{' '}
													{emp.nombres}
												</span>
											</button>
										))}
									</div>
								)}

								{showDropdown &&
									dniSearch.length >= 1 &&
									suggestions.length === 0 &&
									allEmpleados.length > 0 && (
										<div className="absolute z-10 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3 text-sm text-text-secondary text-center">
											No se encontró ningún empleado con DNI &ldquo;{dniSearch}&rdquo;
										</div>
									)}

								{/* Selected employee info */}
								{selectedEmployee && (
									<div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
										<p className="text-sm font-semibold text-blue-900">
											{selectedEmployee.apellido_paterno}{' '}
											{selectedEmployee.apellido_materno},{' '}
											{selectedEmployee.nombres}
										</p>
										<p className="text-xs text-blue-600 mt-0.5">
											{selectedEmployee.cargo_ocupacion || 'Sin cargo'}
											{selectedEmployee.area ? ` · ${selectedEmployee.area}` : ''}
										</p>
									</div>
								)}
							</div>

							{/* Fecha de cese */}
							<div>
								<label className="block text-sm font-medium text-text-main mb-1.5">
									Fecha de Cese *
								</label>
								<Input
									type="date"
									value={fechaCeses}
									onChange={(e) => {
										setFechaCeses(e.target.value);
										setFormErrors((prev) => ({ ...prev, fecha: undefined }));
									}}
								/>
								{formErrors.fecha && (
									<p className="text-xs text-alert mt-1">{formErrors.fecha}</p>
								)}
							</div>

							{error && (
								<div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
									{error}
								</div>
							)}
							{success && (
								<div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
									{success}
								</div>
							)}

							<div className="flex gap-3 pt-1">
								<Button
									type="button"
									variant="outline"
									className="flex-1"
									onClick={onClose}
								>
									Cancelar
								</Button>
								<Button type="submit" variant="destructive" className="flex-1">
									Continuar
								</Button>
							</div>
						</form>
					) : (
						<div className="space-y-4">
							<div className="bg-red-50 border border-red-200 rounded-lg p-4">
								<p className="text-sm font-semibold text-red-800 mb-3">
									¿Confirmar cese del empleado?
								</p>
								<div className="space-y-2 text-sm text-red-700">
									<div className="flex justify-between">
										<span className="font-medium">DNI:</span>
										<span className="font-mono font-bold">{dniSearch}</span>
									</div>
									{nombreCompleto && (
										<div className="flex justify-between">
											<span className="font-medium">Nombre:</span>
											<span className="text-right">{nombreCompleto}</span>
										</div>
									)}
									<div className="flex justify-between">
										<span className="font-medium">Fecha de cese:</span>
										<span>
											{fechaCeses
												? new Date(fechaCeses + 'T00:00:00').toLocaleDateString(
														'es-PE'
												  )
												: ''}
										</span>
									</div>
								</div>
							</div>

							<div className="flex gap-3">
								<Button
									type="button"
									variant="outline"
									className="flex-1"
									onClick={() => setConfirmStep(false)}
									disabled={cesarEmpleado.isPending}
								>
									Atrás
								</Button>
								<Button
									type="button"
									variant="destructive"
									className="flex-1"
									onClick={handleConfirm}
									disabled={cesarEmpleado.isPending}
								>
									{cesarEmpleado.isPending ? (
										<>
											<Loader2 className="mr-2 h-4 w-4 animate-spin" />
											Procesando...
										</>
									) : (
										'Confirmar Cese'
									)}
								</Button>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);

	if (!mounted) return null;
	return createPortal(modal, document.body);
}
