import * as XLSX from 'xlsx';
import { prisma } from './prisma';
import { normalizarDni } from './empleado/helpers';

export interface ReintegroDetalleRow {
  item: number | null;
  dni: string;
  puesto: string | null;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  nombres: string | null;
  comentario: string | null;
  tipo_movimiento: 'DESCUENTO' | 'BONIFICACION';
  reintegro_texto: string;
  vueltas_descontar: number;
}

export interface ReintegroPeriodoConDetalle {
  id: number;
  mes: number;
  anio: number;
  observaciones: string | null;
  created_at: Date;
  total_registros: number;
  total_vueltas: number;
  total_vueltas_descuento: number;
  total_vueltas_bonificacion: number;
  detalle: ReintegroDetalleRow[];
}

function detectMovementType(value: string): 'DESCUENTO' | 'BONIFICACION' {
  const normalized = normalizeHeader(value);
  return normalized.includes('pagar') ? 'BONIFICACION' : 'DESCUENTO';
}

const COLUMN_MAP: Record<string, keyof ReintegroDetalleRow | 'cantidad'> = {
  'n°': 'item',
  'nº': 'item',
  'no': 'item',
  'nro': 'item',
  'numero': 'item',
  'dni': 'dni',
  'puesto': 'puesto',
  'apellido paterno': 'apellido_paterno',
  'apellido materno': 'apellido_materno',
  'nombre': 'nombres',
  'nombres': 'nombres',
  'comentario': 'comentario',
  'reintegro': 'reintegro_texto',
  'cantidad': 'cantidad',
  'vueltas': 'cantidad',
  'vuelta': 'cantidad',
};

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9°º\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

function parseIntegerCell(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);

  const match = String(value).match(/-?\d+/);
  if (!match) return null;

  const parsed = Number.parseInt(match[0], 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function extractVueltasFromText(value: string): number {
  const match = value.match(/(\d+)\s*vuelta(?:s)?/i);
  if (!match) return 0;

  const parsed = Number.parseInt(match[1] ?? '', 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function parseReintegrosExcel(buffer: Buffer): ReintegroDetalleRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false, raw: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error('El archivo Excel no contiene hojas.');

  const worksheet = workbook.Sheets[firstSheetName];
  if (!worksheet) throw new Error('No se pudo leer la primera hoja del archivo.');

  const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: null,
    raw: true,
  }) as unknown[][];

  let headerIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 12); i++) {
    const headers = (rows[i] ?? []).map(normalizeHeader);
    if (headers.includes('dni') && headers.includes('reintegro')) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error('No se encontró la fila de encabezados de reintegros en el Excel.');
  }

  const headers = (rows[headerIdx] ?? []).map(normalizeHeader);
  const colMapping: Record<number, keyof ReintegroDetalleRow | 'cantidad'> = {};
  headers.forEach((header, index) => {
    const field = COLUMN_MAP[header];
    if (field) colMapping[index] = field;
  });

  const dniColumn = Number(
    Object.keys(colMapping).find((key) => colMapping[Number(key)] === 'dni') ?? -1
  );
  const reintegroColumn = Number(
    Object.keys(colMapping).find((key) => colMapping[Number(key)] === 'reintegro_texto') ?? -1
  );

  if (dniColumn < 0 || reintegroColumn < 0) {
    throw new Error('El Excel debe incluir las columnas DNI y REINTEGRO.');
  }

  const result: ReintegroDetalleRow[] = [];

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const rawDni = row[dniColumn];

    if (rawDni === null || rawDni === undefined || String(rawDni).trim() === '') continue;

    const dni = normalizarDni(rawDni);
    if (!/^\d{8}$/.test(dni)) continue;

    const reintegroTextoRaw = row[reintegroColumn];
    const reintegroTexto = String(reintegroTextoRaw ?? '').trim();
    if (!reintegroTexto) continue;

    const cantidadColumn = Object.keys(colMapping).find(
      (key) => colMapping[Number(key)] === 'cantidad'
    );
    const cantidadManual = cantidadColumn !== undefined
      ? parseIntegerCell(row[Number(cantidadColumn)])
      : null;

    const vueltasDescontar = Math.max(
      cantidadManual ?? 0,
      extractVueltasFromText(reintegroTexto)
    );

    if (vueltasDescontar <= 0) continue;

    const entry: ReintegroDetalleRow = {
      item: null,
      dni,
      puesto: null,
      apellido_paterno: null,
      apellido_materno: null,
      nombres: null,
      comentario: null,
      tipo_movimiento: detectMovementType(reintegroTexto),
      reintegro_texto: reintegroTexto,
      vueltas_descontar: vueltasDescontar,
    };

    for (const [indexText, field] of Object.entries(colMapping)) {
      if (field === 'cantidad') continue;

      const index = Number(indexText);
      const cell = row[index];

      if (field === 'item') {
        entry.item = parseIntegerCell(cell);
        continue;
      }

      if (field === 'dni' || field === 'reintegro_texto') continue;

      const value = cell !== null && cell !== undefined && String(cell).trim() !== ''
        ? String(cell).trim()
        : null;
      switch (field) {
        case 'puesto':
          entry.puesto = value;
          break;
        case 'apellido_paterno':
          entry.apellido_paterno = value;
          break;
        case 'apellido_materno':
          entry.apellido_materno = value;
          break;
        case 'nombres':
          entry.nombres = value;
          break;
        case 'comentario':
          entry.comentario = value;
          break;
        default:
          break;
      }
    }

    result.push(entry);
  }

  if (result.length === 0) {
    throw new Error('No se encontraron filas válidas de reintegros en el archivo.');
  }

  return result;
}

export class ReintegrosService {
  static async subirReintegros(params: {
    buffer: Buffer;
    mes: number;
    anio: number;
    observaciones?: string;
  }): Promise<{ periodo_id: number; total_registros: number; total_vueltas: number }> {
    const { buffer, mes, anio, observaciones } = params;
    const rows = parseReintegrosExcel(buffer);

    const empleados = await prisma.empleado.findMany({
      where: { dni: { in: rows.map((row) => row.dni) } },
      select: { id: true, dni: true },
    });
    const empleadoMap = new Map(empleados.map((empleado) => [empleado.dni, empleado.id]));

    const existente = await prisma.reintegroPeriodo.findUnique({
      where: { mes_anio: { mes, anio } },
      select: { id: true },
    });

    const totalVueltas = rows.reduce((sum, row) => sum + row.vueltas_descontar, 0);

    if (existente) {
      await prisma.reintegroDetalle.deleteMany({ where: { periodo_id: existente.id } });

      await prisma.reintegroPeriodo.update({
        where: { id: existente.id },
        data: {
          observaciones: observaciones ?? null,
          updated_at: new Date(),
        },
      });

      await prisma.reintegroDetalle.createMany({
        data: rows.map((row) => ({
          periodo_id: existente.id,
          empleado_id: empleadoMap.get(row.dni) ?? null,
          item: row.item,
          dni: row.dni,
          puesto: row.puesto,
          apellido_paterno: row.apellido_paterno,
          apellido_materno: row.apellido_materno,
          nombres: row.nombres,
          comentario: row.comentario,
          tipo_movimiento: row.tipo_movimiento,
          reintegro_texto: row.reintegro_texto,
          vueltas_descontar: row.vueltas_descontar,
        })),
      });

      return {
        periodo_id: existente.id,
        total_registros: rows.length,
        total_vueltas: totalVueltas,
      };
    }

    const periodo = await prisma.reintegroPeriodo.create({
      data: {
        mes,
        anio,
        observaciones: observaciones ?? null,
        detalle: {
          createMany: {
            data: rows.map((row) => ({
              empleado_id: empleadoMap.get(row.dni) ?? null,
              item: row.item,
              dni: row.dni,
              puesto: row.puesto,
              apellido_paterno: row.apellido_paterno,
              apellido_materno: row.apellido_materno,
              nombres: row.nombres,
              comentario: row.comentario,
              tipo_movimiento: row.tipo_movimiento,
              reintegro_texto: row.reintegro_texto,
              vueltas_descontar: row.vueltas_descontar,
            })),
          },
        },
      },
    });

    return {
      periodo_id: periodo.id,
      total_registros: rows.length,
      total_vueltas: totalVueltas,
    };
  }

  static async getByPeriodo(mes: number, anio: number): Promise<ReintegroPeriodoConDetalle | null> {
    const periodo = await prisma.reintegroPeriodo.findUnique({
      where: { mes_anio: { mes, anio } },
      include: {
        detalle: {
          orderBy: [{ item: 'asc' }, { apellido_paterno: 'asc' }, { nombres: 'asc' }],
        },
      },
    });

    if (!periodo) return null;

    return {
      id: periodo.id,
      mes: periodo.mes,
      anio: periodo.anio,
      observaciones: periodo.observaciones,
      created_at: periodo.created_at,
      total_registros: periodo.detalle.length,
      total_vueltas: periodo.detalle.reduce((sum, row) => sum + row.vueltas_descontar, 0),
      total_vueltas_descuento: periodo.detalle
        .filter((row) => row.tipo_movimiento === 'DESCUENTO')
        .reduce((sum, row) => sum + row.vueltas_descontar, 0),
      total_vueltas_bonificacion: periodo.detalle
        .filter((row) => row.tipo_movimiento === 'BONIFICACION')
        .reduce((sum, row) => sum + row.vueltas_descontar, 0),
      detalle: periodo.detalle.map((row) => ({
        item: row.item,
        dni: row.dni,
        puesto: row.puesto,
        apellido_paterno: row.apellido_paterno,
        apellido_materno: row.apellido_materno,
        nombres: row.nombres,
        comentario: row.comentario,
        tipo_movimiento: row.tipo_movimiento as 'DESCUENTO' | 'BONIFICACION',
        reintegro_texto: row.reintegro_texto,
        vueltas_descontar: row.vueltas_descontar,
      })),
    };
  }
}
