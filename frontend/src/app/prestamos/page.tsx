import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PrestamosGrid } from '@/modules/rrhh/components/prestamos/PrestamosGrid';

export default function PrestamosPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-text-main mb-1">
            Control de Préstamos y Descuentos
          </h1>
          <p className="text-text-secondary text-sm">
            Registro y seguimiento de deudas, siniestros y descuentos por empleado.
            El cronograma muestra las cuotas mensuales desde el mes actual hasta el fin de la deuda.
          </p>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm">
          <PrestamosGrid />
        </div>
      </div>
    </DashboardLayout>
  );
}
