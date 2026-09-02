import * as XLSX from 'xlsx';
import { prisma } from './prisma';
import type { DescansoMedicoRow } from '../types/descanso-medico.types';

const COL = {
  PERIODO: 1,
  DNI: 2,
  APELLIDO_PATERNO: 3,
  APELLIDO_MATERNO: 4,
  NOMBRES: 5,
  CARGO: 6,
  AREA: 7,
  CENTRO_COSTO: 8,
  DESCRIPCION_ACCIDENTE: 9,
  TIPO_ACCIDENTE: 10,
  FECHA_INICIO: 11,
  FECHA_FIN: 12,
  MES_DESCANSO: 13,
  ANIO_DESCANSO: 14,
  DIAS_DESCANSO: 15,
  DIAS_ACUMULADOS: 16,
  ESTADO_DESCANSO: 17,
  MARCA_INICIO: 18,
  ESTADO_ENTREGA: 19,
  FECHA_ENTREGA: 20,
  CENTRO_SALUD: 21,
  COMENTARIO: 22,
} as const;

function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) return new Date(date.y, date.m - 1, date.d);
  }
  if (value instanceof Date) return value;
  const str = String(value).trim();
  if (!str) return null;
  const parts = str.split('/');
  if (parts.length === 3) {
    const m = Number(parts[0]);
    const d = Number(parts[1]);
    const y = Number(parts[2]);
    if (!isNaN(m) && !isNaN(d) && !isNaN(y) && y > 1900) {
      return new Date(y, m - 1, d);
    }
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function parseStr(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function parseOptStr(value: unknown): string | null {
  const s = parseStr(value);
  return s === '' ? null : s;
}

function parseIntVal(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  const n = parseInt(String(value), 10);
  return isNaN(n) ? 0 : n;
}

function parseOptInt(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = parseInt(String(value), 10);
  return isNaN(n) ? null : n;
}

export function parseDescansoMedicoFile(buffer: Buffer): DescansoMedicoRow[] {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: false });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('El archivo no contiene hojas.');
  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error('No se pudo leer la hoja del archivo.');

  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: null,
    raw: true,
  }) as unknown[][];

  const result: DescansoMedicoRow[] = [];

  for (const rawRow of rows) {
    const row = rawRow as unknown[];
    if (!row || row.length < COL.DNI + 1) continue;

    const rawDni = row[COL.DNI];
    if (rawDni === null || rawDni === undefined) continue;
    const dniStr = String(rawDni).trim().replace(/\D/g, '');
    if (dniStr.length < 7 || dniStr.length > 9) continue;

    result.push({
      periodo: parseStr(row[COL.PERIODO]),
      dni: dniStr,
      apellido_paterno: parseStr(row[COL.APELLIDO_PATERNO]),
      apellido_materno: parseStr(row[COL.APELLIDO_MATERNO]),
      nombres: parseStr(row[COL.NOMBRES]),
      cargo: parseOptStr(row[COL.CARGO]),
      area: parseOptStr(row[COL.AREA]),
      centro_costo: parseOptStr(row[COL.CENTRO_COSTO]),
      descripcion_accidente: parseOptStr(row[COL.DESCRIPCION_ACCIDENTE]),
      tipo_accidente: parseOptStr(row[COL.TIPO_ACCIDENTE]),
      fecha_inicio_descanso: parseDate(row[COL.FECHA_INICIO]),
      fecha_fin_descanso: parseDate(row[COL.FECHA_FIN]),
      mes_descanso: parseOptStr(row[COL.MES_DESCANSO]),
      anio_descanso: parseOptInt(row[COL.ANIO_DESCANSO]),
      dias_descanso: parseIntVal(row[COL.DIAS_DESCANSO]),
      dias_acumulados: parseIntVal(row[COL.DIAS_ACUMULADOS]),
      estado_descanso: parseOptStr(row[COL.ESTADO_DESCANSO]),
      marca_inicio: parseOptStr(row[COL.MARCA_INICIO]),
      estado_entrega: parseOptStr(row[COL.ESTADO_ENTREGA]),
      fecha_entrega: parseDate(row[COL.FECHA_ENTREGA]),
      centro_salud: parseOptStr(row[COL.CENTRO_SALUD]),
      comentario: parseOptStr(row[COL.COMENTARIO]),
    });
  }

  if (result.length === 0) {
    throw new Error('No se encontraron registros válidos en el archivo. Verifique que las columnas A-W estén correctamente estructuradas.');
  }

  return result;
}

export class DescansoMedicoService {
  static async subirDescansosMedicos(params: {
    buffer: Buffer;
    mes: number;
    anio: number;
    nombre_archivo: string;
  }) {
    const { buffer, mes, anio, nombre_archivo } = params;

    const rows = parseDescansoMedicoFile(buffer);

    const dnis = [...new Set(rows.map(r => r.dni))];
    const empleados = await prisma.empleado.findMany({
      where: { dni: { in: dnis } },
      select: { id: true, dni: true },
    });
    const empleadoMap = new Map(empleados.map(e => [e.dni, e.id]));

    const carga = await prisma.descansoMedicoCarga.create({
      data: {
        mes,
        anio,
        nombre_archivo,
        total_registros: rows.length,
        estado: 'COMPLETADO',
        detalle: {
          createMany: {
            data: rows.map(r => ({
              empleado_id: empleadoMap.get(r.dni) ?? null,
              periodo: r.periodo,
              dni: r.dni,
              apellido_paterno: r.apellido_paterno,
              apellido_materno: r.apellido_materno,
              nombres: r.nombres,
              cargo: r.cargo,
              area: r.area,
              centro_costo: r.centro_costo,
              descripcion_accidente: r.descripcion_accidente,
              tipo_accidente: r.tipo_accidente,
              fecha_inicio_descanso: r.fecha_inicio_descanso,
              fecha_fin_descanso: r.fecha_fin_descanso,
              mes_descanso: r.mes_descanso,
              anio_descanso: r.anio_descanso,
              dias_descanso: r.dias_descanso,
              dias_acumulados: r.dias_acumulados,
              estado_descanso: r.estado_descanso,
              marca_inicio: r.marca_inicio,
              estado_entrega: r.estado_entrega,
              fecha_entrega: r.fecha_entrega,
              centro_salud: r.centro_salud,
              comentario: r.comentario,
            })),
          },
        },
      },
    });

    return { carga_id: carga.id, total_registros: rows.length };
  }

  static async getCargaActual(mes: number, anio: number) {
    return prisma.descansoMedicoCarga.findFirst({
      where: { mes, anio },
      orderBy: { created_at: 'desc' },
      include: {
        detalle: {
          orderBy: [{ apellido_paterno: 'asc' }, { apellido_materno: 'asc' }],
        },
      },
    });
  }

  static async getHistorialCargas(mes: number, anio: number) {
    return prisma.descansoMedicoCarga.findMany({
      where: { mes, anio },
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        mes: true,
        anio: true,
        nombre_archivo: true,
        total_registros: true,
        estado: true,
        created_at: true,
      },
    });
  }

  static async eliminarCarga(id: number) {
    const carga = await prisma.descansoMedicoCarga.findUnique({
      where: { id },
      select: { id: true, nombre_archivo: true },
    });
    if (!carga) throw new Error('Carga no encontrada.');
    await prisma.descansoMedicoCarga.delete({ where: { id } });
    return { eliminado: true, nombre_archivo: carga.nombre_archivo };
  }
}
