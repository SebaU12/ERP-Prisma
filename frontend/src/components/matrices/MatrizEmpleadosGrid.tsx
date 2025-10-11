// src/components/matrices/MatrizEmpleadosGrid.tsx
'use client'

import { useMemo, useCallback, useRef } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { ColDef, GridApi, GridReadyEvent, ModuleRegistry, AllCommunityModule } from 'ag-grid-community'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RefreshCw, Download, Filter } from 'lucide-react'
import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados'
import { FullPageLoading } from '@/components/ui/loading-spinner'
import { EmpleadoMatriz } from '@/lib/api'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'

// Registrar módulos de AG Grid
ModuleRegistry.registerModules([AllCommunityModule])

// Componente para renderizar badges
const StatusCellRenderer = ({ value }: { value: string }) => {
  const variant = value === 'PLANILLA' ? 'default' : value === 'ACTIVO' ? 'secondary' : 'outline'
  return <Badge variant={variant}>{value}</Badge>
}

// Componente para renderizar valores booleanos
const BooleanCellRenderer = ({ value }: { value: boolean }) => {
  return (
    <div className="flex justify-center">
      <div className={`w-4 h-4 rounded-full ${value ? 'bg-green-500' : 'bg-red-300'}`} />
    </div>
  )
}

export function MatrizEmpleadosGrid() {
  const { data, isLoading, error, refetch, isFetching } = useMatrizEmpleados()
  const gridRef = useRef<AgGridReact>(null)

  const columnDefs = useMemo<ColDef<EmpleadoMatriz>[]>(() => [
    // Información Personal
    {
      headerName: 'INFORMACIÓN PERSONAL',
      children: [
        {
          field: 'estado',
          headerName: 'Estado',
          width: 100,
          pinned: 'left',
          cellRenderer: StatusCellRenderer,
          filter: true
        },
        {
          field: 'dni',
          headerName: 'DNI',
          width: 100,
          pinned: 'left'
        },
        {
          field: 'apellido_paterno',
          headerName: 'Apellido Paterno',
          width: 140
        },
        {
          field: 'apellido_materno',
          headerName: 'Apellido Materno',
          width: 140
        },
        {
          field: 'nombres',
          headerName: 'Nombres',
          width: 160
        },
        {
          field: 'fecha_nacimiento',
          headerName: 'Fecha Nacimiento',
          width: 130
        },
        {
          field: 'sexo',
          headerName: 'Sexo',
          width: 70
        },
        {
          field: 'estado_civil',
          headerName: 'Estado Civil',
          width: 120
        },
        {
          field: 'nacionalidad',
          headerName: 'Nacionalidad',
          width: 120
        }
      ]
    },
    // Información Laboral
    {
      headerName: 'INFORMACIÓN LABORAL',
      children: [
        {
          field: 'cargo_ocupacion',
          headerName: 'Cargo',
          width: 200
        },
        {
          field: 'area',
          headerName: 'Área',
          width: 140,
          filter: true
        },
        {
          field: 'ubicacion',
          headerName: 'Ubicación',
          width: 180
        },
        {
          field: 'turno',
          headerName: 'Turno',
          width: 100
        },
        {
          field: 'fecha_ingreso',
          headerName: 'Fecha Ingreso',
          width: 120
        },
        {
          field: 'fecha_ingreso_planilla',
          headerName: 'Ingreso Planilla',
          width: 130
        }
      ]
    },
    // Contacto
    {
      headerName: 'CONTACTO',
      children: [
        {
          field: 'direccion',
          headerName: 'Dirección',
          width: 250
        },
        {
          field: 'movil',
          headerName: 'Móvil',
          width: 120
        }
      ]
    },
    // Documentación
    {
      headerName: 'DOCUMENTACIÓN',
      children: [
        {
          field: 'f_16_ficha_registral',
          headerName: 'F16',
          width: 60,
          cellRenderer: BooleanCellRenderer
        },
        {
          field: 'decl_jurada_domicilio',
          headerName: 'Decl. Jurada',
          width: 90,
          cellRenderer: BooleanCellRenderer
        },
        {
          field: 'copia_dni',
          headerName: 'Copia DNI',
          width: 120
        },
        {
          field: 'copia_brevete',
          headerName: 'Brevete',
          width: 100
        },
        {
          field: 'fecha_vencimiento_brevete',
          headerName: 'Venc. Brevete',
          width: 120
        },
        {
          field: 'carnet_sanidad',
          headerName: 'Carnet Sanidad',
          width: 120
        },
        {
          field: 'ante_policiales_fecha_emision',
          headerName: 'Ant. Policiales',
          width: 120
        },
        {
          field: 'ante_penales_fecha_emision',
          headerName: 'Ant. Penales',
          width: 120
        },
        {
          field: 'curriculum_vitae',
          headerName: 'CV',
          width: 60,
          cellRenderer: BooleanCellRenderer
        },
        {
          field: 'alta_sunat',
          headerName: 'SUNAT',
          width: 70,
          cellRenderer: BooleanCellRenderer
        },
        {
          field: 'certificados',
          headerName: 'Certificados',
          width: 140
        }
      ]
    },
    // Contratos
    {
      headerName: 'CONTRATOS',
      children: [
        {
          field: 'tipo_contrato',
          headerName: 'Tipo Contrato',
          width: 130
        },
        {
          field: 'vencimiento_contrato',
          headerName: 'Vencimiento',
          width: 120
        },
        {
          field: 'contrato_1',
          headerName: 'Contrato 1',
          width: 120
        },
        {
          field: 'contrato_2',
          headerName: 'Contrato 2',
          width: 120
        },
        {
          field: 'contrato_3',
          headerName: 'Contrato 3',
          width: 120
        },
        {
          field: 'observacion',
          headerName: 'Observaciones',
          width: 200
        }
      ]
    },
    // Información Familiar
    {
      headerName: 'HIJOS POR RANGO DE EDAD',
      children: [
        {
          field: '0_3',
          headerName: '0-3 años',
          width: 80,
          type: 'numericColumn'
        },
        {
          field: '3_6',
          headerName: '3-6 años',
          width: 80,
          type: 'numericColumn'
        },
        {
          field: '6_9',
          headerName: '6-9 años',
          width: 80,
          type: 'numericColumn'
        },
        {
          field: '9_12',
          headerName: '9-12 años',
          width: 80,
          type: 'numericColumn'
        }
      ]
    }
  ], [])

  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: true,
    floatingFilter: true,
  }), [])

  const handleRefresh = useCallback(() => {
    refetch()
  }, [refetch])

  const handleExport = useCallback(() => {
    if (gridRef.current && gridRef.current.api) {
      gridRef.current.api.exportDataAsCsv({
        fileName: `matriz-empleados-${new Date().toISOString().split('T')[0]}.csv`
      })
    }
  }, [])

  if (isLoading) {
    return <FullPageLoading text="Cargando matriz de empleados..." />
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg p-8 shadow-sm text-center">
        <div className="text-alert mb-4">
          <p className="text-lg font-medium">Error al cargar los datos</p>
          <p className="text-sm text-text-secondary mt-2">
            {error.message || 'Ha ocurrido un error inesperado'}
          </p>
        </div>
        <Button onClick={handleRefresh} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" />
          Reintentar
        </Button>
      </div>
    )
  }

  const empleados = data?.data?.empleados || []
  const totalEmpleados = data?.data?.totalEmpleados || 0

  return (
    <div className="space-y-4">
      {/* Header con controles */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-text-main">
            Matriz de Empleados
          </h2>
          <p className="text-sm text-text-secondary">
            {totalEmpleados} empleado{totalEmpleados !== 1 ? 's' : ''} registrado{totalEmpleados !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleRefresh}
            disabled={isFetching}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button
            onClick={handleExport}
            variant="outline"
            size="sm"
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="ag-theme-alpine" style={{ height: '600px', width: '100%' }}>
          <AgGridReact
            ref={gridRef}
            theme="legacy"
            rowData={empleados}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            animateRows={true}
            rowSelection="multiple"
            suppressRowClickSelection={true}
            className="rounded-lg"
          />
        </div>
      </div>

      {/* Footer con información */}
      <div className="text-sm text-text-secondary text-center py-2">
        Última actualización: {data?.timestamp ? new Date(data.timestamp).toLocaleString('es-PE') : 'No disponible'}
      </div>
    </div>
  )
}
