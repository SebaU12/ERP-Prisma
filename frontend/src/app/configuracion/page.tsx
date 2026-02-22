import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TareoConfiguracionPanel } from '@/components/settings/TareoConfiguracionPanel';
import { Settings, CalendarClock, ChevronRight } from 'lucide-react';

// Settings sections metadata — extend here when more sections are added
const sections = [
	{
		id: 'tareos',
		icon: CalendarClock,
		label: 'Tareos',
		description: 'Carpeta de Google Drive y patrón de archivos para procesamiento de tareos',
		color: 'text-blue-600',
		bg: 'bg-blue-50',
		border: 'border-blue-200',
	},
];

export default function ConfiguracionPage() {
	return (
		<DashboardLayout>
			<div className="space-y-6 max-w-4xl mx-auto">
				{/* Page header */}
				<div className="bg-white rounded-xl p-6 shadow-sm">
					<div className="flex items-center gap-4">
						<div className="p-3 bg-gray-100 rounded-xl">
							<Settings className="h-6 w-6 text-text-main" />
						</div>
						<div>
							<h1 className="text-2xl font-bold text-text-main">
								Configuración del Sistema
							</h1>
							<p className="text-sm text-text-secondary mt-0.5">
								Gestiona las integraciones y parámetros del sistema ERP Prisma
							</p>
						</div>
					</div>

					{/* Section tiles */}
					<div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
						{sections.map((s) => {
							const Icon = s.icon;
							return (
								<div
									key={s.id}
									className={`flex items-center gap-4 p-4 rounded-xl border ${s.border} ${s.bg} cursor-default`}
								>
									<div className={`p-2.5 bg-white rounded-lg shadow-sm`}>
										<Icon className={`h-5 w-5 ${s.color}`} />
									</div>
									<div className="flex-1 min-w-0">
										<p className="text-sm font-semibold text-text-main">
											{s.label}
										</p>
										<p className="text-xs text-text-secondary mt-0.5 truncate">
											{s.description}
										</p>
									</div>
									<ChevronRight className="h-4 w-4 text-text-secondary flex-shrink-0" />
								</div>
							);
						})}
					</div>
				</div>

				{/* ── Tareo configuration card ── */}
				<div className="bg-white rounded-xl shadow-sm overflow-hidden">
					{/* Card header */}
					<div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
						<div className="p-2.5 bg-blue-50 rounded-xl">
							<CalendarClock className="h-5 w-5 text-blue-600" />
						</div>
						<div>
							<h2 className="text-base font-bold text-text-main">
								Configuración de Tareos
							</h2>
							<p className="text-xs text-text-secondary mt-0.5">
								Define la carpeta de Google Drive donde se almacenan los archivos de tareo
							</p>
						</div>
					</div>

					{/* Card body */}
					<div className="px-6 py-5">
						<TareoConfiguracionPanel />
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
