import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PagosGrid } from '@/components/pagos/PagosGrid';
import { Receipt } from 'lucide-react';

export default function PagosPage() {
	return (
		<DashboardLayout>
			<div className="space-y-4">
				{/* Header */}
				<div className="bg-white rounded-xl p-6 shadow-sm">
					<div className="flex items-center gap-4">
						<div className="p-3 bg-green-50 rounded-xl">
							<Receipt className="h-6 w-6 text-green-600" />
						</div>
						<div>
							<h1 className="text-2xl font-bold text-text-main">Planilla de Pagos</h1>
							<p className="text-sm text-text-secondary mt-0.5">
								Remuneración mensual — genera, revisa y actualiza la planilla
							</p>
						</div>
					</div>
				</div>

				{/* Grid */}
				<PagosGrid />
			</div>
		</DashboardLayout>
	);
}
