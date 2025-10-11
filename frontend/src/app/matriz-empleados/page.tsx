// src/app/matriz-empleados/page.tsx
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { MatrizEmpleadosGrid } from '@/components/matrices/MatrizEmpleadosGrid'

export default function MatrizEmpleadosPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-text-main mb-2">
            Matriz de Empleados
          </h1>
          <p className="text-text-secondary">
            Gestión completa de la información del personal - Sistema ERP Prisma SAC
          </p>
        </div>

        {/* Grid Component */}
        <MatrizEmpleadosGrid />
      </div>
    </DashboardLayout>
  )
}
