'use client';

import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados';
import { Users, FileText, Clock, UserMinus } from 'lucide-react';

function parseDate(str: string | null | undefined): Date | null {
	if (!str || str === 'INDETERMINADO') return null;
	const dmY = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (dmY) return new Date(+dmY[3], +dmY[2] - 1, +dmY[1]);
	const d = new Date(str);
	return isNaN(d.getTime()) ? null : d;
}

export function DashboardStats() {
	const { data, isLoading, error } = useMatrizEmpleados();
	const { data: opData } = useMatrizEmpleados('OPERATIVO');
	const { data: admData } = useMatrizEmpleados('ADMINISTRATIVO');

	if (isLoading) {
		return (
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
				{Array.from({ length: 4 }).map((_, i) => (
					<div
						key={i}
						className="bg-white rounded-lg p-6 shadow-sm animate-pulse"
					>
						<div className="flex items-center gap-3">
							<div className="p-2 bg-gray-100 rounded-lg w-10 h-10 shrink-0" />
							<div className="flex-1">
								<div className="h-3 bg-gray-100 rounded w-28 mb-2" />
								<div className="h-7 bg-gray-200 rounded w-16 mb-1" />
								<div className="h-3 bg-gray-100 rounded w-32" />
							</div>
						</div>
					</div>
				))}
			</div>
		);
	}

	if (error) {
		return (
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
				<div className="bg-white rounded-lg p-6 shadow-sm lg:col-span-4">
					<p className="text-sm text-red-600">
						Error al cargar estadísticas
					</p>
				</div>
			</div>
		);
	}

	const empleados = data?.data?.empleados ?? [];
	const activos = empleados.filter((e) => e.estado !== 'CESADO');

	const operativos = opData?.data?.totalEmpleados ?? 0;
	const administrativos = admData?.data?.totalEmpleados ?? 0;

	// Contratos por vencer (≤30 days)
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const in7 = new Date(today);
	in7.setDate(today.getDate() + 7);
	const in30 = new Date(today);
	in30.setDate(today.getDate() + 30);

	const contratosVencer = activos.filter((emp) => {
		const d = parseDate(emp.vencimiento_contrato);
		return d !== null && d >= today && d <= in30;
	});
	const contratosCount = contratosVencer.length;
	const hasUrgent = contratosVencer.some((emp) => {
		const d = parseDate(emp.vencimiento_contrato)!;
		return d <= in7;
	});

	// Documentos faltantes (active employees only)
	const documentosFaltantes = activos.filter(
		(emp) =>
			emp.f_16_ficha_registral !== 'X' ||
			emp.decl_jurada_domicilio !== 'X' ||
			emp.curriculum_vitae !== 'X' ||
			emp.alta_sunat !== 'X' ||
			!emp.copia_dni ||
			!emp.carnet_sanidad ||
			!emp.ante_policiales_fecha_emision ||
			!emp.ante_penales_fecha_emision
	).length;

	// Cesados este mes
	const now = new Date();
	const currentMonth = now.getMonth();
	const currentYear = now.getFullYear();
	const cesadosEsteMes = empleados.filter((emp) => {
		if (!emp.fecha_ceses) return false;
		const d = parseDate(emp.fecha_ceses);
		return (
			d !== null &&
			d.getMonth() === currentMonth &&
			d.getFullYear() === currentYear
		);
	}).length;

	const contratosIconClass =
		contratosCount === 0
			? 'bg-gray-100 text-gray-500'
			: hasUrgent
				? 'bg-red-100 text-red-600'
				: 'bg-orange-100 text-orange-600';

	const mesNombre = now.toLocaleDateString('es-PE', {
		month: 'long',
		year: 'numeric',
	});

	return (
		<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
			{/* Empleados Activos */}
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="p-2 bg-primary/10 rounded-lg shrink-0">
						<Users className="h-6 w-6 text-primary" />
					</div>
					<div>
						<p className="text-sm text-text-secondary">Empleados Activos</p>
						<p className="text-2xl font-bold text-text-main">
							{activos.length}
						</p>
						<p className="text-xs text-text-secondary">
							{operativos} Operativos · {administrativos} Administrativos
						</p>
					</div>
				</div>
			</div>

			{/* Contratos por Vencer */}
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<div className="flex items-center gap-3">
					<div className={`p-2 rounded-lg shrink-0 ${contratosIconClass}`}>
						<Clock className="h-6 w-6" />
					</div>
					<div>
						<p className="text-sm text-text-secondary">Contratos por Vencer</p>
						<p className="text-2xl font-bold text-text-main">
							{contratosCount}
						</p>
						<p className="text-xs text-text-secondary">
							{contratosCount === 0
								? 'Sin vencimientos próximos'
								: 'En los próximos 30 días'}
						</p>
					</div>
				</div>
			</div>

			{/* Documentos Faltantes */}
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="p-2 bg-blue-100 rounded-lg shrink-0">
						<FileText className="h-6 w-6 text-blue-600" />
					</div>
					<div>
						<p className="text-sm text-text-secondary">
							Documentos Faltantes
						</p>
						<p className="text-2xl font-bold text-text-main">
							{documentosFaltantes}
						</p>
						<p className="text-xs text-text-secondary">
							Empleados con doc. incompleta
						</p>
					</div>
				</div>
			</div>

			{/* Cesados Este Mes */}
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="p-2 bg-red-100 rounded-lg shrink-0">
						<UserMinus className="h-6 w-6 text-red-500" />
					</div>
					<div>
						<p className="text-sm text-text-secondary">Cesados Este Mes</p>
						<p className="text-2xl font-bold text-text-main">
							{cesadosEsteMes}
						</p>
						<p
							className="text-xs text-text-secondary capitalize"
							suppressHydrationWarning
						>
							{mesNombre}
						</p>
					</div>
				</div>
			</div>
		</div>
	);
}
