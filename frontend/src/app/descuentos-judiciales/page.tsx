'use client'

import { useState, useEffect } from 'react'
import { Scale, ChevronLeft, ChevronRight } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { DescuentosJudicialesGrid } from '@/modules/rrhh/components/descuentos-judiciales/DescuentosJudicialesGrid'

const MESES = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export default function DescuentosJudicialesPage() {
  const [mes, setMes] = useState(1)
  const [anio, setAnio] = useState(2025)

  useEffect(() => {
    const now = new Date()
    setMes(now.getMonth() + 1)
    setAnio(now.getFullYear())
  }, [])

  const retroceder = () => {
    if (mes === 1) { setMes(12); setAnio(a => a - 1) }
    else setMes(m => m - 1)
  }

  const avanzar = () => {
    if (mes === 12) { setMes(1); setAnio(a => a + 1) }
    else setMes(m => m + 1)
  }

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-50 rounded-xl">
                <Scale className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-text-main">Descuentos Judiciales</h1>
                <p className="text-sm text-text-secondary mt-0.5">
                  Registro mensual de descuentos por orden judicial de empleados
                </p>
              </div>
            </div>

            {/* Period selector */}
            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-4 py-2">
              <button onClick={retroceder} className="p-1 rounded hover:bg-gray-200 transition-colors">
                <ChevronLeft className="h-4 w-4 text-text-secondary" />
              </button>
              <div className="flex items-center gap-2 px-2">
                <select
                  value={mes}
                  onChange={(e) => setMes(Number(e.target.value))}
                  className="text-sm font-semibold text-text-main bg-transparent border-none outline-none cursor-pointer"
                >
                  {MESES.slice(1).map((nombre, i) => (
                    <option key={i + 1} value={i + 1}>{nombre}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={anio}
                  onChange={(e) => setAnio(Number(e.target.value))}
                  className="w-16 text-sm font-semibold text-text-main bg-transparent border-none outline-none text-center"
                  min={2000}
                  max={2099}
                />
              </div>
              <button onClick={avanzar} className="p-1 rounded hover:bg-gray-200 transition-colors">
                <ChevronRight className="h-4 w-4 text-text-secondary" />
              </button>
            </div>
          </div>
        </div>

        {/* Grid */}
        <DescuentosJudicialesGrid mes={mes} anio={anio} />
      </div>
    </DashboardLayout>
  )
}
