'use client'

import { useState, useCallback } from 'react'
import {
  Upload,
  FileSpreadsheet,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Activity,
  Users,
  Clock,
  HeartPulse,
  Trash2,
} from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community'
import type { ColDef, ValueFormatterParams } from 'ag-grid-community'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'

ModuleRegistry.registerModules([AllCommunityModule])
import { useCargaActual, useHistorialCargas, useSubirDescansosMedicos, useEliminarCarga } from '../../hooks/useDescansosMedicos'

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const now = new Date()

function dateFormatter(params: ValueFormatterParams): string {
  if (!params.value) return '—'
  const d = new Date(params.value as string)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function EstadoDescansoCellRenderer(params: { value: string | null }) {
  if (!params.value) return <span className="text-gray-400 text-xs">—</span>
  const isSubsidio = params.value.toUpperCase() === 'SUBSIDIO'
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
        isSubsidio ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
      }`}
    >
      {params.value}
    </span>
  )
}

function EstadoEntregaCellRenderer(params: { value: string | null }) {
  if (!params.value) return <span className="text-gray-400 text-xs">—</span>
  const isEntregado = params.value.toUpperCase() === 'ENTREGADO'
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
        isEntregado ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
      }`}
    >
      {params.value}
    </span>
  )
}

const defaultColDef: ColDef = {
  sortable: true,
  resizable: true,
  filter: true,
  floatingFilter: true,
  minWidth: 80,
  cellStyle: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
}

const columnDefs: ColDef[] = [
  { field: 'dni', headerName: 'DNI', pinned: 'left', width: 110, filter: 'agTextColumnFilter' },
  { field: 'apellido_paterno', headerName: 'Ap. Paterno', width: 145 },
  { field: 'apellido_materno', headerName: 'Ap. Materno', width: 145 },
  { field: 'nombres', headerName: 'Nombres', width: 160 },
  { field: 'cargo', headerName: 'Cargo', width: 200, tooltipField: 'cargo' },
  { field: 'area', headerName: 'Área', width: 130, tooltipField: 'area' },
  { field: 'centro_costo', headerName: 'C. Costo', width: 120 },
  { field: 'descripcion_accidente', headerName: 'Desc. Accidente', width: 180, tooltipField: 'descripcion_accidente' },
  { field: 'tipo_accidente', headerName: 'Tipo Accidente', width: 145, tooltipField: 'tipo_accidente' },
  { field: 'fecha_inicio_descanso', headerName: 'Inicio', width: 110, valueFormatter: dateFormatter },
  { field: 'fecha_fin_descanso', headerName: 'Fin', width: 110, valueFormatter: dateFormatter },
  { field: 'mes_descanso', headerName: 'Mes', width: 90 },
  { field: 'anio_descanso', headerName: 'Año', width: 80, type: 'numericColumn' },
  { field: 'dias_descanso', headerName: 'Días', width: 75, type: 'numericColumn' },
  { field: 'dias_acumulados', headerName: 'Acumulados', width: 105, type: 'numericColumn' },
  { field: 'estado_descanso', headerName: 'Estado', width: 105, cellRenderer: EstadoDescansoCellRenderer },
  { field: 'marca_inicio', headerName: 'Marca Inicio', width: 115 },
  { field: 'estado_entrega', headerName: 'Entrega', width: 105, cellRenderer: EstadoEntregaCellRenderer },
  { field: 'fecha_entrega', headerName: 'F. Entrega', width: 110, valueFormatter: dateFormatter },
  { field: 'centro_salud', headerName: 'Centro Salud', width: 190 },
  { field: 'comentario', headerName: 'Comentario', width: 200 },
]

interface UploadError {
  response?: { data?: { message?: string } }
  message?: string
}

interface DetalleRow {
  id: number
  dni: string
  apellido_paterno: string
  apellido_materno: string
  nombres: string
  cargo: string | null
  area: string | null
  centro_costo: string | null
  descripcion_accidente: string | null
  tipo_accidente: string | null
  fecha_inicio_descanso: string | null
  fecha_fin_descanso: string | null
  mes_descanso: string | null
  anio_descanso: number | null
  dias_descanso: number
  dias_acumulados: number
  estado_descanso: string | null
  marca_inicio: string | null
  estado_entrega: string | null
  fecha_entrega: string | null
  centro_salud: string | null
  comentario: string | null
}

interface CargaData {
  id: number
  mes: number
  anio: number
  nombre_archivo: string
  total_registros: number
  estado: string
  created_at: string
  detalle: DetalleRow[]
}

export function DescansosMedicosPage() {
  const [mes, setMes] = useState(now.getMonth() + 1)
  const [anio, setAnio] = useState(now.getFullYear())
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<{ id: number; nombre: string } | null>(null)

  const { data: cargaRaw, isLoading } = useCargaActual(mes, anio)
  const carga = cargaRaw as CargaData | null | undefined
  const { data: historialRaw } = useHistorialCargas(mes, anio)
  const historial = historialRaw as Array<{ id: number; nombre_archivo: string; total_registros: number; created_at: string }> | undefined
  const subir = useSubirDescansosMedicos()
  const eliminar = useEliminarCarga()

  const handleUpload = useCallback(
    async (file: File) => {
      setUploadError(null)
      setUploadSuccess(null)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('mes', String(mes))
      formData.append('anio', String(anio))
      try {
        const res = await subir.mutateAsync(formData)
        setUploadSuccess((res as { data: { message: string } }).data.message)
      } catch (err: unknown) {
        const e = err as UploadError
        const msg = e?.response?.data?.message ?? e?.message ?? 'Error al procesar el archivo'
        setUploadError(msg)
      }
    },
    [mes, anio, subir]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleUpload(file)
    },
    [handleUpload]
  )

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleUpload(file)
    e.target.value = ''
  }

  const detalle = carga?.detalle ?? []
  const subsidioCount = detalle.filter(d => d.estado_descanso?.toUpperCase() === 'SUBSIDIO').length
  const pdCount = detalle.filter(d => d.estado_descanso?.toUpperCase() === '20PD').length
  const entregadoCount = detalle.filter(d => d.estado_entrega?.toUpperCase() === 'ENTREGADO').length
  const totalDias = detalle.reduce((s, d) => s + (d.dias_descanso ?? 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-rose-50 rounded-xl">
              <HeartPulse className="h-6 w-6 text-rose-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-text-main">Descansos Médicos</h1>
              <p className="text-sm text-text-secondary mt-0.5">
                Registro y seguimiento de descansos médicos del personal
              </p>
            </div>
          </div>

          {/* Period selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <Calendar size={16} className="text-text-secondary flex-shrink-0" />
            <select
              value={mes}
              onChange={e => {
                setMes(Number(e.target.value))
                setUploadError(null)
                setUploadSuccess(null)
              }}
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 text-text-main focus:outline-none focus:ring-2 focus:ring-rose-200 bg-white"
            >
              {MESES.map((m, i) => (
                <option key={i + 1} value={i + 1}>{m}</option>
              ))}
            </select>
            <input
              type="number"
              value={anio}
              onChange={e => {
                setAnio(Number(e.target.value))
                setUploadError(null)
                setUploadSuccess(null)
              }}
              min={2000}
              max={2100}
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 w-20 text-text-main focus:outline-none focus:ring-2 focus:ring-rose-200"
            />
          </div>
        </div>
      </div>

      {/* Upload card */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
          <div className="p-2.5 bg-rose-50 rounded-xl">
            <Upload className="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-main">Cargar Archivo</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Sube el Excel o CSV de descansos médicos para{' '}
              <span className="font-medium">{MESES[mes - 1]} {anio}</span>
            </p>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div
            onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-default ${
              isDragging
                ? 'border-rose-400 bg-rose-50'
                : 'border-gray-200 hover:border-rose-300 hover:bg-rose-50/30'
            }`}
          >
            <FileSpreadsheet
              className={`mx-auto h-10 w-10 mb-3 ${isDragging ? 'text-rose-500' : 'text-gray-300'}`}
            />
            <p className="text-sm font-medium text-text-main mb-1">
              Arrastra tu archivo aquí o{' '}
              <label className="text-rose-600 cursor-pointer hover:underline">
                selecciona uno
                <input
                  type="file"
                  className="hidden"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileInput}
                  disabled={subir.isPending}
                />
              </label>
            </p>
            <p className="text-xs text-text-secondary">Excel (.xlsx, .xls) o CSV — columnas A a W</p>
            {subir.isPending && (
              <p className="mt-3 text-sm text-rose-600 animate-pulse">Procesando archivo...</p>
            )}
          </div>

          {uploadError && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
          {uploadSuccess && (
            <div className="flex items-start gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
              <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
          )}

          {/* Upload history */}
          {historial && historial.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
                Cargas del período ({historial.length})
              </p>
              <div className="space-y-2">
                {historial.map((h, i) => (
                  <div
                    key={h.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                      i === 0
                        ? 'bg-rose-50 border border-rose-200'
                        : 'bg-gray-50 border border-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileSpreadsheet
                        size={14}
                        className={i === 0 ? 'text-rose-500 flex-shrink-0' : 'text-gray-400 flex-shrink-0'}
                      />
                      <span
                        className={`font-medium truncate ${
                          i === 0 ? 'text-rose-700' : 'text-text-secondary'
                        }`}
                      >
                        {h.nombre_archivo}
                      </span>
                      {i === 0 && (
                        <span className="text-xs bg-rose-600 text-white px-1.5 py-0.5 rounded-full flex-shrink-0">
                          Activo
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-text-secondary flex-shrink-0 ml-3">
                      <span>{h.total_registros} reg.</span>
                      <span className="hidden sm:inline">
                        {new Date(h.created_at).toLocaleString('es-PE', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <button
                        onClick={() => setDeleteTarget({ id: h.id, nombre: h.nombre_archivo })}
                        className="p-1 rounded hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
                        title="Eliminar carga"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Data section */}
      {isLoading ? (
        <div className="bg-white rounded-xl p-12 text-center text-text-secondary shadow-sm">
          Cargando datos...
        </div>
      ) : detalle.length > 0 ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Registros', value: carga!.total_registros, icon: Users, color: 'text-rose-600', bg: 'bg-rose-50' },
              { label: 'En Subsidio', value: subsidioCount, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'En 20PD', value: pdCount, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
              { label: 'Entregados', value: entregadoCount, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl p-4 shadow-sm flex items-center gap-3">
                <div className={`p-2.5 rounded-xl flex-shrink-0 ${s.bg}`}>
                  <s.icon size={18} className={s.color} />
                </div>
                <div>
                  <div className="text-xl font-bold text-text-main">{s.value}</div>
                  <div className="text-xs text-text-secondary">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Additional stats row */}
          <div className="bg-white rounded-xl px-6 py-4 shadow-sm flex flex-wrap gap-6">
            <div>
              <span className="text-xs text-text-secondary">Archivo activo</span>
              <p className="text-sm font-medium text-text-main">{carga!.nombre_archivo}</p>
            </div>
            <div>
              <span className="text-xs text-text-secondary">Total días descanso</span>
              <p className="text-sm font-bold text-rose-600">{totalDias} días</p>
            </div>
            <div>
              <span className="text-xs text-text-secondary">Período</span>
              <p className="text-sm font-medium text-text-main">{MESES[mes - 1]} {anio}</p>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-bold text-text-main">
                Registros — {MESES[mes - 1]} {anio}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                {carga!.total_registros} registros · última carga:{' '}
                {new Date(carga!.created_at).toLocaleString('es-PE')}
              </p>
            </div>
            <div className="ag-theme-alpine" style={{ height: 600, width: '100%' }}>
              <AgGridReact
                theme="legacy"
                rowData={detalle}
                columnDefs={columnDefs}
                defaultColDef={defaultColDef}
                rowHeight={36}
                headerHeight={40}
                enableCellTextSelection
                tooltipShowDelay={300}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-xl p-12 text-center shadow-sm">
          <FileSpreadsheet size={48} className="mx-auto text-gray-200 mb-4" />
          <p className="text-text-secondary text-sm">
            No hay registros para{' '}
            <span className="font-medium">{MESES[mes - 1]} {anio}</span>.
          </p>
          <p className="text-text-secondary text-xs mt-1">
            Sube un archivo Excel o CSV para comenzar.
          </p>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-red-100 rounded-xl">
                <Trash2 className="h-5 w-5 text-red-600" />
              </div>
              <h3 className="text-base font-bold text-text-main">Eliminar carga</h3>
            </div>
            <p className="text-sm text-text-secondary mb-1">
              ¿Seguro que deseas eliminar esta carga? Esta acción no se puede deshacer.
            </p>
            <p className="text-sm font-medium text-text-main mb-6 truncate">
              {deleteTarget.nombre}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={eliminar.isPending}
                className="px-4 py-2 text-sm rounded-lg border border-gray-200 text-text-secondary hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  await eliminar.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }}
                disabled={eliminar.isPending}
                className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {eliminar.isPending ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
