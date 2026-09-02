import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ReintegrosView } from '@/modules/rrhh/components/reintegros/ReintegrosView'
import { Undo2 } from 'lucide-react'

export default function ReintegrosPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-xl">
              <Undo2 className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-text-main">Reintegros</h1>
              <p className="text-sm text-text-secondary mt-0.5">
                Cargue ajustes por vueltas detectadas después del cierre del tareo y aplíquelos a pagos.
              </p>
            </div>
          </div>
        </div>

        <ReintegrosView />
      </div>
    </DashboardLayout>
  )
}
