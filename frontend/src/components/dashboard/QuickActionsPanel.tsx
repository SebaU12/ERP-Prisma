import Link from 'next/link';
import { Users, CalendarClock, Receipt, FileText, Settings } from 'lucide-react';

const actions = [
	{ label: 'Matriz de Personal', href: '/matriz-empleados', icon: Users },
	{ label: 'Procesar Tareos', href: '/tareos', icon: CalendarClock },
	{ label: 'Planilla de Pagos', href: '/pagos', icon: Receipt },
	{ label: 'Emitir Boletas', href: '/pagos', icon: FileText },
	{ label: 'Configuración', href: '/configuracion', icon: Settings },
];

export function QuickActionsPanel() {
	return (
		<div className="bg-white rounded-lg p-6 shadow-sm">
			<h3 className="text-lg font-semibold text-text-main mb-4">
				Acciones Rápidas
			</h3>
			<div className="grid grid-cols-2 gap-3">
				{actions.map(({ label, href, icon: Icon }) => (
					<Link
						key={label}
						href={href}
						className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-100 hover:border-primary/30 hover:bg-primary/5 transition-colors text-center"
					>
						<Icon className="h-6 w-6 text-primary" />
						<span className="text-xs font-medium text-text-main leading-snug">
							{label}
						</span>
					</Link>
				))}
			</div>
		</div>
	);
}
