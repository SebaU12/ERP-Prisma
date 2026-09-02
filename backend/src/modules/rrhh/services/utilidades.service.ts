import * as XLSX from 'xlsx';
import { prisma } from './prisma';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UtilidadesEmpleadoRow {
  dni: string;
  nombres: string;
  monto: number;
  estado_empleado: string | null;
  area: string | null;
  fecha_ingreso: string | null;
  cargo: string | null;
  banco: string | null;
  cuenta: string | null;
  cci: string | null;
}

export interface UtilidadesPeriodoConDetalle {
  id: number;
  anio_utilidades: number;
  mes_pago: number;
  anio_pago: number;
  fecha_pago: Date | null;
  estado: string;
  observaciones: string | null;
  created_at: Date;
  total_empleados: number;
  total_monto: number;
  detalle: UtilidadesEmpleadoRow[];
}

// ─── Excel parsing ────────────────────────────────────────────────────────────

const COLUMN_MAP: Record<string, keyof UtilidadesEmpleadoRow> = {
  'dni': 'dni',
  'nombres y apellidos': 'nombres',
  'utilidades': 'monto',
  'estado': 'estado_empleado',
  'área': 'area',
  'area': 'area',
  'fecha de ingreso': 'fecha_ingreso',
  'cargo': 'cargo',
  'banco': 'banco',
  'cuenta': 'cuenta',
  'cci': 'cci',
};

function normalizeHeader(h: unknown): string {
  return String(h ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function parseAmount(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  const str = String(value).replace(/,/g, '').trim();
  const n = parseFloat(str);
  return isNaN(n) ? 0 : n;
}

function parseDateCell(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  // XLSX may return a serial number for dates
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) {
      const d = String(date.d).padStart(2, '0');
      const m = String(date.m).padStart(2, '0');
      return `${d}/${m}/${date.y}`;
    }
  }
  return String(value).trim();
}

export function parseUtilidadesExcel(buffer: Buffer): UtilidadesEmpleadoRow[] {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: false });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) throw new Error('El archivo Excel no contiene hojas.');
  const ws = wb.Sheets[firstSheetName];
  if (!ws) throw new Error('No se pudo leer la primera hoja del archivo.');
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: null,
    raw: true,
  }) as unknown[][];

  // Find the header row: look for a row with 'DNI' in any cell
  let headerIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i] as unknown[];
    if (row.some(cell => normalizeHeader(cell) === 'dni')) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error('No se encontró la fila de encabezados (DNI) en el archivo Excel.');
  }

  const headers = (rows[headerIdx] as unknown[]).map(normalizeHeader);

  // Map header index → field name
  const colMapping: Record<number, keyof UtilidadesEmpleadoRow> = {};
  headers.forEach((h, idx) => {
    const field = COLUMN_MAP[h];
    if (field) colMapping[idx] = field;
  });

  if (!Object.values(colMapping).includes('dni')) {
    throw new Error('Columna DNI no encontrada en el Excel.');
  }
  if (!Object.values(colMapping).includes('monto')) {
    throw new Error('Columna Utilidades no encontrada en el Excel.');
  }

  const result: UtilidadesEmpleadoRow[] = [];

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i] as unknown[];

    // Get DNI and validate — skip empty/totals rows
    const dniColIdxStr = Object.keys(colMapping).find(
      k => colMapping[Number(k)] === 'dni'
    );
    if (dniColIdxStr === undefined) continue;

    const rawDni = row[Number(dniColIdxStr)];
    if (rawDni === null || rawDni === undefined || String(rawDni).trim() === '') continue;
    const dni = String(rawDni).trim().replace(/\D/g, ''); // digits only
    if (dni.length < 7 || dni.length > 8) continue;

    const entry: UtilidadesEmpleadoRow = {
      dni,
      nombres: '',
      monto: 0,
      estado_empleado: null,
      area: null,
      fecha_ingreso: null,
      cargo: null,
      banco: null,
      cuenta: null,
      cci: null,
    };

    for (const [idxStr, field] of Object.entries(colMapping)) {
      const idx = Number(idxStr);
      const cell = row[idx];

      if (field === 'monto') {
        entry.monto = parseAmount(cell);
      } else if (field === 'fecha_ingreso') {
        entry.fecha_ingreso = parseDateCell(cell);
      } else if (field !== 'dni') {
        const val = cell !== null && cell !== undefined && String(cell).trim() !== ''
          ? String(cell).trim()
          : null;
        (entry as unknown as Record<string, string | null>)[field] = val;
      }
    }

    if (entry.monto > 0) {
      result.push(entry);
    }
  }

  if (result.length === 0) {
    throw new Error('No se encontraron filas de empleados con utilidades en el archivo.');
  }

  return result;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class UtilidadesService {
  /**
   * Upload and save utilidades from Excel. Creates a new period or overwrites
   * an existing PENDIENTE period for the same fiscal year.
   */
  static async subirUtilidades(params: {
    buffer: Buffer;
    fecha_pago: Date;
    observaciones?: string;
  }): Promise<{ periodo_id: number; total_empleados: number; total_monto: number }> {
    const { buffer, fecha_pago, observaciones } = params;

    const rows = parseUtilidadesExcel(buffer);

    const anio_pago = fecha_pago.getFullYear();
    const mes_pago = fecha_pago.getMonth() + 1;
    const anio_utilidades = anio_pago - 1; // fiscal year = payment year - 1

    // Verify no PAGADO record exists for this fiscal year
    const existente = await prisma.utilidadesPeriodo.findFirst({
      where: { anio_utilidades },
      select: { id: true, estado: true },
    });

    if (existente?.estado === 'PAGADO') {
      throw new Error(
        `Ya existen utilidades confirmadas para el año fiscal ${anio_utilidades}. No se pueden modificar.`
      );
    }

    // Try to match DNIs with empleado_id
    const dnis = rows.map(r => r.dni);
    const empleados = await prisma.empleado.findMany({
      where: { dni: { in: dnis } },
      select: { id: true, dni: true },
    });
    const empleadoMap = new Map(empleados.map(e => [e.dni, e.id]));

    const total_monto = rows.reduce((sum, r) => sum + r.monto, 0);

    if (existente) {
      // Overwrite existing PENDIENTE period
      await prisma.utilidadesEmpleado.deleteMany({ where: { periodo_id: existente.id } });

      await prisma.utilidadesPeriodo.update({
        where: { id: existente.id },
        data: { mes_pago, anio_pago, fecha_pago, observaciones: observaciones ?? null, updated_at: new Date() },
      });

      await prisma.utilidadesEmpleado.createMany({
        data: rows.map(r => ({
          periodo_id: existente.id,
          dni: r.dni,
          nombres: r.nombres ?? '',
          monto: r.monto,
          estado_empleado: r.estado_empleado,
          area: r.area,
          fecha_ingreso: r.fecha_ingreso,
          cargo: r.cargo,
          banco: r.banco,
          cuenta: r.cuenta,
          cci: r.cci,
          empleado_id: empleadoMap.get(r.dni) ?? null,
        })),
        skipDuplicates: true,
      });

      return { periodo_id: existente.id, total_empleados: rows.length, total_monto };
    }

    // Create new period
    const periodo = await prisma.utilidadesPeriodo.create({
      data: {
        anio_utilidades,
        mes_pago,
        anio_pago,
        fecha_pago,
        estado: 'PENDIENTE',
        observaciones: observaciones ?? null,
        detalle: {
          createMany: {
            data: rows.map(r => ({
              dni: r.dni,
              nombres: r.nombres ?? '',
              monto: r.monto,
              estado_empleado: r.estado_empleado,
              area: r.area,
              fecha_ingreso: r.fecha_ingreso,
              cargo: r.cargo,
              banco: r.banco,
              cuenta: r.cuenta,
              cci: r.cci,
              empleado_id: empleadoMap.get(r.dni) ?? null,
            })),
          },
        },
      },
    });

    return { periodo_id: periodo.id, total_empleados: rows.length, total_monto };
  }

  /**
   * Confirm utilidades — changes estado to PAGADO (immutable after this).
   * Requires the caller to pass confirmacion === 'confirmar'.
   */
  static async confirmarUtilidades(periodo_id: number): Promise<{ mensaje: string }> {
    const periodo = await prisma.utilidadesPeriodo.findUnique({
      where: { id: periodo_id },
      select: { id: true, estado: true, anio_utilidades: true },
    });

    if (!periodo) {
      throw new Error('Período de utilidades no encontrado.');
    }
    if (periodo.estado === 'PAGADO') {
      throw new Error('Este período ya fue confirmado y no puede modificarse.');
    }

    await prisma.utilidadesPeriodo.update({
      where: { id: periodo_id },
      data: { estado: 'PAGADO' },
    });

    return {
      mensaje: `Utilidades del año fiscal ${periodo.anio_utilidades} confirmadas exitosamente. Los datos están bloqueados.`,
    };
  }

  static async cancelarUtilidadesPendientes(periodo_id: number): Promise<{ mensaje: string }> {
    const periodo = await prisma.utilidadesPeriodo.findUnique({
      where: { id: periodo_id },
      select: { id: true, estado: true, anio_utilidades: true },
    });

    if (!periodo) {
      throw new Error('Período de utilidades no encontrado.');
    }

    if (periodo.estado === 'PAGADO') {
      throw new Error('No se puede cancelar un período ya confirmado.');
    }

    await prisma.utilidadesEmpleado.deleteMany({ where: { periodo_id } });
    await prisma.utilidadesPeriodo.delete({ where: { id: periodo_id } });

    return {
      mensaje: `La carga pendiente de utilidades del año fiscal ${periodo.anio_utilidades} fue cancelada correctamente.`,
    };
  }

  /**
   * Get utilidades for a given payment year (anio_pago).
   */
  static async getByAnio(anio_pago: number): Promise<UtilidadesPeriodoConDetalle | null> {
    const periodo = await prisma.utilidadesPeriodo.findFirst({
      where: { anio_pago },
      include: {
        detalle: {
          orderBy: { nombres: 'asc' },
        },
      },
    });

    if (!periodo) return null;

    const total_monto = periodo.detalle.reduce((sum, d) => sum + Number(d.monto), 0);

    return {
      id: periodo.id,
      anio_utilidades: periodo.anio_utilidades,
      mes_pago: periodo.mes_pago,
      anio_pago: periodo.anio_pago,
      fecha_pago: periodo.fecha_pago,
      estado: periodo.estado,
      observaciones: periodo.observaciones,
      created_at: periodo.created_at,
      total_empleados: periodo.detalle.length,
      total_monto,
      detalle: periodo.detalle.map(d => ({
        dni: d.dni,
        nombres: d.nombres,
        monto: Number(d.monto),
        estado_empleado: d.estado_empleado,
        area: d.area,
        fecha_ingreso: d.fecha_ingreso,
        cargo: d.cargo,
        banco: d.banco,
        cuenta: d.cuenta,
        cci: d.cci,
      })),
    };
  }

  /**
   * Returns the list of years (anio_pago) that have utilidades records.
   */
  static async getAniosDisponibles(): Promise<number[]> {
    const periodos = await prisma.utilidadesPeriodo.findMany({
      select: { anio_pago: true },
      orderBy: { anio_pago: 'desc' },
    });
    return periodos.map(p => p.anio_pago);
  }
}
