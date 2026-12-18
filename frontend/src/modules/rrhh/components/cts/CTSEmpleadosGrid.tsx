'use client'

import { useRef, useMemo, useCallback } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community'
import type { ColDef, ValueFormatterParams, ICellRendererParams } from 'ag-grid-community'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'
import { Loader2, AlertCircle, FileText } from 'lucide-react'
import { useCTSEmpleados } from '@/modules/rrhh/hooks/useCTS'
import type { CTSEmpleado, CTSPeriodo } from '@/modules/rrhh/types/cts.types'
import { previewBoletaCTS } from './boletaCTS'

ModuleRegistry.registerModules([AllCommunityModule])

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}

const currencyFmt = (p: ValueFormatterParams) => {
  const n = Number(p.value)
  return isNaN(n) ? '—' : formatCurrency(n)
}

const decimalFmt = (p: ValueFormatterParams) => {
  const n = Number(p.value)
  return isNaN(n) ? '—' : n.toFixed(2)
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  periodoId: number
  periodo: CTSPeriodo
  onBoletaClick?: (empleado: CTSEmpleado) => void
}

export function CTSEmpleadosGrid({ periodoId, periodo, onBoletaClick }: Props) {
  const gridRef = useRef<AgGridReact<CTSEmpleado>>(null)
  const { data: empleados = [], isLoading, isError } = useCTSEmpleados(periodoId)

  const handleBoletaDownload = useCallback(async (row: CTSEmpleado) => {
    if (onBoletaClick) {
      onBoletaClick(row)
      return
    }
    await previewBoletaCTS(row, periodo)
  }, [periodo, onBoletaClick])

  const colDefs = useMemo<ColDef<CTSEmpleado>[]>(() => [
    {
      headerName: 'DNI',
      field: 'dni',
      width: 100,
      pinned: 'left',
      filter: true,
      floatingFilter: true,
    },
    {
      headerName: 'Trabajador',
      field: 'nombres',
      width: 240,
      pinned: 'left',
      filter: true,
      floatingFilter: true,
    },
    {
      headerName: 'Cargo',
      field: 'cargo',
      width: 200,
      filter: true,
      floatingFilter: true,
    },
    {
      headerName: 'Centro de Costo',
      field: 'centro_costo',
      width: 180,
      filter: true,
      floatingFilter: true,
    },
    {
      headerName: 'Banco',
      field: 'banco_cts',
      width: 120,
      filter: true,
    },
    {
      headerName: 'Cuenta CTS',
      field: 'cuenta_cts',
      width: 180,
    },
    {
      headerName: 'Mes. Comp.',
      field: 'meses_computados',
      width: 110,
      type: 'numericColumn',
      valueFormatter: decimalFmt,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Sueldo',
      field: 'sueldo_basico',
      width: 130,
      type: 'numericColumn',
      valueFormatter: currencyFmt,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Asig. Familiar',
      field: 'asig_familiar',
      width: 130,
      type: 'numericColumn',
      valueFormatter: currencyFmt,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: '1/6 Gratif.',
      field: 'sexto_grati',
      width: 120,
      type: 'numericColumn',
      valueFormatter: currencyFmt,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Prom. Feriados',
      field: 'promedio_feriados',
      width: 130,
      type: 'numericColumn',
      valueFormatter: currencyFmt,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Remun. Computable',
      field: 'rc_mensual',
      width: 165,
      type: 'numericColumn',
      valueFormatter: currencyFmt,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Total CTS',
      field: 'monto_cts',
      width: 140,
      type: 'numericColumn',
      valueFormatter: currencyFmt,
      cellStyle: { fontWeight: 700, color: '#00529c' },
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'CTS + Intereses',
      field: 'monto_con_intereses',
      width: 150,
      type: 'numericColumn',
      valueFormatter: (p) => {
        if (p.value == null) return '—'
        const n = Number(p.value)
        return isNaN(n) ? '—' : formatCurrency(n)
      },
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Acción',
      width: 90,
      pinned: 'right',
      sortable: false,
      filter: false,
      cellRenderer: ({ data: row }: ICellRendererParams<CTSEmpleado>) => {
        if (!row) return null
        return (
          <div className="flex items-center h-full">
            <button
              onClick={() => handleBoletaDownload(row)}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors"
              title="Descargar boleta CTS"
            >
              <FileText className="h-3.5 w-3.5" />
              Boleta
            </button>
          </div>
        )
      },
    },
  ], [handleBoletaDownload])

  const defaultColDef = useMemo<ColDef>(() => ({
    sortable: true,
    resizable: true,
  }), [])

  // Fila de totales pinneada abajo
  const pinnedBottomRowData = useMemo<CTSEmpleado[]>(() => {
    if (empleados.length === 0) return []
    const sum = (field: keyof CTSEmpleado) =>
      empleados.reduce((acc, e) => acc + (Number(e[field]) || 0), 0)

    return [{
      id: -1,
      periodo_id: periodoId,
      dni: 'TOTALES',
      nombres: '',
      meses_computados: sum('meses_computados'),
      sueldo_basico: sum('sueldo_basico'),
      asig_familiar: sum('asig_familiar'),
      sexto_grati: sum('sexto_grati'),
      promedio_feriados: sum('promedio_feriados'),
      rc_mensual: sum('rc_mensual'),
      monto_cts: sum('monto_cts'),
      monto_con_intereses: sum('monto_con_intereses'),
    }]
  }, [empleados, periodoId])

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 flex items-center justify-center gap-2 text-text-secondary">
        <Loader2 className="h-5 w-5 animate-spin" />
        Cargando empleados...
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex items-start gap-3 rounded-xl border p-4 bg-red-50 border-red-200">
        <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-red-700">Error al cargar los empleados del período.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="ag-theme-alpine" style={{ height: 560, width: '100%' }}>
        <AgGridReact<CTSEmpleado>
          ref={gridRef}
          theme="legacy"
          rowData={empleados}
          columnDefs={colDefs}
          defaultColDef={defaultColDef}
          pinnedBottomRowData={pinnedBottomRowData}
          animateRows
          enableCellTextSelection
          ensureDomOrder
          suppressCellFocus
          pagination
          paginationPageSize={50}
          paginationPageSizeSelector={[25, 50, 100, 200]}
          noRowsOverlayComponent={() => (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-text-secondary">
              <p className="text-sm">No hay empleados en este período CTS.</p>
            </div>
          )}
        />
      </div>
    </div>
  )
}
