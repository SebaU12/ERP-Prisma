'use client';

import Link from 'next/link';
import { AlertTriangle, Clock, CreditCard, FileWarning, ArrowRight } from 'lucide-react';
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

type AlertColor = 'red' | 'amber' | 'blue';

interface Alert {
	key: string;
	icon: React.ReactNode;
	message: string;
	href: string;
	color: AlertColor;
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

export function AlertsBar() {
	const now = new Date();
	const mes = now.getMonth() + 1;
	const anio = now.getFullYear();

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

	const brevetesPorVencer = activos.filter((emp) => {
		const d = parseDate(emp.fecha_vencimiento_brevete);
		return d !== null && d <= in30;
	}).length;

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

	if (brevetesPorVencer > 0) {
		alerts.push({
			key: 'brevetes',
			icon: <FileWarning className="h-4 w-4" />,
			message: `${brevetesPorVencer} brevete${brevetesPorVencer > 1 ? 's' : ''} vencido${brevetesPorVencer !== 1 ? 's' : ''} o por vencer`,
			href: '/matriz-empleados',
			color: 'amber',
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
		<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
			{alerts.map((alert) => {
				const c = colorClasses[alert.color];
				return (
					<div
						key={alert.key}
						className={`flex items-center gap-3 p-3 rounded-lg border ${c.wrapper}`}
					>
						<div className={`p-1.5 rounded-md shrink-0 ${c.icon}`}>
							{alert.icon}
						</div>
						<p className={`text-xs flex-1 leading-snug ${c.text}`}>
							{alert.message}
						</p>
						<Link href={alert.href} className={`shrink-0 ${c.link}`}>
							<ArrowRight className="h-4 w-4" />
						</Link>
					</div>
				);
			})}
		</div>
	);
}
