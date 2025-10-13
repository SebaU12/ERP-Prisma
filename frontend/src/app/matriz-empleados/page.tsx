import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { MatrizEmpleadosGrid } from '@/components/matrices/MatrizEmpleadosGrid';

export default function MatrizEmpleadosPage() {
	return (
		<DashboardLayout>
			<div className="space-y-6">
				<div className="bg-white rounded-lg p-6 shadow-sm">
					<h1 className="text-2xl font-bold text-text-main mb-2">
						Matriz de Empleados
					</h1>
					<p className="text-text-secondary">
						Gestion completa de la informacion del personal - Sistema ERP Prisma
						SAC
					</p>
					<p className="text-sm text-text-secondary mt-2">
						Selecciona el tipo de empleado para visualizar su matriz
						correspondiente. Puedes exportar a Excel o realizar actualizaciones
						masivas mediante archivo.
					</p>
				</div>

				<MatrizEmpleadosGrid />
			</div>
		</DashboardLayout>
	);
}
