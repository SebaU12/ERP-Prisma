'use client';

import { useState, useRef, useCallback } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
import type { ColDef, ValueFormatterParams } from 'ag-grid-community';
import {
  ChevronLeft,
  ChevronRight,
  Upload,
  Lock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileSpreadsheet,
  Users,
  DollarSign,
  CalendarDays,
  RefreshCcw,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useAniosUtilidades,
  useUtilidades,
  useSubirUtilidades,
  useConfirmarUtilidades,
  useCancelarUtilidades,
} from '@/modules/rrhh/hooks/useUtilidades';
import type { UtilidadesEmpleadoRow } from '@/lib/api/rrhh';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

ModuleRegistry.registerModules([AllCommunityModule]);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return `S/ ${value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

function formatLocalDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

const currencyFormatter = (p: ValueFormatterParams) => {
  const n = Number(p.value);
  return isNaN(n) ? '-' : formatCurrency(n);
};

// ─── AG Grid column defs ──────────────────────────────────────────────────────

const COL_DEFS: ColDef<UtilidadesEmpleadoRow>[] = [
  {
    headerName: 'DNI',
    field: 'dni',
    width: 100,
    pinned: 'left',
    filter: true,
    floatingFilter: true,
  },
  {
    headerName: 'Nombres y Apellidos',
    field: 'nombres',
    width: 260,
    pinned: 'left',
    filter: true,
    floatingFilter: true,
  },
  {
    headerName: 'Utilidades',
    field: 'monto',
    width: 140,
    type: 'numericColumn',
    valueFormatter: currencyFormatter,
    filter: 'agNumberColumnFilter',
  },
  {
    headerName: 'Estado',
    field: 'estado_empleado',
    width: 110,
    filter: true,
    floatingFilter: true,
  },
  {
    headerName: 'Área',
    field: 'area',
    width: 200,
    filter: true,
    floatingFilter: true,
  },
  {
    headerName: 'Fecha Ingreso',
    field: 'fecha_ingreso',
    width: 130,
  },
  {
    headerName: 'Cargo',
    field: 'cargo',
    width: 260,
    filter: true,
    floatingFilter: true,
  },
  {
    headerName: 'Banco',
    field: 'banco',
    width: 110,
    filter: true,
    floatingFilter: true,
  },
  {
    headerName: 'Cuenta',
    field: 'cuenta',
    width: 210,
  },
  {
    headerName: 'CCI',
    field: 'cci',
    width: 230,
  },
];

// ─── Year selector ────────────────────────────────────────────────────────────

interface YearSelectorProps {
  anio: number;
  anioActual: number;
  onPrev: () => void;
  onNext: () => void;
}

function YearSelector({ anio, anioActual, onPrev, onNext }: YearSelectorProps) {
  const isCurrentYear = anio === anioActual;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div className="min-w-[100px] text-center">
        <span className="text-sm font-semibold text-text-main">{anio}</span>
        {isCurrentYear && (
          <span className="ml-2 text-xs text-primary font-medium">(actual)</span>
        )}
      </div>
      <button
        type="button"
        onClick={onNext}
        disabled={isCurrentYear}
        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-text-secondary hover:text-text-main transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

// ─── Upload panel ─────────────────────────────────────────────────────────────

interface UploadPanelProps {
  onUploaded: (periodoId: number) => void;
}

function UploadPanel({ onUploaded }: UploadPanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fechaPago, setFechaPago] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const { mutate: subir, isPending } = useSubirUtilidades();

  const handleSubmit = () => {
    setError('');
    if (!file) { setError('Seleccione un archivo Excel.'); return; }
    if (!fechaPago) { setError('Ingrese la fecha de pago.'); return; }
    subir(
      { file, fecha_pago: fechaPago },
      {
        onSuccess: (data) => onUploaded(data.periodo_id),
        onError: (err) => setError(err.message),
      }
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 space-y-4 max-w-xl">
      <div className="flex items-center gap-3">
        <FileSpreadsheet className="h-5 w-5 text-primary" />
        <h2 className="font-semibold text-text-main">Cargar archivo de utilidades</h2>
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-text-secondary">Fecha de pago</label>
        <Input
          type="date"
          value={fechaPago}
          onChange={(e) => setFechaPago(e.target.value)}
          className="max-w-xs"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-text-secondary">Archivo Excel (.xlsx)</label>
        <div
          className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-primary hover:bg-green-50/30 transition-colors"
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
              <p className="text-sm text-text-secondary">Haga clic para seleccionar el archivo</p>
            </div>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <Button onClick={handleSubmit} disabled={isPending}>
        {isPending ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Procesando...</>
        ) : (
          <><Upload className="mr-2 h-4 w-4" />Cargar utilidades</>
        )}
      </Button>
    </div>
  );
}

// ─── Confirm panel ────────────────────────────────────────────────────────────

interface ConfirmPanelProps {
  periodoId: number;
  totalEmpleados: number;
  totalMonto: number;
  onCancelSuccess: () => void;
  onReplace: () => void;
}

function ConfirmPanel({ periodoId, totalEmpleados, totalMonto, onCancelSuccess, onReplace }: ConfirmPanelProps) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { mutate: confirmar, isPending } = useConfirmarUtilidades();
  const { mutate: cancelar, isPending: isCancelling } = useCancelarUtilidades();

  if (successMsg) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
          <p className="text-sm font-semibold text-green-800">{successMsg}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-4 max-w-xl">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold text-amber-800">Confirmar y bloquear datos</p>
          <p className="text-sm text-amber-700 mt-1">
            Se registrarán <strong>{totalEmpleados} empleados</strong> con un total de{' '}
            <strong>{formatCurrency(totalMonto)}</strong>. Una vez confirmado,{' '}
            <strong>los datos no se podrán modificar</strong>.
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-amber-800">
          Escriba <code className="bg-amber-100 px-1 rounded font-mono">confirmar</code> para continuar
        </label>
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="confirmar"
          className="max-w-xs border-amber-300 focus:border-amber-500 bg-white"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setError('');
            onReplace();
          }}
          disabled={isPending || isCancelling}
        >
          <RefreshCcw className="mr-2 h-4 w-4" />Volver a subir archivo
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setError('');
            cancelar(periodoId, {
              onSuccess: () => onCancelSuccess(),
              onError: (err) => setError(err.message),
            });
          }}
          disabled={isPending || isCancelling}
          className="border-red-200 text-red-700 hover:bg-red-50"
        >
          {isCancelling ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Cancelando...</>
          ) : (
            <><XCircle className="mr-2 h-4 w-4" />Cancelar carga pendiente</>
          )}
        </Button>

        <Button
          onClick={() => {
            setError('');
            if (texto !== 'confirmar') {
              setError('Debe escribir exactamente "confirmar" para continuar.');
              return;
            }
            confirmar(periodoId, {
              onSuccess: (data) => setSuccessMsg(data.mensaje),
              onError: (err) => setError(err.message),
            });
          }}
          disabled={isPending || isCancelling || texto !== 'confirmar'}
          className="bg-amber-600 hover:bg-amber-700 text-white"
        >
          {isPending ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Confirmando...</>
          ) : (
            <><Lock className="mr-2 h-4 w-4" />Confirmar y bloquear</>
          )}
        </Button>
      </div>
    </div>
  );
}

// ─── Summary stats ────────────────────────────────────────────────────────────

interface StatsProps {
  totalEmpleados: number;
  totalMonto: number;
  estado: string;
  fechaPago: string | null;
}

function Stats({ totalEmpleados, totalMonto, estado, fechaPago }: StatsProps) {
  const isPagado = estado === 'PAGADO';
  return (
    <div className="flex flex-wrap gap-3">
      <div className="bg-white rounded-xl shadow-sm px-5 py-3 flex items-center gap-3">
        <div className="p-2 bg-green-50 rounded-lg">
          <Users className="h-4 w-4 text-green-600" />
        </div>
        <div>
          <p className="text-xs text-text-secondary">Empleados</p>
          <p className="font-bold text-text-main">{totalEmpleados}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm px-5 py-3 flex items-center gap-3">
        <div className="p-2 bg-green-50 rounded-lg">
          <DollarSign className="h-4 w-4 text-green-600" />
        </div>
        <div>
          <p className="text-xs text-text-secondary">Total utilidades</p>
          <p className="font-bold text-text-main">{formatCurrency(totalMonto)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm px-5 py-3 flex items-center gap-3">
        <div className={`p-2 rounded-lg ${isPagado ? 'bg-green-50' : 'bg-amber-50'}`}>
          {isPagado
            ? <Lock className="h-4 w-4 text-green-600" />
            : <AlertCircle className="h-4 w-4 text-amber-500" />
          }
        </div>
        <div>
          <p className="text-xs text-text-secondary">Estado</p>
          <p className={`font-bold ${isPagado ? 'text-green-600' : 'text-amber-600'}`}>
            {isPagado ? 'Confirmado' : 'Pendiente de confirmación'}
          </p>
        </div>
      </div>

      {fechaPago && (
        <div className="bg-white rounded-xl shadow-sm px-5 py-3 flex items-center gap-3">
          <div className="p-2 bg-green-50 rounded-lg">
            <CalendarDays className="h-4 w-4 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-text-secondary">Fecha de pago</p>
              <p className="font-bold text-text-main">{formatLocalDate(fechaPago)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main view ────────────────────────────────────────────────────────────────

export function UtilidadesView() {
  const currentYear = new Date().getFullYear();
  const [anio, setAnio] = useState(currentYear);
  const [pendingPeriodoId, setPendingPeriodoId] = useState<number | null>(null);

  const { data: aniosDisponibles = [] } = useAniosUtilidades();
  const { data: periodo, isLoading, isFetching, refetch } = useUtilidades(anio);

  const handleUploaded = useCallback(
    (periodoId: number) => {
      setPendingPeriodoId(periodoId);
      refetch();
    },
    [refetch]
  );

  const handleCancelPending = useCallback(() => {
    setPendingPeriodoId(null);
    refetch();
  }, [refetch]);

  const handleReplaceUpload = useCallback(() => {
    setPendingPeriodoId(null);
  }, []);

  const handlePrev = () => { setAnio(a => a - 1); setPendingPeriodoId(null); };
  const handleNext = () => { setAnio(a => a + 1); setPendingPeriodoId(null); };

  const isPagado = periodo?.estado === 'PAGADO';
  const isPendiente = periodo?.estado === 'PENDIENTE';
  const showUpload = !isPagado;
  const showConfirm = isPendiente || pendingPeriodoId !== null;
  const confirmPeriodoId = periodo?.id ?? pendingPeriodoId;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <YearSelector
            anio={anio}
            anioActual={currentYear}
            onPrev={handlePrev}
            onNext={handleNext}
          />
          {!isLoading && (
            <p className="text-xs text-text-secondary pl-1">
              {periodo
                ? `${periodo.total_empleados} empleado${periodo.total_empleados !== 1 ? 's' : ''} — año fiscal ${periodo.anio_utilidades}`
                : `Sin utilidades registradas para ${anio}`}
            </p>
          )}
        </div>

        {aniosDisponibles.length > 0 && !periodo && (
          <p className="text-xs text-text-secondary">
            Años con datos: {aniosDisponibles.join(', ')}
          </p>
        )}
      </div>

      {/* Stats */}
      {periodo && (
        <Stats
          totalEmpleados={periodo.total_empleados}
          totalMonto={periodo.total_monto}
          estado={periodo.estado}
          fechaPago={periodo.fecha_pago}
        />
      )}

      {/* Upload panel — visible if not yet PAGADO */}
      {!isLoading && showUpload && (
        <UploadPanel onUploaded={handleUploaded} />
      )}

      {/* Confirm panel — visible while PENDIENTE */}
      {!isLoading && showConfirm && confirmPeriodoId && periodo && (
        <ConfirmPanel
          periodoId={confirmPeriodoId}
          totalEmpleados={periodo.total_empleados}
          totalMonto={periodo.total_monto}
          onCancelSuccess={handleCancelPending}
          onReplace={handleReplaceUpload}
        />
      )}

      {/* Locked notice */}
      {isPagado && (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-2.5 max-w-max">
          <Lock className="h-4 w-4" />
          Datos confirmados y bloqueados — solo lectura
        </div>
      )}

      {/* Grid */}
      {isLoading || isFetching ? (
        <div className="bg-white rounded-xl shadow-sm p-8 flex items-center justify-center gap-2 text-text-secondary">
          <Loader2 className="h-5 w-5 animate-spin" />
          Cargando...
        </div>
      ) : periodo ? (
        <div
          className="ag-theme-alpine rounded-xl overflow-hidden shadow-sm"
          style={{ height: 520 }}
        >
          <AgGridReact<UtilidadesEmpleadoRow>
            rowData={periodo.detalle}
            columnDefs={COL_DEFS}
            defaultColDef={{
              sortable: true,
              resizable: true,
            }}
            theme="legacy"
            pagination
            paginationPageSize={50}
            paginationPageSizeSelector={[25, 50, 100, 200]}
            suppressCellFocus
            animateRows
          />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-16 flex flex-col items-center justify-center text-text-secondary gap-3">
          <FileSpreadsheet className="h-12 w-12 text-gray-200" />
          <p className="text-base font-medium">Sin utilidades para {anio}</p>
          <p className="text-sm">Cargue el archivo Excel para registrar las utilidades de este año.</p>
        </div>
      )}
    </div>
  );
}
