'use client';

import { useRef, useState, useEffect } from 'react';
import { Search, Bell, User, AlertTriangle, Clock, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useNotificaciones } from '@/hooks/useNotificaciones';

// ─── Formato de fecha ────────────────────────────────────────────────────────

function formatFecha(d: Date): string {
	return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─── Panel de notificaciones ─────────────────────────────────────────────────

function NotificacionesPanel({ onClose }: { onClose: () => void }) {
	const { vencidos, proximos, isLoading } = useNotificaciones();

	return (
		<div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
			{/* Header */}
			<div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
				<span className="text-sm font-semibold text-text-main">Notificaciones</span>
				<button
					type="button"
					onClick={onClose}
					className="p-1 rounded hover:bg-gray-100 text-text-secondary transition-colors"
				>
					<X className="h-3.5 w-3.5" />
				</button>
			</div>

			<div className="max-h-96 overflow-y-auto">
				{isLoading ? (
					<div className="py-8 text-center text-sm text-text-secondary">Cargando...</div>
				) : vencidos.length === 0 && proximos.length === 0 ? (
					<div className="py-8 text-center text-sm text-text-secondary">
						Sin alertas de contratos
					</div>
				) : (
					<>
						{/* Contratos vencidos */}
						{vencidos.length > 0 && (
							<div>
								<div className="px-4 py-2 bg-red-50 border-b border-red-100">
									<span className="text-xs font-semibold text-red-700 uppercase tracking-wide">
										Contratos Vencidos ({vencidos.length})
									</span>
								</div>
								{vencidos.map((alerta) => (
									<div
										key={`vencido-${alerta.dni}`}
										className="flex items-start gap-3 px-4 py-3 border-b border-gray-50 hover:bg-red-50/40 transition-colors"
									>
										<AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
										<div className="flex-1 min-w-0">
											<p className="text-xs font-medium text-text-main truncate">
												{alerta.nombre}
											</p>
											<p className="text-xs text-red-600 mt-0.5">
												Venció el {formatFecha(alerta.fecha)}{' '}
												<span className="font-semibold">
													(hace {Math.abs(alerta.diasRestantes)} día{Math.abs(alerta.diasRestantes) !== 1 ? 's' : ''})
												</span>
											</p>
										</div>
									</div>
								))}
							</div>
						)}

						{/* Contratos próximos a vencer */}
						{proximos.length > 0 && (
							<div>
								<div className="px-4 py-2 bg-orange-50 border-b border-orange-100">
									<span className="text-xs font-semibold text-orange-700 uppercase tracking-wide">
										Próximos a Vencer ({proximos.length})
									</span>
								</div>
								{proximos.map((alerta) => (
									<div
										key={`proximo-${alerta.dni}`}
										className="flex items-start gap-3 px-4 py-3 border-b border-gray-50 hover:bg-orange-50/40 transition-colors"
									>
										<Clock className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" />
										<div className="flex-1 min-w-0">
											<p className="text-xs font-medium text-text-main truncate">
												{alerta.nombre}
											</p>
											<p className="text-xs text-orange-600 mt-0.5">
												Vence el {formatFecha(alerta.fecha)}{' '}
												<span className="font-semibold">
													(en {alerta.diasRestantes} día{alerta.diasRestantes !== 1 ? 's' : ''})
												</span>
											</p>
										</div>
									</div>
								))}
							</div>
						)}
					</>
				)}
			</div>
		</div>
	);
}

// ─── Topbar ───────────────────────────────────────────────────────────────────

export function Topbar() {
	const [panelOpen, setPanelOpen] = useState(false);
	const bellRef = useRef<HTMLDivElement>(null);
	const { total, vencidos } = useNotificaciones();

	// Cerrar al hacer click fuera
	useEffect(() => {
		const handler = (e: MouseEvent) => {
			if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
				setPanelOpen(false);
			}
		};
		document.addEventListener('mousedown', handler);
		return () => document.removeEventListener('mousedown', handler);
	}, []);

	const badgeColor = vencidos.length > 0 ? 'bg-red-500' : 'bg-orange-400';

	return (
		<div className="bg-white border-b border-gray-200 px-6 py-4">
			<div className="flex items-center justify-between">
				{/* Left side - Search */}
				<div className="flex-1 max-w-md">
					<div className="relative">
						<Search
							className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-secondary"
							size={16}
						/>
						<Input
							placeholder="Buscar empleado, documento..."
							className="pl-10 bg-secondary border-0 focus:ring-2 focus:ring-primary"
						/>
					</div>
				</div>

				{/* Right side */}
				<div className="flex items-center gap-4">
					{/* Notifications */}
					<div className="relative" ref={bellRef}>
						<button
							type="button"
							onClick={() => setPanelOpen((o) => !o)}
							className="relative p-2 rounded-lg text-text-secondary hover:text-text-main hover:bg-gray-100 transition-colors"
						>
							<Bell size={18} />
							{total > 0 && (
								<span
									className={`absolute -top-0.5 -right-0.5 h-4 w-4 flex items-center justify-center rounded-full text-white text-[10px] font-bold ${badgeColor}`}
								>
									{total > 9 ? '9+' : total}
								</span>
							)}
						</button>

						{panelOpen && (
							<NotificacionesPanel onClose={() => setPanelOpen(false)} />
						)}
					</div>

					{/* User */}
					<div className="flex items-center gap-3">
						<div className="text-right">
							<div className="text-sm font-medium text-text-main">Usuario Admin</div>
							<div className="text-xs text-text-secondary">Recursos Humanos</div>
						</div>
						<div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
							<User size={16} className="text-white" />
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
