import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TareoConfiguracionPanel } from '@/components/settings/TareoConfiguracionPanel';
import { AfpTasasPanel } from '@/components/settings/AfpTasasPanel';
import { TasasLegalesPanel } from '@/components/settings/TasasLegalesPanel';
import { Settings, CalendarClock, Percent, Shield } from 'lucide-react';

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
	{
		id: 'afp-tasas',
		icon: Percent,
		label: 'Tasas AFP',
		description: 'Comisiones y aportes de HABITAT, INTEGRA, PROFUTURO y PRIMA por período',
		color: 'text-emerald-600',
		bg: 'bg-emerald-50',
		border: 'border-emerald-200',
	},
	{
		id: 'tasas-legales',
		icon: Shield,
		label: 'Tasas Legales',
		description: 'SNP/ONP, ESSALUD y bonificación gratificación por período',
		color: 'text-violet-600',
		bg: 'bg-violet-50',
		border: 'border-violet-200',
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

					{/* Section tabs */}
					<div className="mt-4 flex gap-2 flex-wrap">
						{sections.map((s) => {
							const Icon = s.icon;
							return (
								<div
									key={s.id}
									className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 cursor-default"
								>
									<Icon className={`h-3.5 w-3.5 ${s.color}`} />
									<span className="text-sm font-medium text-text-main">{s.label}</span>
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

				{/* ── AFP Tasas configuration card ── */}
				<div className="bg-white rounded-xl shadow-sm overflow-hidden">
					{/* Card header */}
					<div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
						<div className="p-2.5 bg-emerald-50 rounded-xl">
							<Percent className="h-5 w-5 text-emerald-600" />
						</div>
						<div>
							<h2 className="text-base font-bold text-text-main">
								Tasas AFP
							</h2>
							<p className="text-xs text-text-secondary mt-0.5">
								Actualiza las comisiones y aportes de cada AFP a partir del período indicado
							</p>
						</div>
					</div>

					{/* Card body */}
					<div className="px-6 py-5">
						<AfpTasasPanel />
					</div>
				</div>

				{/* ── Tasas Legales configuration card ── */}
				<div className="bg-white rounded-xl shadow-sm overflow-hidden">
					<div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
						<div className="p-2.5 bg-violet-50 rounded-xl">
							<Shield className="h-5 w-5 text-violet-600" />
						</div>
						<div>
							<h2 className="text-base font-bold text-text-main">
								Tasas Legales
							</h2>
							<p className="text-xs text-text-secondary mt-0.5">
								Configura SNP/ONP, ESSALUD y bonificación gratificación a partir del período indicado
							</p>
						</div>
					</div>
					<div className="px-6 py-5">
						<TasasLegalesPanel />
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
