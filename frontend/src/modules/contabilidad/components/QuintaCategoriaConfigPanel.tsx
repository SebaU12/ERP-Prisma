'use client'

import { useState, useEffect } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  useQuintaCategoriaConfig,
  useActualizarQuintaCategoriaConfig,
} from '@/modules/contabilidad/hooks/useQuintaCategoriaConfig'
import type { TramoImpuesto } from '@/modules/contabilidad/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Decimal → percentage string  (0.08 → "8") */
const toDisplay = (v: number) => (v * 100).toFixed(4).replace(/\.?0+$/, '')

/** Percentage string → decimal  ("8" → 0.08) */
const fromDisplay = (s: string): number => {
  const n = parseFloat(s)
  return isNaN(n) ? 0 : parseFloat((n / 100).toFixed(6))
}

/** SUNAT bracket labels */
function tramoLabel(desde: number, hasta: number | null): string {
  return hasta === null ? `Más de ${desde} UIT` : `${desde} – ${hasta} UIT`
}

// Base SUNAT brackets (desde_uit / hasta_uit never change, only tasa can vary)
const BASE_BRACKETS: Pick<TramoImpuesto, 'desde_uit' | 'hasta_uit'>[] = [
  { desde_uit: 0,  hasta_uit: 5 },
  { desde_uit: 5,  hasta_uit: 20 },
  { desde_uit: 20, hasta_uit: 35 },
  { desde_uit: 35, hasta_uit: 45 },
  { desde_uit: 45, hasta_uit: null },
]

const DEFAULT_TASAS = ['8', '14', '17', '20', '30']

// ─── Year selector ────────────────────────────────────────────────────────────

interface YearSelectorProps {
  anio: number
  onPrev: () => void
  onNext: () => void
}

function YearSelector({ anio, onPrev, onNext }: YearSelectorProps) {
  const isCurrentYear = anio === new Date().getFullYear()
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div className="min-w-[80px] text-center">
        <span className="text-sm font-semibold text-text-main">{anio}</span>
        {isCurrentYear && (
          <span className="ml-1.5 text-xs text-primary font-medium">(actual)</span>
        )}
      </div>
      <button
        type="button"
        onClick={onNext}
        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function QuintaCategoriaConfigPanel() {
  const [anio, setAnio] = useState(new Date().getFullYear())
  const [uitValue, setUitValue] = useState('5500')
  const [tasas, setTasas] = useState<string[]>(DEFAULT_TASAS)
  const [saveResult, setSaveResult] = useState<{ ok: boolean; msg: string } | null>(null)

  const { data, isLoading, error, refetch, isFetching } = useQuintaCategoriaConfig(anio)
  const actualizar = useActualizarQuintaCategoriaConfig()

  useEffect(() => {
    if (!data?.data) return
    setUitValue(String(data.data.valor_uit))
    setTasas(data.data.tramos_quinta.map((t) => toDisplay(t.tasa)))
    setSaveResult(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const handlePrev = () => { setSaveResult(null); setAnio((y) => y - 1) }
  const handleNext = () => { setSaveResult(null); setAnio((y) => y + 1) }

  const handleSave = () => {
    const tramos_quinta: TramoImpuesto[] = BASE_BRACKETS.map((bracket, i) => ({
      ...bracket,
      tasa: fromDisplay(tasas[i] ?? DEFAULT_TASAS[i] ?? '0'),
    }))

    actualizar.mutate(
      { anio, valor_uit: Number(uitValue) || 5500, tramos_quinta },
      {
        onSuccess: (res) => setSaveResult({ ok: true, msg: res.message }),
        onError: (err) => setSaveResult({ ok: false, msg: err.message }),
      }
    )
  }

  const isBusy = isLoading || isFetching || actualizar.isPending

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-xs text-text-secondary">
          Valores vigentes para el año fiscal seleccionado. El campo UIT en soles; las tasas de tramo en porcentaje (ej. 8 = 8%).
        </p>
        <div className="flex items-center gap-2">
          <YearSelector anio={anio} onPrev={handlePrev} onNext={handleNext} />
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Result banner */}
      {saveResult && (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            saveResult.ok ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
          }`}
        >
          {saveResult.ok
            ? <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            : <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          }
          <p className={`text-sm ${saveResult.ok ? 'text-green-800' : 'text-red-700'}`}>
            {saveResult.msg}
          </p>
          <button
            type="button"
            onClick={() => setSaveResult(null)}
            className="ml-auto opacity-60 hover:opacity-100 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-text-secondary gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Cargando parámetros...</span>
        </div>
      ) : error ? (
        <div className="text-center py-8 text-alert text-sm">
          Error al cargar los parámetros. Revisa la conexión con el backend.
        </div>
      ) : (
        <>
          {/* UIT */}
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 max-w-xs">
            <label className="block text-xs font-semibold text-text-main mb-1">
              Valor UIT (S/.)
            </label>
            <Input
              type="number"
              min="1"
              step="50"
              value={uitValue}
              onChange={(e) => { setUitValue(e.target.value); setSaveResult(null) }}
              disabled={isBusy}
              className="bg-white text-sm h-9"
            />
            <p className="text-xs text-text-secondary mt-1.5 leading-snug">
              Unidad Impositiva Tributaria para {anio}
            </p>
          </div>

          {/* Tramos */}
          <div>
            <p className="text-xs font-semibold text-text-main mb-3">
              Tramos impositivos SUNAT (%)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {BASE_BRACKETS.map((bracket, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                >
                  <label className="block text-xs font-semibold text-text-main mb-1">
                    {tramoLabel(bracket.desde_uit, bracket.hasta_uit)}
                  </label>
                  <div className="relative">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={tasas[i] ?? ''}
                      onChange={(e) => {
                        setSaveResult(null)
                        setTasas((prev) => {
                          const next = [...prev]
                          next[i] = e.target.value
                          return next
                        })
                      }}
                      disabled={isBusy}
                      className="bg-white text-sm h-9 pr-7"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-text-secondary pointer-events-none">
                      %
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save */}
          <div className="flex justify-end pt-1">
            <Button onClick={handleSave} disabled={isBusy} size="sm">
              {actualizar.isPending
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : <Save className="mr-2 h-4 w-4" />
              }
              Guardar para {anio}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
