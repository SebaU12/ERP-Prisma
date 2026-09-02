'use client';

import { useMemo, useCallback, useRef, useState, type ChangeEvent } from 'react';
import { AgGridReact } from 'ag-grid-react';
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
  ValueFormatterParams,
  ICellRendererParams,
} from 'ag-grid-community';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Download, Upload, PlusCircle, Trash2, Pencil, Loader2, AlertTriangle } from 'lucide-react';
import {
  usePrestamos,
  useEliminarPrestamo,
  useDescargarExcelPrestamos,
  useDescargarPlantillaPrestamos,
  useImportarExcelPrestamos,
} from '@/modules/rrhh/hooks/usePrestamos';
import { CrearPrestamoModal } from './CrearPrestamoModal';
import { EditarPrestamoModal } from './EditarPrestamoModal';
import type { PrestamoRow } from '@/lib/api/rrhh';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

ModuleRegistry.registerModules([AllCommunityModule]);

function fmt(n: number) {
  return `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const CurrencyFormatter = (params: ValueFormatterParams) => {
  if (params.value === null || params.value === undefined) return '';
  const n = typeof params.value === 'number' ? params.value : parseFloat(params.value);
  if (isNaN(n) || n === 0) return '';
  return `S/ ${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
};

const EstadoCellRenderer = ({ value }: { value: string }) => {
  if (!value) return null;
  const variant =
    value === 'ACTIVO' || value === 'PLANILLA'
      ? 'default'
      : value === 'CESADO'
      ? 'destructive'
      : 'outline';
  return <Badge variant={variant}>{value}</Badge>;
};

const NextYearCellRenderer = ({ value }: { value: boolean }) => {
  if (!value) return null;
  return (
    <div className="flex items-center gap-1 text-amber-600">
      <AlertTriangle size={13} />
      <span className="text-xs">Pasa al {new Date().getFullYear() + 1}</span>
    </div>
  );
};

interface ActionCellProps extends ICellRendererParams {
  onEdit: (row: PrestamoRow) => void;
  onDelete: (id: number) => void;
  deletingId: number | null;
}

const ActionCellRenderer = ({ data, onEdit, onDelete, deletingId }: ActionCellProps) => {
  const row = data as PrestamoRow;
  return (
    <div className="flex items-center gap-2 h-full">
      <button
        onClick={() => onEdit(row)}
        className="text-blue-400 hover:text-blue-600 transition-colors"
        title="Editar préstamo"
      >
        <Pencil size={14} />
      </button>
      <button
        onClick={() => onDelete(row.id)}
        disabled={deletingId === row.id}
        className="text-red-400 hover:text-red-600 disabled:opacity-40 transition-colors"
        title="Eliminar préstamo"
      >
        {deletingId === row.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
      </button>
    </div>
  );
};

export function PrestamosGrid() {
  const gridRef = useRef<AgGridReact>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tipoSeleccionado, setTipoSeleccionado] = useState<'FORMAL' | 'POR_FALTA'>('FORMAL');
  const [showModal, setShowModal] = useState(false);
  const [editingPrestamo, setEditingPrestamo] = useState<PrestamoRow | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = usePrestamos(tipoSeleccionado);
  const eliminar = useEliminarPrestamo();
  const descargar = useDescargarExcelPrestamos();
  const descargarPlantilla = useDescargarPlantillaPrestamos();
  const importar = useImportarExcelPrestamos();

  const prestamos = data?.data.prestamos ?? [];
  const columnasMeses = data?.data.columnas_meses ?? [];

  const now = new Date();
  const mesKey = `mes_${now.getFullYear()}_${now.getMonth() + 1}`;
  const totalMes = prestamos.reduce((sum, p) => {
    const val = (p as Record<string, unknown>)[mesKey];
    return sum + (typeof val === 'number' ? val : 0);
  }, 0);
  const pendienteTotal = prestamos.reduce((sum, p) => sum + (p.saldo_restante ?? 0), 0);

  const handleEdit = useCallback((row: PrestamoRow) => {
    setEditingPrestamo(row);
  }, []);

  const handleDelete = useCallback(
    (id: number) => {
      if (!confirm('¿Eliminar este préstamo? Esta acción no se puede deshacer.')) return;
      setDeletingId(id);
      eliminar.mutate(id, { onSettled: () => setDeletingId(null) });
    },
    [eliminar]
  );

  const handleImportClick = useCallback(() => {
    setImportMessage(null);
    setImportError(null);
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      setImportMessage(null);
      setImportError(null);

      try {
        const response = await importar.mutateAsync(file);
        setImportMessage(response.message);
      } catch (error) {
        setImportError(error instanceof Error ? error.message : 'No se pudo importar el Excel.');
      }
    },
    [importar]
  );

  const columnDefs = useMemo<ColDef<PrestamoRow>[]>(() => {
    const fixed: ColDef<PrestamoRow>[] = [
      {
        headerName: 'ACCIONES',
        width: 90,
        pinned: 'left',
        sortable: false,
        filter: false,
        cellRenderer: ActionCellRenderer,
        cellRendererParams: { onEdit: handleEdit, onDelete: handleDelete, deletingId },
        cellStyle: { display: 'flex', alignItems: 'center', paddingLeft: '10px' },
      },
      {
        field: 'apellidos_nombres',
        headerName: 'APELLIDOS Y NOMBRES',
        width: 240,
        pinned: 'left',
        filter: true,
      },
      {
        field: 'dni',
        headerName: 'DNI / CE',
        width: 100,
        filter: true,
      },
      {
        field: 'concepto_descuento',
        headerName: 'CONCEPTO DE DESCUENTO',
        width: 210,
        filter: true,
        wrapText: true,
        autoHeight: true,
      },
      {
        field: 'sub_concepto_descuento',
        headerName: 'SUB CONCEPTO',
        width: 220,
        filter: true,
        wrapText: true,
        autoHeight: true,
      },
      {
        field: 'centro_costos',
        headerName: 'C. COSTO',
        width: 150,
        filter: true,
      },
      {
        field: 'estado_empleado',
        headerName: 'ESTADO',
        width: 110,
        cellRenderer: EstadoCellRenderer,
        filter: true,
      },
      {
        field: 'deuda_total',
        headerName: 'DEUDA TOTAL',
        width: 130,
        type: 'numericColumn',
        valueFormatter: CurrencyFormatter,
        cellStyle: { fontWeight: 600, color: '#e74c3c' },
      },
      {
        field: 'saldo_restante',
        headerName: 'SALDO RESTANTE',
        width: 140,
        type: 'numericColumn',
        valueFormatter: CurrencyFormatter,
        cellStyle: (params) => ({
          fontWeight: 600,
          color: params.value > 0 ? '#e67e22' : '#2ecc71',
        }),
      },
      {
        field: 'tiene_deuda_siguiente_anio',
        headerName: 'AÑO SIG.',
        width: 130,
        cellRenderer: NextYearCellRenderer,
        filter: false,
      },
    ];

    const monthCols: ColDef<PrestamoRow>[] = columnasMeses.map((col) => ({
      field: col.key as string,
      headerName: col.label,
      width: 120,
      type: 'numericColumn',
      valueFormatter: CurrencyFormatter,
      cellStyle: (params): Record<string, string | number> => {
        if (!params.value || params.value === 0) return { color: '#ccc' };
        const origen = (params.data?.cuotas_origen as Record<string, string> | undefined)?.[col.key];
        if (origen === 'MANUAL') {
          return { backgroundColor: '#fff9c4', color: '#f57f17', fontWeight: 600 };
        }
        return { backgroundColor: '#e8f5e9', color: '#2e7d32', fontWeight: 600 };
      },
    }));

    return [...fixed, ...monthCols];
  }, [columnasMeses, handleEdit, handleDelete, deletingId]);

  const defaultColDef = useMemo<ColDef>(
    () => ({
      resizable: true,
      sortable: true,
      suppressMovable: false,
    }),
    []
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary" size={32} />
        <span className="ml-3 text-text-secondary">Cargando préstamos...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-red-600">Error al cargar los préstamos.</p>
        <Button onClick={() => refetch()} variant="outline">
          <RefreshCw size={16} className="mr-2" />
          Reintentar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-text-main">Control de Préstamos</h2>
          {/* Toggle FORMAL / POR_FALTA */}
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => { setTipoSeleccionado('FORMAL'); setImportMessage(null); setImportError(null); }}
              className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                tipoSeleccionado === 'FORMAL'
                  ? 'bg-primary text-white'
                  : 'bg-white text-text-secondary hover:bg-gray-50'
              }`}
            >
              Formales
            </button>
            <button
              onClick={() => { setTipoSeleccionado('POR_FALTA'); setImportMessage(null); setImportError(null); }}
              className={`px-3 py-1.5 text-sm font-medium transition-colors border-l border-gray-200 ${
                tipoSeleccionado === 'POR_FALTA'
                  ? 'bg-primary text-white'
                  : 'bg-white text-text-secondary hover:bg-gray-50'
              }`}
            >
              Por Falta
            </button>
          </div>
          <Badge variant="outline">{prestamos.length} registros</Badge>
          {data && (
            <span className="text-sm text-text-secondary">
              Cronograma desde{' '}
              <strong>{columnasMeses[0]?.label ?? '—'}</strong>
              {columnasMeses.length > 1 && ` hasta ${columnasMeses[columnasMeses.length - 1]?.label}`}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span className="ml-1">Actualizar</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => descargar.mutate()}
            disabled={descargar.isPending}
          >
            {descargar.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            <span className="ml-1">Descargar Excel</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => descargarPlantilla.mutate()}
            disabled={descargarPlantilla.isPending}
          >
            {descargarPlantilla.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            <span className="ml-1">Descargar Plantilla</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleImportClick}
            disabled={importar.isPending}
          >
            {importar.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            <span className="ml-1">Subir Excel</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setShowModal(true)}
            className="bg-primary hover:bg-primary-dark text-white"
          >
            <PlusCircle size={14} />
            <span className="ml-1">Nuevo Préstamo</span>
          </Button>
        </div>
      </div>

      {/* Resumen del tipo seleccionado */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-orange-50 border border-orange-100 rounded-lg px-4 py-3">
          <p className="text-xs text-text-secondary">Total descontado este mes</p>
          <p className="text-lg font-bold text-orange-700">{fmt(totalMes)}</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          <p className="text-xs text-text-secondary">Saldo pendiente total</p>
          <p className="text-lg font-bold text-red-700">{fmt(pendienteTotal)}</p>
        </div>
      </div>

      {/* Info siguiente año */}
      {prestamos.some((p) => p.tiene_deuda_siguiente_anio) && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 text-sm text-amber-700">
          <AlertTriangle size={15} />
          <span>
            Algunos préstamos se extienden al año{' '}
            <strong>{new Date().getFullYear() + 1}</strong>. Descarga el Excel para ver el detalle completo con hojas por año.
          </span>
        </div>
      )}

      {(importMessage || importError) && (
        <div
          className={`rounded-lg px-4 py-3 text-sm border ${
            importError
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-green-50 border-green-200 text-green-700'
          }`}
        >
          {importError ?? importMessage}
        </div>
      )}

      <div className="text-xs text-text-secondary">
        <span className="font-medium text-text-main">Descargar Excel</span> baja la vista del cronograma.
        {' '}
        <span className="font-medium text-text-main">Descargar Plantilla</span> baja el archivo editable para carga masiva; edita la hoja <strong>IMPORTAR</strong> y luego usa <strong>Subir Excel</strong>.
      </div>

      {/* Grid */}
      <div className="ag-theme-alpine flex-1" style={{ minHeight: 400 }}>
        <AgGridReact<PrestamoRow>
          ref={gridRef}
          theme="legacy"
          rowData={prestamos}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          animateRows
          enableCellTextSelection
          suppressRowClickSelection
          pagination
          paginationPageSize={25}
          paginationPageSizeSelector={[25, 50, 100]}
          domLayout="autoHeight"
        />
      </div>

      {/* Modales */}
      {showModal && <CrearPrestamoModal tipoPrestamo={tipoSeleccionado} onClose={() => setShowModal(false)} />}
      {editingPrestamo && (
        <EditarPrestamoModal
          prestamo={editingPrestamo}
          onClose={() => setEditingPrestamo(null)}
        />
      )}
    </div>
  );
}
