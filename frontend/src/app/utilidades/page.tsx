import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { UtilidadesView } from '@/modules/rrhh/components/utilidades/UtilidadesView';
import { Banknote } from 'lucide-react';

export default function UtilidadesPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-50 rounded-xl">
              <Banknote className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-text-main">Utilidades</h1>
              <p className="text-sm text-text-secondary mt-0.5">
                Participación de utilidades (D.L. 892) — carga, confirma y consulta por año
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <UtilidadesView />
      </div>
    </DashboardLayout>
  );
}
