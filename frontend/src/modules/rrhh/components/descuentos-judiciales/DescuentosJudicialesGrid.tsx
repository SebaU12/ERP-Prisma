'use client'

import { useRef, useState, useMemo, useCallback } from 'react'
import { AgGridReact } from 'ag-grid-react'
import type { ColDef, ICellRendererParams } from 'ag-grid-community'
import { RefreshCw, Plus, Loader2, Pencil, Trash2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useDescuentosJudiciales, useEliminarDescuentoJudicial } from '@/modules/rrhh/hooks/useDescuentosJudiciales'
import { DescuentoJudicialModal } from './DescuentoJudicialModal'
import type { DescuentoJudicialRow } from '@/lib/api/rrhh'

const MESES = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

interface Props {
  mes: number
  anio: number
}

export function DescuentosJudicialesGrid({ mes, anio }: Props) {
  const gridRef = useRef<AgGridReact>(null)
  const [showModal, setShowModal] = useState(false)
  const [editando, setEditando] = useState<DescuentoJudicialRow | null>(null)
  const [errorBanner, setErrorBanner] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<DescuentoJudicialRow | null>(null)

  const { data, isLoading, isError, refetch } = useDescuentosJudiciales(mes, anio)
  const eliminar = useEliminarDescuentoJudicial()

  const handleEliminar = useCallback(async (row: DescuentoJudicialRow) => {
    setErrorBanner('')
    try {
      await eliminar.mutateAsync(row.id)
      setConfirmDelete(null)
    } catch {
      setErrorBanner('Error al eliminar descuento judicial.')
    }
  }, [eliminar])

  const colDefs = useMemo<ColDef<DescuentoJudicialRow>[]>(() => [
    {
      field: 'dni',
      headerName: 'DNI',
      width: 100,
      pinned: 'left',
    },
    {
      field: 'nombres_apellidos',
      headerName: 'Empleado',
      width: 220,
      pinned: 'left',
    },
    { field: 'cargo', headerName: 'Cargo', width: 160 },
    { field: 'area', headerName: 'Área', width: 120 },
    { field: 'demandante', headerName: 'Demandante', width: 200 },
    { field: 'motivo', headerName: 'Motivo', width: 160 },
    {
      field: 'tipo',
      headerName: 'Tipo',
      width: 130,
      cellRenderer: ({ value }: ICellRendererParams) => (
        <Badge variant={value === 'FIJO' ? 'default' : 'secondary'}>
          {value === 'FIJO' ? 'Monto Fijo' : 'Porcentaje'}
        </Badge>
      ),
    },
    {
      field: 'monto',
      headerName: 'Monto (S/)',
      width: 120,
      type: 'numericColumn',
      valueFormatter: ({ value }) => value != null ? `S/ ${Number(value).toFixed(2)}` : '—',
    },
    {
      field: 'porcentaje',
      headerName: 'Porcentaje',
      width: 110,
      type: 'numericColumn',
      valueFormatter: ({ value }) => value != null ? `${Number(value).toFixed(2)}%` : '—',
    },
    {
      field: 'monto_calculado',
      headerName: 'Monto Calculado',
      width: 150,
      type: 'numericColumn',
      cellStyle: { fontWeight: 600, color: '#e67e22' },
      valueFormatter: ({ value }) => value != null ? `S/ ${Number(value).toFixed(2)}` : '—',
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 100,
      cellRenderer: ({ value }: ICellRendererParams) => (
        <Badge variant={value === 'ACTIVO' ? 'default' : 'outline'}>{value}</Badge>
      ),
    },
    { field: 'observaciones', headerName: 'Observaciones', width: 200 },
    {
      headerName: 'Acciones',
      width: 110,
      pinned: 'right',
      sortable: false,
      filter: false,
      cellRenderer: ({ data: row }: ICellRendererParams<DescuentoJudicialRow>) => {
        if (!row) return null
        return (
          <div className="flex items-center gap-1 h-full">
            <button
              className="p-1 rounded hover:bg-blue-50 text-blue-600"
              onClick={() => { setEditando(row); setShowModal(true) }}
              title="Editar"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              className="p-1 rounded hover:bg-red-50 text-red-500"
              onClick={() => setConfirmDelete(row)}
              title="Eliminar"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )
      },
    },
  ], [])

  const defaultColDef = useMemo<ColDef>(() => ({
    sortable: true,
    resizable: true,
    filter: true,
    floatingFilter: true,
  }), [])

  const rowData = data?.descuentos ?? []

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-text-main">
            {MESES[mes]} {anio}
          </p>
          <p className="text-xs text-text-secondary">
            {isLoading ? 'Cargando...' : `${rowData.length} descuento(s) registrado(s)`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Actualizar
          </Button>
          <Button
            size="sm"
            className="bg-orange-500 hover:bg-orange-600 text-white"
            onClick={() => { setEditando(null); setShowModal(true) }}
          >
            <Plus className="h-4 w-4" />
            Agregar descuento
          </Button>
        </div>
      </div>

      {errorBanner && (
        <div className="flex items-start gap-3 rounded-xl border p-3 bg-red-50 border-red-200">
          <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{errorBanner}</p>
          <button onClick={() => setErrorBanner('')} className="ml-auto opacity-60 hover:opacity-100 text-sm">✕</button>
        </div>
      )}

      {isError && (
        <div className="flex items-start gap-3 rounded-xl border p-3 bg-red-50 border-red-200">
          <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">Error al cargar los descuentos judiciales.</p>
        </div>
      )}

      {/* Grid */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="ag-theme-alpine" style={{ height: '600px', width: '100%' }}>
          <AgGridReact
            ref={gridRef}
            theme="legacy"
            rowData={rowData}
            columnDefs={colDefs}
            defaultColDef={defaultColDef}
            animateRows
            enableCellTextSelection
            ensureDomOrder
            noRowsOverlayComponent={() => (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-text-secondary">
                <p className="text-sm">No hay descuentos judiciales para este período.</p>
                <Button
                  size="sm"
                  className="bg-orange-500 hover:bg-orange-600 text-white"
                  onClick={() => { setEditando(null); setShowModal(true) }}
                >
                  <Plus className="h-4 w-4" /> Agregar primero
                </Button>
              </div>
            )}
          />
        </div>
      </div>

      {/* Modal crear/editar */}
      {showModal && (
        <DescuentoJudicialModal
          mes={mes}
          anio={anio}
          editando={editando}
          onClose={() => { setShowModal(false); setEditando(null) }}
        />
      )}

      {/* Confirm delete */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 rounded-lg">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-text-main">Eliminar descuento judicial</h3>
                <p className="text-sm text-text-secondary">Esta acción no se puede deshacer.</p>
              </div>
            </div>
            <p className="text-sm text-text-main">
              ¿Eliminar el descuento de <strong>{confirmDelete.nombres_apellidos}</strong> — demandante: <strong>{confirmDelete.demandante}</strong>?
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
              <Button
                variant="destructive"
                onClick={() => handleEliminar(confirmDelete)}
                disabled={eliminar.isPending}
              >
                {eliminar.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                Eliminar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
