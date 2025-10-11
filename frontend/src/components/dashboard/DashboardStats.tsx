// src/components/dashboard/DashboardStats.tsx
'use client'

import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { Users, FileText, Clock, TrendingUp } from 'lucide-react'

export function DashboardStats() {
  const { data, isLoading, error } = useMatrizEmpleados()

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-lg p-6 shadow-sm">
            <LoadingSpinner size="sm" text="" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <Users className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">Error</p>
              <p className="text-sm text-red-600">No disponible</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const empleados = data?.data?.empleados || []
  const totalEmpleados = empleados.length

  // Calcular estadísticas
  const documentosPendientes = empleados.filter(emp => 
    !emp.f_16_ficha_registral || 
    !emp.decl_jurada_domicilio || 
    !emp.curriculum_vitae || 
    !emp.alta_sunat
  ).length

  const contratosPorVencer = empleados.filter(emp => 
    emp.vencimiento_contrato !== 'INDETERMINADO' && 
    emp.vencimiento_contrato !== '' && 
    emp.vencimiento_contrato
  ).length

  const empleadosEnPlanilla = empleados.filter(emp => 
    emp.estado === 'PLANILLA'
  ).length

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-text-secondary">Total Empleados</p>
            <p className="text-2xl font-bold text-text-main">{totalEmpleados}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <FileText className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-text-secondary">Documentos Pendientes</p>
            <p className="text-2xl font-bold text-text-main">{documentosPendientes}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 rounded-lg">
            <Clock className="h-6 w-6 text-orange-600" />
          </div>
          <div>
            <p className="text-sm text-text-secondary">Contratos por Vencer</p>
            <p className="text-2xl font-bold text-text-main">{contratosPorVencer}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">
            <TrendingUp className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <p className="text-sm text-text-secondary">En Planilla</p>
            <p className="text-2xl font-bold text-text-main">{empleadosEnPlanilla}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
