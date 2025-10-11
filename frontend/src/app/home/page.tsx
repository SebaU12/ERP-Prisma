// src/app/home/page.tsx
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { DashboardStats } from '@/components/dashboard/DashboardStats'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Edit, Send } from 'lucide-react'

export default function HomePage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-text-main mb-2">
                ¡Buen día, Usuario Admin!
              </h1>
              <p className="text-text-secondary">
                Aquí tienes un resumen de la actividad de hoy
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Sistema Online
              </Badge>
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                Actualizado
              </Badge>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <DashboardStats />

        {/* Action Cards and News */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Action Cards */}
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-text-main mb-4">
              Acciones Rápidas
            </h3>
            <div className="space-y-3">
              <Button className="w-full justify-start" variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Agregar Nuevo Empleado
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Edit className="mr-2 h-4 w-4" />
                Actualizar Información
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Send className="mr-2 h-4 w-4" />
                Procesar Planilla
              </Button>
            </div>
          </div>

          {/* News Cards */}
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-text-main mb-4">
              Notificaciones Recientes
            </h3>
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                <p className="text-sm font-medium text-blue-800">
                  Actualización del Sistema
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Nueva versión disponible con mejoras de rendimiento
                </p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
                <p className="text-sm font-medium text-yellow-800">
                  Recordatorio
                </p>
                <p className="text-xs text-yellow-600 mt-1">
                  Revisar contratos próximos a vencer este mes
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
                <p className="text-sm font-medium text-green-800">
                  Sistema Operativo
                </p>
                <p className="text-xs text-green-600 mt-1">
                  Todos los servicios funcionando correctamente
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
