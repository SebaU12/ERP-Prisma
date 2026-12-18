'use client'

import { useState } from 'react'
import { Calculator, Upload, ChevronLeft, Users, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CTSPeriodosGrid } from './CTSPeriodosGrid'
import { CTSEmpleadosGrid } from './CTSEmpleadosGrid'
import { CTSCalcularModal } from './CTSCalcularModal'
import { CTSImportarModal } from './CTSImportarModal'
import { CTSBoletasMasivasModal } from './CTSBoletasMasivasModal'
import type { CTSPeriodo } from '@/modules/rrhh/types/cts.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}

// ─── Main View ────────────────────────────────────────────────────────────────

export function CTSView() {
  const [selectedPeriodo, setSelectedPeriodo] = useState<CTSPeriodo | null>(null)
  const [showCalcularModal, setShowCalcularModal] = useState(false)
  const [showImportarModal, setShowImportarModal] = useState(false)
  const [boletasMasivasPeriodo, setBoletasMasivasPeriodo] = useState<CTSPeriodo | null>(null)

  const handleVerDetalle = (periodo: CTSPeriodo) => {
    setSelectedPeriodo(periodo)
  }

  const handleVolver = () => {
    setSelectedPeriodo(null)
  }

  const totalCTS =
    selectedPeriodo?.total_cts ??
    selectedPeriodo?.detalle?.reduce((s, e) => s + e.monto_cts, 0) ?? 0
  const totalEmpleados =
    selectedPeriodo?.total_empleados ??
    selectedPeriodo?._count?.detalle ??
    selectedPeriodo?.detalle?.length ?? 0

  return (
    <div className="space-y-4">
      {/* Modals */}
      {showCalcularModal && (
        <CTSCalcularModal
          onClose={() => setShowCalcularModal(false)}
          onSuccess={() => setShowCalcularModal(false)}
        />
      )}
      {showImportarModal && (
        <CTSImportarModal
          onClose={() => setShowImportarModal(false)}
          onSuccess={() => setShowImportarModal(false)}
        />
      )}
      {boletasMasivasPeriodo && (
        <CTSBoletasMasivasModal
          periodo={boletasMasivasPeriodo}
          onClose={() => setBoletasMasivasPeriodo(null)}
        />
      )}

      {selectedPeriodo ? (
        // ── Vista detalle de período ──
        <>
          {/* Sub-header para detalle */}
          <div className="bg-white rounded-xl p-4 shadow-sm flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={handleVolver}
                className="p-2 rounded-lg hover:bg-gray-100 text-text-secondary transition-colors"
                title="Volver a períodos"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div>
                <p className="font-semibold text-text-main">
                  {selectedPeriodo.semestre} {selectedPeriodo.anio}
                </p>
                <p className="text-xs text-text-secondary">
                  {selectedPeriodo.origen_datos === 'CALCULADO' ? 'Calculado' : 'Importado'} —{' '}
                  {selectedPeriodo.estado === 'DEPOSITADO' ? 'Depositado' : 'Pendiente'}
                </p>
              </div>
            </div>

            {/* Stats rápidos */}
            <div className="flex gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <Users className="h-4 w-4 text-text-secondary" />
                <span className="text-sm text-text-secondary">Empleados:</span>
                <span className="text-sm font-bold text-text-main">{totalEmpleados}</span>
              </div>
              {totalCTS > 0 && (
                <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                  <DollarSign className="h-4 w-4 text-text-secondary" />
                  <span className="text-sm text-text-secondary">Total CTS:</span>
                  <span className="text-sm font-bold text-prisma-blue">{formatCurrency(totalCTS)}</span>
                </div>
              )}
            </div>
          </div>

          <CTSEmpleadosGrid
            periodoId={selectedPeriodo.id}
            periodo={selectedPeriodo}
          />
        </>
      ) : (
        // ── Vista lista de períodos ──
        <>
          {/* Toolbar */}
          <div className="bg-white rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-text-main">Períodos CTS</p>
              <p className="text-xs text-text-secondary mt-0.5">
                Gestión semestral de Compensación por Tiempo de Servicios
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowImportarModal(true)}
              >
                <Upload className="h-4 w-4 mr-2" />
                Cargar plantilla
              </Button>
              <Button
                size="sm"
                onClick={() => setShowCalcularModal(true)}
              >
                <Calculator className="h-4 w-4 mr-2" />
                Calcular CTS
              </Button>
            </div>
          </div>

          <CTSPeriodosGrid
            onVerDetalle={handleVerDetalle}
            onGenerarBoletas={(periodo) => setBoletasMasivasPeriodo(periodo)}
          />
        </>
      )}
    </div>
  )
}
