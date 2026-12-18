'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, FileText, Download, Loader2, AlertCircle, Eye, Printer, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCTSEmpleados } from '@/modules/rrhh/hooks/useCTS'
import { previewBoletaCTS, printBoletasCTS, downloadAllBoletasCTS } from './boletaCTS'
import type { CTSEmpleado, CTSPeriodo } from '@/modules/rrhh/types/cts.types'

// ─── DNI search ───────────────────────────────────────────────────────────────

interface DniSearchProps {
  empleados: CTSEmpleado[]
  selectedDnis: Set<string>
  onSelect: (dni: string) => void
}

function DniSearch({ empleados, selectedDnis, onSelect }: DniSearchProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const suggestions = query.trim().length > 0
    ? empleados.filter((e) =>
        !selectedDnis.has(e.dni) &&
        (e.dni.includes(query.trim()) ||
          e.nombres.toLowerCase().includes(query.toLowerCase().trim()))
      ).slice(0, 8)
    : []

  useEffect(() => {
    const handler = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={containerRef} className="relative flex-1 max-w-xs">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder="Buscar DNI o nombre..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 bg-white"
        />
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-52 overflow-y-auto">
          {suggestions.map((e) => (
            <button
              key={e.dni}
              type="button"
              onMouseDown={() => { onSelect(e.dni); setQuery(''); setOpen(false) }}
              className="w-full px-3 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 text-sm transition-colors"
            >
              <span className="font-mono text-text-secondary flex-shrink-0 w-20">{e.dni}</span>
              <span className="text-text-main truncate">{e.nombres}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Row ──────────────────────────────────────────────────────────────────────

interface EmpleadoRowProps {
  emp: CTSEmpleado
  periodo: CTSPeriodo
  index: number
  selected: boolean
  onToggle: (dni: string) => void
}

function EmpleadoRow({ emp, periodo, index, selected, onToggle }: EmpleadoRowProps) {
  const [previewing, setPreviewing] = useState(false)

  const handlePreview = useCallback(() => {
    setPreviewing(true)
    previewBoletaCTS(emp, periodo).finally(() => setPreviewing(false))
  }, [emp, periodo])

  return (
    <tr className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${selected ? 'bg-purple-50 hover:bg-purple-100' : ''}`}>
      <td className="pl-4 pr-2 py-2.5 w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggle(emp.dni)}
          className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
        />
      </td>
      <td className="px-2 py-2.5 text-sm text-text-secondary text-right w-8">{index + 1}</td>
      <td className="px-3 py-2.5 text-sm font-mono text-text-main">{emp.dni}</td>
      <td className="px-3 py-2.5 text-sm text-text-main">{emp.nombres}</td>
      <td className="px-3 py-2.5 text-sm text-text-secondary truncate max-w-[160px]">{emp.cargo ?? '—'}</td>
      <td className="px-3 py-2.5 text-sm text-text-secondary">{emp.centro_costo ?? '—'}</td>
      <td className="px-4 py-2.5 text-right">
        <button
          type="button"
          onClick={handlePreview}
          disabled={previewing}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {previewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
          Ver PDF
        </button>
      </td>
    </tr>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface Props {
  periodo: CTSPeriodo
  onClose: () => void
}

export function CTSBoletasMasivasModal({ periodo, onClose }: Props) {
  const [mounted, setMounted] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [printingSelected, setPrintingSelected] = useState(false)
  const [selectedDnis, setSelectedDnis] = useState<Set<string>>(new Set())

  useEffect(() => { setMounted(true) }, [])

  const { data: empleados = [], isLoading, isError } = useCTSEmpleados(periodo.id)

  const toggleDni = useCallback((dni: string) => {
    setSelectedDnis((prev) => {
      const next = new Set(prev)
      if (next.has(dni)) next.delete(dni)
      else next.add(dni)
      return next
    })
  }, [])

  const toggleAll = useCallback(() => {
    setSelectedDnis((prev) =>
      prev.size === empleados.length
        ? new Set()
        : new Set(empleados.map((e) => e.dni))
    )
  }, [empleados])

  const handleDownloadAll = useCallback(() => {
    if (empleados.length === 0) return
    setDownloading(true)
    downloadAllBoletasCTS(empleados, periodo).finally(() => setDownloading(false))
  }, [empleados, periodo])

  const handlePrintAll = useCallback(() => {
    if (empleados.length === 0) return
    setPrinting(true)
    printBoletasCTS(empleados, periodo).finally(() => setPrinting(false))
  }, [empleados, periodo])

  const handlePrintSelected = useCallback(() => {
    const subset = empleados.filter((e) => selectedDnis.has(e.dni))
    if (subset.length === 0) return
    setPrintingSelected(true)
    printBoletasCTS(subset, periodo).finally(() => setPrintingSelected(false))
  }, [empleados, selectedDnis, periodo])

  const handleBackdrop = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose()
  }, [onClose])

  const allSelected = empleados.length > 0 && selectedDnis.size === empleados.length
  const someSelected = selectedDnis.size > 0 && !allSelected
  const hasData = empleados.length > 0

  if (!mounted) return null

  const modal = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={handleBackdrop}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[88vh] flex flex-col mx-4">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <FileText className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-main">Boletas CTS</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                {periodo.semestre} {periodo.anio}
                {hasData && (
                  <span className="ml-2 font-medium text-purple-600">
                    · {empleados.length} empleado{empleados.length !== 1 ? 's' : ''}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasData && !isLoading && (
              <>
                <Button size="sm" variant="outline" onClick={handleDownloadAll} disabled={downloading}>
                  {downloading
                    ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    : <Download className="mr-2 h-3.5 w-3.5" />}
                  Descargar Todas
                </Button>
                <Button size="sm" variant="outline" onClick={handlePrintAll} disabled={printing}>
                  {printing
                    ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    : <Printer className="mr-2 h-3.5 w-3.5" />}
                  Imprimir Todas
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-text-secondary hover:text-text-main hover:bg-gray-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Search bar */}
        {hasData && !isLoading && (
          <div className="px-6 py-3 border-b border-gray-100 flex-shrink-0">
            <DniSearch empleados={empleados} selectedDnis={selectedDnis} onSelect={toggleDni} />
          </div>
        )}

        {/* Selected chips + print-selected */}
        {selectedDnis.size > 0 && (
          <div className="px-6 py-2.5 border-b border-purple-100 bg-purple-50 flex-shrink-0 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-purple-600 flex-shrink-0">Seleccionados:</span>
            <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
              {Array.from(selectedDnis).map((dni) => {
                const emp = empleados.find((e) => e.dni === dni)
                const firstName = emp?.nombres.split(' ')[0] ?? ''
                return (
                  <span
                    key={dni}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-purple-200 rounded-full text-xs text-purple-700 max-w-[160px]"
                  >
                    <span className="font-mono flex-shrink-0">{dni}</span>
                    {firstName && <span className="text-purple-500 truncate">{firstName}</span>}
                    <button
                      type="button"
                      onClick={() => toggleDni(dni)}
                      className="text-purple-400 hover:text-purple-600 flex-shrink-0 ml-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )
              })}
            </div>
            <Button
              size="sm"
              onClick={handlePrintSelected}
              disabled={printingSelected}
              className="flex-shrink-0 h-7 text-xs bg-purple-600 hover:bg-purple-700 text-white"
            >
              {printingSelected
                ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                : <Printer className="mr-1.5 h-3 w-3" />}
              Imprimir ({selectedDnis.size})
            </Button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-text-secondary">
              <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
              <p className="text-sm">Cargando empleados...</p>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <AlertCircle className="h-10 w-10 text-red-400 opacity-60" />
              <p className="text-sm font-medium text-text-main">Error al cargar los empleados</p>
            </div>
          ) : !hasData ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-text-secondary">
              <FileText className="h-10 w-10 opacity-20" />
              <p className="text-sm">No hay empleados en este período CTS.</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-gray-50 border-b border-gray-200 z-10">
                <tr>
                  <th className="pl-4 pr-2 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => { if (el) el.indeterminate = someSelected }}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                    />
                  </th>
                  <th className="px-2 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider text-right w-8">#</th>
                  <th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">DNI</th>
                  <th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Apellidos y Nombres</th>
                  <th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Cargo</th>
                  <th className="px-3 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Centro Costo</th>
                  <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider text-right">PDF</th>
                </tr>
              </thead>
              <tbody>
                {empleados.map((emp, i) => (
                  <EmpleadoRow
                    key={emp.dni}
                    emp={emp}
                    periodo={periodo}
                    index={i}
                    selected={selectedDnis.has(emp.dni)}
                    onToggle={toggleDni}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
