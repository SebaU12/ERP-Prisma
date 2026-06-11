'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Clock, CreditCard, FileWarning, ArrowRight, X, IdCard } from 'lucide-react';
import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados';
import { useArchivosPendientes } from '@/hooks/useTareo';

const MESES_ES = [
	'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
	'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function parseDate(str: string | null | undefined): Date | null {
	if (!str || str === 'INDETERMINADO') return null;
	const dmY = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (dmY) return new Date(+dmY[3], +dmY[2] - 1, +dmY[1]);
	const d = new Date(str);
	return isNaN(d.getTime()) ? null : d;
}

function formatDate(d: Date): string {
	return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

type AlertColor = 'red' | 'amber' | 'blue';

interface BreveteEmpleado {
	dni: string;
	nombre: string;
	fecha: Date;
	diasRestantes: number;
}

interface Alert {
	key: string;
	icon: React.ReactNode;
	message: string;
	href: string;
	color: AlertColor;
	onClick?: () => void;
}

const colorClasses: Record<AlertColor, { wrapper: string; icon: string; text: string; link: string }> = {
	red: {
		wrapper: 'bg-red-50 border-red-200',
		icon: 'bg-red-100 text-red-600',
		text: 'text-red-800',
		link: 'text-red-500 hover:text-red-700',
	},
	amber: {
		wrapper: 'bg-amber-50 border-amber-200',
		icon: 'bg-amber-100 text-amber-600',
		text: 'text-amber-800',
		link: 'text-amber-500 hover:text-amber-700',
	},
	blue: {
		wrapper: 'bg-blue-50 border-blue-200',
		icon: 'bg-blue-100 text-blue-600',
		text: 'text-blue-800',
		link: 'text-blue-500 hover:text-blue-700',
	},
};

// ─── Brevetes modal ───────────────────────────────────────────────────────────

function BreveteModal({
	empleados,
	onClose,
}: {
	empleados: BreveteEmpleado[];
	onClose: () => void;
}) {
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
			<div className="absolute inset-0 bg-black/40" onClick={onClose} />
			<div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
				{/* Header */}
				<div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
					<div className="flex items-center gap-2">
						<FileWarning className="h-4 w-4 text-amber-500" />
						<span className="text-sm font-semibold text-text-main">
							Brevetes vencidos o por vencer
						</span>
					</div>
					<button
						type="button"
						onClick={onClose}
						className="p-1 rounded hover:bg-gray-100 text-text-secondary"
					>
						<X className="h-4 w-4" />
					</button>
				</div>

				{/* List */}
				<div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
					{empleados.map((emp) => {
						const vencido = emp.fecha < today;
						return (
							<div key={emp.dni} className="flex items-start gap-3 px-5 py-3">
								<IdCard className={`h-4 w-4 flex-shrink-0 mt-0.5 ${vencido ? 'text-red-500' : 'text-amber-500'}`} />
								<div className="flex-1 min-w-0">
									<p className="text-xs font-medium text-text-main truncate">{emp.nombre}</p>
									<p className="text-xs text-text-secondary">DNI: {emp.dni}</p>
								</div>
								<div className="text-right flex-shrink-0">
									<p className={`text-xs font-semibold ${vencido ? 'text-red-600' : 'text-amber-600'}`}>
										{formatDate(emp.fecha)}
									</p>
									<p className={`text-xs ${vencido ? 'text-red-500' : 'text-amber-500'}`}>
										{vencido
											? `Venció hace ${Math.abs(emp.diasRestantes)} día${Math.abs(emp.diasRestantes) !== 1 ? 's' : ''}`
											: `Vence en ${emp.diasRestantes} día${emp.diasRestantes !== 1 ? 's' : ''}`}
									</p>
								</div>
							</div>
						);
					})}
				</div>

				{/* Footer */}
				<div className="px-5 py-3 border-t border-gray-100 flex justify-end">
					<Link
						href="/matriz-empleados"
						onClick={onClose}
						className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
					>
						Ver en matriz de empleados
						<ArrowRight className="h-3 w-3" />
					</Link>
				</div>
			</div>
		</div>
	);
}

// ─── AlertsBar ────────────────────────────────────────────────────────────────

export function AlertsBar() {
	const now = new Date();
	const mes = now.getMonth() + 1;
	const anio = now.getFullYear();
	const [breveteModalOpen, setBreveteModalOpen] = useState(false);

	const { data: empleadosData } = useMatrizEmpleados();
	const tareoQuery = useArchivosPendientes(mes, anio);

	const empleados = empleadosData?.data?.empleados ?? [];
	const activos = empleados.filter((e) => e.estado !== 'CESADO');

	// Tareos pendientes
	const tareoPending =
		!tareoQuery.isError && tareoQuery.data?.data?.total
			? tareoQuery.data.data.total
			: 0;

	// Contratos urgentes (≤7 days)
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const in7 = new Date(today);
	in7.setDate(today.getDate() + 7);

	const contratosUrgentes = activos.filter((emp) => {
		const d = parseDate(emp.vencimiento_contrato);
		return d !== null && d >= today && d <= in7;
	}).length;

	// Brevetes vencidos o por vencer (≤30 days)
	const in30 = new Date(today);
	in30.setDate(today.getDate() + 30);

	const brevetesList: BreveteEmpleado[] = activos
		.filter((emp) => {
			const d = parseDate(emp.fecha_vencimiento_brevete);
			return d !== null && d <= in30;
		})
		.map((emp) => {
			const d = parseDate(emp.fecha_vencimiento_brevete)!;
			const diasRestantes = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
			return {
				dni: emp.dni,
				nombre: `${emp.apellido_paterno} ${emp.apellido_materno}, ${emp.nombres}`,
				fecha: d,
				diasRestantes,
			};
		})
		.sort((a, b) => a.fecha.getTime() - b.fecha.getTime());

	// Sin cuenta bancaria
	const sinCuentaBancaria = activos.filter(
		(emp) => !emp.banco_cuenta_haberes || emp.banco_cuenta_haberes.trim() === ''
	).length;

	const alerts: Alert[] = [];

	if (tareoPending > 0) {
		alerts.push({
			key: 'tareo',
			icon: <Clock className="h-4 w-4" />,
			message: `${tareoPending} archivo${tareoPending > 1 ? 's' : ''} de tareo sin procesar para ${MESES_ES[mes - 1]} ${anio}`,
			href: '/tareos',
			color: 'amber',
		});
	}

	if (contratosUrgentes > 0) {
		alerts.push({
			key: 'contratos',
			icon: <AlertTriangle className="h-4 w-4" />,
			message: `${contratosUrgentes} contrato${contratosUrgentes > 1 ? 's' : ''} vence${contratosUrgentes === 1 ? '' : 'n'} en los próximos 7 días`,
			href: '/matriz-empleados',
			color: 'red',
		});
	}

	if (brevetesList.length > 0) {
		alerts.push({
			key: 'brevetes',
			icon: <FileWarning className="h-4 w-4" />,
			message: `${brevetesList.length} brevete${brevetesList.length > 1 ? 's' : ''} vencido${brevetesList.length !== 1 ? 's' : ''} o por vencer`,
			href: '#',
			color: 'amber',
			onClick: () => setBreveteModalOpen(true),
		});
	}

	if (sinCuentaBancaria > 0) {
		alerts.push({
			key: 'bancaria',
			icon: <CreditCard className="h-4 w-4" />,
			message: `${sinCuentaBancaria} empleado${sinCuentaBancaria > 1 ? 's' : ''} sin cuenta bancaria registrada`,
			href: '/matriz-empleados',
			color: 'blue',
		});
	}

	if (alerts.length === 0) return null;

	return (
		<>
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
				{alerts.map((alert) => {
					const c = colorClasses[alert.color];
					const inner = (
						<>
							<div className={`p-1.5 rounded-md shrink-0 ${c.icon}`}>
								{alert.icon}
							</div>
							<p className={`text-xs flex-1 leading-snug ${c.text}`}>
								{alert.message}
							</p>
							<ArrowRight className={`h-4 w-4 shrink-0 ${c.link}`} />
						</>
					);

					if (alert.onClick) {
						return (
							<button
								key={alert.key}
								type="button"
								onClick={alert.onClick}
								className={`flex items-center gap-3 p-3 rounded-lg border w-full text-left cursor-pointer hover:brightness-95 transition-all ${c.wrapper}`}
							>
								{inner}
							</button>
						);
					}

					return (
						<Link
							key={alert.key}
							href={alert.href}
							className={`flex items-center gap-3 p-3 rounded-lg border hover:brightness-95 transition-all ${c.wrapper}`}
						>
							{inner}
						</Link>
					);
				})}
			</div>

			{breveteModalOpen && (
				<BreveteModal
					empleados={brevetesList}
					onClose={() => setBreveteModalOpen(false)}
				/>
			)}
		</>
	);
}
