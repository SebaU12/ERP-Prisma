'use client'

import { useMemo, useRef, useState } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community'
import type { ColDef, ValueFormatterParams } from 'ag-grid-community'
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Gift,
  Loader2,
  RefreshCw,
  Upload,
  Users,
  Undo2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useReintegros, useSubirReintegros } from '@/modules/rrhh/hooks/useReintegros'
import type { ReintegroDetalleRow } from '@/lib/api/rrhh'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'

ModuleRegistry.registerModules([AllCommunityModule])

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const numberFormatter = (params: ValueFormatterParams) => {
  const value = Number(params.value)
  return Number.isFinite(value) ? String(value) : '-'
}

const columns: ColDef<ReintegroDetalleRow>[] = [
  { headerName: 'N°', field: 'item', width: 80, pinned: 'left', valueFormatter: numberFormatter },
  { headerName: 'DNI', field: 'dni', width: 110, pinned: 'left', filter: true, floatingFilter: true },
  {
    headerName: 'Empleado',
    field: 'nombres',
    width: 260,
    valueGetter: (params) => {
      const row = params.data
      if (!row) return ''
      return [row.apellido_paterno, row.apellido_materno, row.nombres].filter(Boolean).join(' ')
    },
    filter: true,
    floatingFilter: true,
  },
  { headerName: 'Puesto', field: 'puesto', width: 220, filter: true, floatingFilter: true },
  { headerName: 'Comentario', field: 'comentario', width: 340 },
  { headerName: 'Tipo', field: 'tipo_movimiento', width: 140, filter: true, floatingFilter: true },
  { headerName: 'Reintegro', field: 'reintegro_texto', width: 300 },
  {
    headerName: 'Vueltas',
    field: 'vueltas_descontar',
    width: 110,
    type: 'numericColumn',
    valueFormatter: numberFormatter,
  },
]

function PeriodSelector({
  mes,
  anio,
  onPrev,
  onNext,
}: {
  mes: number
  anio: number
  onPrev: () => void
  onNext: () => void
}) {
  const now = new Date()
  const isCurrentMonth = mes === now.getMonth() + 1 && anio === now.getFullYear()

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div className="min-w-[160px] text-center">
        <span className="text-sm font-semibold text-text-main">{MESES[mes - 1]} {anio}</span>
        {isCurrentMonth && <span className="ml-2 text-xs text-primary font-medium">(actual)</span>}
      </div>
      <button
        type="button"
        onClick={onNext}
        disabled={isCurrentMonth}
        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

function UploadPanel({ mes, anio }: { mes: number; anio: number }) {
  const [file, setFile] = useState<File | null>(null)
  const [observaciones, setObservaciones] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const subir = useSubirReintegros()

  const handleSubmit = () => {
    setError('')
    setSuccess('')

    if (!file) {
      setError('Seleccione un archivo Excel para continuar.')
      return
    }

    subir.mutate(
      { file, mes, anio, observaciones: observaciones.trim() || undefined },
      {
        onSuccess: (data) => {
          setSuccess(
            `${data.total_registros} registros cargados. Se aplicarán ${data.total_vueltas} vuelta(s) en ${MESES[mes - 1]} ${anio}.`
          )
          setFile(null)
          setObservaciones('')
          if (inputRef.current) inputRef.current.value = ''
        },
        onError: (err) => setError(err.message),
      }
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-50">
          <Upload className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <h2 className="font-semibold text-text-main">Cargar reintegros del período</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            El archivo se aplica a pagos de {MESES[mes - 1]} {anio}.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-1">
          <label className="text-sm font-medium text-text-secondary">Archivo Excel (.xlsx)</label>
          <div
            className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-primary hover:bg-green-50/30 transition-colors"
            onClick={() => inputRef.current?.click()}
          >
            {file ? (
              <div className="flex items-center justify-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium text-text-main">{file.name}</p>
              </div>
            ) : (
              <div className="space-y-1">
                <FileSpreadsheet className="h-6 w-6 mx-auto text-gray-400" />
                <p className="text-sm text-text-secondary">Haga clic para seleccionar el archivo</p>
              </div>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-text-secondary">Observaciones</label>
          <Input
            value={observaciones}
            onChange={(event) => setObservaciones(event.target.value)}
            placeholder="Opcional"
          />
          <p className="text-xs text-text-secondary">
            Se sobrescribe el período si ya tenía un archivo cargado.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          <Undo2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      <Button onClick={handleSubmit} disabled={subir.isPending}>
        {subir.isPending ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Procesando...</>
        ) : (
          <><Upload className="mr-2 h-4 w-4" />Subir reintegros</>
        )}
      </Button>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, tone }: {
  icon: typeof Users
  label: string
  value: string
  tone: 'emerald' | 'amber'
}) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  }

  return (
    <div className="bg-white rounded-xl shadow-sm px-5 py-3 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${tones[tone]}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="font-bold text-text-main">{value}</p>
      </div>
    </div>
  )
}

export function ReintegrosView() {
  const now = new Date()
  const [mes, setMes] = useState(now.getMonth() + 1)
  const [anio, setAnio] = useState(now.getFullYear())

  const { data, isLoading, isFetching, error, refetch } = useReintegros(mes, anio)

  const defaultColDef = useMemo(() => ({ sortable: true, resizable: true }), [])

  const handlePrev = () => {
    if (mes === 1) {
      setMes(12)
      setAnio((value) => value - 1)
      return
    }
    setMes((value) => value - 1)
  }

  const handleNext = () => {
    if (mes === 12) {
      setMes(1)
      setAnio((value) => value + 1)
      return
    }
    setMes((value) => value + 1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <PeriodSelector mes={mes} anio={anio} onPrev={handlePrev} onNext={handleNext} />
          {!isLoading && (
            <p className="text-xs text-text-secondary pl-1">
              {data
                ? `${data.total_registros} registro(s) cargados para ${MESES[mes - 1]} ${anio}`
                : `Sin reintegros registrados para ${MESES[mes - 1]} ${anio}`}
            </p>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {data && (
        <div className="flex flex-wrap gap-3">
          <StatCard icon={Users} label="Registros" value={String(data.total_registros)} tone="emerald" />
          <StatCard icon={Undo2} label="Vueltas descuento" value={String(data.total_vueltas_descuento)} tone="amber" />
          <StatCard icon={Gift} label="Vueltas bonificación" value={String(data.total_vueltas_bonificacion)} tone="emerald" />
        </div>
      )}

      <UploadPanel mes={mes} anio={anio} />

      {isLoading || isFetching ? (
        <div className="bg-white rounded-xl shadow-sm p-8 flex items-center justify-center gap-2 text-text-secondary">
          <Loader2 className="h-5 w-5 animate-spin" />
          Cargando reintegros...
        </div>
      ) : error ? (
        <div className="bg-white rounded-xl shadow-sm p-10 flex flex-col items-center justify-center gap-3 text-alert">
          <AlertCircle className="h-8 w-8 opacity-70" />
          <p className="text-sm text-center">No se pudo cargar la información del período seleccionado.</p>
        </div>
      ) : data ? (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div>
              <h2 className="text-sm font-bold text-text-main">Detalle de reintegros</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Estos ajustes se aplican en planilla del período seleccionado.
              </p>
            </div>
            <span className="text-xs text-text-secondary">
              {data.total_vueltas} vuelta(s) acumuladas
            </span>
          </div>

          <div className="ag-theme-alpine" style={{ height: 520 }}>
            <AgGridReact<ReintegroDetalleRow>
              rowData={data.detalle}
              columnDefs={columns}
              defaultColDef={defaultColDef}
              theme="legacy"
              pagination
              paginationPageSize={50}
              paginationPageSizeSelector={[25, 50, 100]}
              suppressCellFocus
              animateRows
            />
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-16 flex flex-col items-center justify-center text-text-secondary gap-3">
          <CalendarClock className="h-12 w-12 text-gray-200" />
          <p className="text-base font-medium">Sin reintegros para {MESES[mes - 1]} {anio}</p>
          <p className="text-sm text-center max-w-lg">
            Cargue el Excel del período para aplicar vueltas por descuento o bonificación en el módulo de pagos.
          </p>
        </div>
      )}
    </div>
  )
}
