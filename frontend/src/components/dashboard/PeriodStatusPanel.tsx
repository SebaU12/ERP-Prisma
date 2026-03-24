'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { useArchivosPendientes } from '@/hooks/useTareo';

const MESES_ES = [
	'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
	'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function PeriodStatusPanel() {
	const now = new Date();
	const mes = now.getMonth() + 1;
	const anio = now.getFullYear();
	const mesNombre = MESES_ES[mes - 1];

	const { data, isLoading, isError } = useArchivosPendientes(mes, anio);
	const pending = data?.data?.total ?? 0;

	return (
		<div className="bg-white rounded-lg p-6 shadow-sm space-y-4">
			<div>
				<h3 className="text-lg font-semibold text-text-main">
					Período Actual
				</h3>
				<p
					className="text-text-secondary text-sm"
					suppressHydrationWarning
				>
					{mesNombre} {anio}
				</p>
			</div>

			{/* Tareo status */}
			<div className="space-y-2">
				<p className="text-xs font-medium text-text-secondary uppercase tracking-wide">
					Archivos de Tareo
				</p>

				{isLoading ? (
					<div className="flex items-center gap-2 text-text-secondary">
						<Loader2 className="h-4 w-4 animate-spin" />
						<span className="text-sm">Verificando...</span>
					</div>
				) : isError ? (
					<div className="flex items-center gap-2 text-gray-400">
						<AlertCircle className="h-4 w-4" />
						<span className="text-sm">Drive no conectado</span>
					</div>
				) : pending === 0 ? (
					<div className="flex items-center gap-2 text-text-secondary">
						<Clock className="h-4 w-4" />
						<span className="text-sm">No se detectaron archivos pendientes</span>
					</div>
				) : (
					<div className="flex items-start gap-2 text-amber-600">
						<CheckCircle className="h-4 w-4 mt-0.5 shrink-0" />
						<span className="text-sm">
							{pending} archivo{pending > 1 ? 's' : ''} pendiente
							{pending > 1 ? 's' : ''} de procesar
						</span>
					</div>
				)}
			</div>

			<Link
				href="/tareos"
				className="flex items-center justify-between w-full px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
			>
				Ir a Tareos
				<ArrowRight className="h-4 w-4" />
			</Link>

			<div className="border-t pt-4">
				<Link
					href="/pagos"
					className="flex items-center justify-between text-sm text-text-secondary hover:text-text-main transition-colors"
					suppressHydrationWarning
				>
					<span>
						Ver Planilla {mesNombre} {anio}
					</span>
					<ArrowRight className="h-3.5 w-3.5" />
				</Link>
			</div>
		</div>
	);
}
