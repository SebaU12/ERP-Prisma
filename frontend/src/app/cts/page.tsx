import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { CTSView } from '@/modules/rrhh/components/cts/CTSView'
import { PiggyBank } from 'lucide-react'

export default function CTSPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-xl">
              <PiggyBank className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-text-main">CTS</h1>
              <p className="text-sm text-text-secondary mt-0.5">
                Compensación por Tiempo de Servicios — cálculo y depósito semestral
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <CTSView />
      </div>
    </DashboardLayout>
  )
}
