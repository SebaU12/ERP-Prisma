'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Calculator, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCalcularCTS } from '@/modules/rrhh/hooks/useCTS'
import type { CTSCalcularRequest } from '@/modules/rrhh/types/cts.types'

interface Props {
  onClose: () => void
  onSuccess?: () => void
}

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1]

export function CTSCalcularModal({ onClose, onSuccess }: Props) {
  const [mounted, setMounted] = useState(false)
  const [semestre, setSemestre] = useState<CTSCalcularRequest['semestre']>('MAYO')
  const [anio, setAnio] = useState(CURRENT_YEAR)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const { mutate: calcular, isPending } = useCalcularCTS()

  useEffect(() => { setMounted(true) }, [])

  const handleCalcular = () => {
    setError('')
    calcular(
      { semestre, anio },
      {
        onSuccess: (data) => {
          setSuccessMsg(
            `CTS calculada: ${data.totalEmpleados} empleados — Total S/ ${data.totalCTS.toFixed(2)}`
          )
          onSuccess?.()
        },
        onError: (err) => setError(err instanceof Error ? err.message : 'Error al calcular CTS.'),
      }
    )
  }

  if (!mounted) return null

  const modal = (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Calculator className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-main">Calcular CTS</h2>
              <p className="text-sm text-text-secondary">Genera el cálculo de CTS desde la planilla</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-text-secondary"
            disabled={isPending}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-start gap-3 rounded-xl border p-3 bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-3 rounded-xl border p-3 bg-green-50 border-green-200">
              <p className="text-sm text-green-700 font-medium">{successMsg}</p>
            </div>
          )}

          {!successMsg && (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-main">Semestre</label>
                <div className="flex gap-2">
                  {(['MAYO', 'NOVIEMBRE'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSemestre(s)}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                        semestre === s
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-text-secondary border-gray-200 hover:bg-secondary'
                      }`}
                    >
                      {s === 'MAYO' ? 'Mayo (Nov — Abr)' : 'Noviembre (May — Oct)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-main">Año</label>
                <div className="flex gap-2">
                  {YEARS.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setAnio(y)}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                        anio === y
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-text-secondary border-gray-200 hover:bg-secondary'
                      }`}
                    >
                      {y}{y === CURRENT_YEAR ? ' (actual)' : ''}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-700">
                  Se calculará CTS para el semestre de <strong>{semestre}</strong> del año <strong>{anio}</strong>{' '}
                  usando los datos de planilla disponibles.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex gap-3 justify-end">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            {successMsg ? 'Cerrar' : 'Cancelar'}
          </Button>
          {!successMsg && (
            <Button onClick={handleCalcular} disabled={isPending}>
              {isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Calculando...</>
              ) : (
                <><Calculator className="h-4 w-4 mr-2" />Calcular CTS</>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
