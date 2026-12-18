'use client'

import { useState } from 'react'
import {
  Loader2,
  AlertCircle,
  FileSpreadsheet,
  Trash2,
  Eye,
  Download,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCTSPeriodos, useEliminarCTSPeriodo, useExportarCTSExcel } from '@/modules/rrhh/hooks/useCTS'
import type { CTSPeriodo } from '@/modules/rrhh/types/cts.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}

function formatDate(isoDate: string): string {
  if (!isoDate) return ''
  const d = new Date(isoDate)
  if (isNaN(d.getTime())) return isoDate
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}

// ─── Badges ───────────────────────────────────────────────────────────────────

function OrigenBadge({ origen }: { origen: CTSPeriodo['origen_datos'] }) {
  if (origen === 'CALCULADO') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
        Calculado
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
      Importado
    </span>
  )
}

function EstadoBadge({ estado }: { estado: CTSPeriodo['estado'] }) {
  if (estado === 'DEPOSITADO') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
        Depositado
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
      Pendiente
    </span>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  onVerDetalle: (periodo: CTSPeriodo) => void
  onGenerarBoletas?: (periodo: CTSPeriodo) => void
}

export function CTSPeriodosGrid({ onVerDetalle, onGenerarBoletas }: Props) {
  const { data: periodos = [], isLoading, isError } = useCTSPeriodos()
  const eliminar = useEliminarCTSPeriodo()
  const exportar = useExportarCTSExcel()
  const [confirmDelete, setConfirmDelete] = useState<CTSPeriodo | null>(null)
  const [errorBanner, setErrorBanner] = useState('')

  const handleEliminar = async (periodo: CTSPeriodo) => {
    setErrorBanner('')
    try {
      await eliminar.mutateAsync(periodo.id)
      setConfirmDelete(null)
    } catch {
      setErrorBanner('Error al eliminar el período CTS.')
      setConfirmDelete(null)
    }
  }

  const handleExportar = async (periodoId: number) => {
    setErrorBanner('')
    try {
      await exportar.mutateAsync(periodoId)
    } catch {
      setErrorBanner('Error al exportar el Excel.')
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 flex items-center justify-center gap-2 text-text-secondary">
        <Loader2 className="h-5 w-5 animate-spin" />
        Cargando períodos CTS...
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex items-start gap-3 rounded-xl border p-4 bg-red-50 border-red-200">
        <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-red-700">Error al cargar los períodos CTS.</p>
      </div>
    )
  }

  if (periodos.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-16 flex flex-col items-center justify-center text-text-secondary gap-3">
        <FileSpreadsheet className="h-12 w-12 text-gray-200" />
        <p className="text-base font-medium">Sin períodos CTS registrados</p>
        <p className="text-sm">Calcule o importe un período para comenzar.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {errorBanner && (
        <div className="flex items-start gap-3 rounded-xl border p-3 bg-red-50 border-red-200">
          <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{errorBanner}</p>
          <button
            onClick={() => setErrorBanner('')}
            className="ml-auto opacity-60 hover:opacity-100 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-semibold text-text-secondary">Período</th>
                <th className="text-left px-4 py-3 font-semibold text-text-secondary">Rango</th>
                <th className="text-left px-4 py-3 font-semibold text-text-secondary">Origen</th>
                <th className="text-left px-4 py-3 font-semibold text-text-secondary">Estado</th>
                <th className="text-right px-4 py-3 font-semibold text-text-secondary">N° Empleados</th>
                <th className="text-right px-4 py-3 font-semibold text-text-secondary">Total CTS</th>
                <th className="text-center px-4 py-3 font-semibold text-text-secondary">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {periodos.map((periodo) => {
                const totalCTS = periodo.total_cts ?? periodo.detalle?.reduce((sum, e) => sum + e.monto_cts, 0) ?? 0
                const empleados = periodo.total_empleados ?? periodo._count?.detalle ?? periodo.detalle?.length ?? 0

                return (
                  <tr key={periodo.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-text-main">
                      {periodo.semestre} {periodo.anio}
                    </td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap">
                      {formatDate(periodo.fecha_inicio)} → {formatDate(periodo.fecha_fin)}
                    </td>
                    <td className="px-4 py-3">
                      <OrigenBadge origen={periodo.origen_datos} />
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={periodo.estado} />
                    </td>
                    <td className="px-4 py-3 text-right text-text-main font-medium">
                      {empleados}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-text-main">
                      {totalCTS > 0 ? formatCurrency(totalCTS) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => onVerDetalle(periodo)}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                          title="Ver detalle"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleExportar(periodo.id)}
                          disabled={exportar.isPending}
                          className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 transition-colors disabled:opacity-40"
                          title="Exportar Excel"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        {onGenerarBoletas && (
                          <button
                            onClick={() => onGenerarBoletas(periodo)}
                            className="p-1.5 rounded-lg hover:bg-purple-50 text-purple-600 transition-colors"
                            title="Generar boletas"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                        )}
                        {periodo.estado === 'PENDIENTE' && (
                          <button
                            onClick={() => setConfirmDelete(periodo)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                            title="Eliminar período"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm delete dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 rounded-lg">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-text-main">Eliminar período CTS</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer.</p>
              </div>
            </div>
            <p className="text-sm text-text-main">
              ¿Eliminar el período <strong>{confirmDelete.semestre} {confirmDelete.anio}</strong>?
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleEliminar(confirmDelete)}
                disabled={eliminar.isPending}
              >
                {eliminar.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : null}
                Eliminar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
