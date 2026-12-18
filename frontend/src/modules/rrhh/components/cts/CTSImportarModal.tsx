'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Upload, FileSpreadsheet, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useImportarCTS } from '@/modules/rrhh/hooks/useCTS'
import type { CTSCalcularRequest } from '@/modules/rrhh/types/cts.types'

interface Props {
  onClose: () => void
  onSuccess?: () => void
}

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1]

export function CTSImportarModal({ onClose, onSuccess }: Props) {
  const [mounted, setMounted] = useState(false)
  const [semestre, setSemestre] = useState<CTSCalcularRequest['semestre']>('MAYO')
  const [anio, setAnio] = useState(CURRENT_YEAR)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const { mutate: importar, isPending } = useImportarCTS()

  useEffect(() => { setMounted(true) }, [])

  const handleImportar = () => {
    setError('')
    if (!file) {
      setError('Seleccione un archivo Excel (.xlsx).')
      return
    }
    const formData = new FormData()
    formData.append('semestre', semestre)
    formData.append('anio', String(anio))
    formData.append('file', file)

    importar(formData, {
      onSuccess: (data) => {
        setSuccessMsg(`Importación exitosa: ${data.totalEmpleados} empleados cargados.`)
        onSuccess?.()
      },
      onError: (err) => setError(err instanceof Error ? err.message : 'Error al importar CTS.'),
    })
  }

  if (!mounted) return null

  const modal = (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Upload className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-main">Cargar plantilla CTS</h2>
              <p className="text-sm text-text-secondary">Importar datos desde Excel</p>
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

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-main">Archivo Excel</label>
                <div
                  className="border-2 border-dashed border-gray-200 rounded-xl p-5 text-center cursor-pointer hover:border-primary hover:bg-green-50/30 transition-colors"
                  onClick={() => fileRef.current?.click()}
                >
                  {file ? (
                    <div className="flex items-center justify-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-primary" />
                      <p className="text-sm font-medium text-text-main">{file.name}</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="h-6 w-6 mx-auto text-gray-400" />
                      <p className="text-sm text-text-secondary">Haga clic para seleccionar (.xlsx)</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null)
                    setError('')
                  }}
                />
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
            <Button onClick={handleImportar} disabled={isPending || !file}>
              {isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Importando...</>
              ) : (
                <><Upload className="h-4 w-4 mr-2" />Importar</>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
