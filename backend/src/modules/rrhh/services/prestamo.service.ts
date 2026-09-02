import ExcelJS from 'exceljs';
import { prisma } from './prisma';
import type {
  PrestamoInput,
  EmpleadoInfoParaPrestamo,
  PrestamoRow,
  ColumnasMes,
  ListarPrestamosResponse,
  ImportarPrestamosResultado,
} from '../types/prestamo.types';

const MESES_ES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

const IMPORT_SHEET_NAME = 'IMPORTAR';
const IMPORT_FIXED_COUNT = 11;
const IMPORT_HEADERS_FIXED = [
  'ID',
  'DNI / CE',
  'APELLIDOS Y NOMBRES',
  'CONCEPTO DE DESCUENTO',
  'SUB CONCEPTO DE DESCUENTO',
  'C. COSTO',
  'ESTADO',
  'DEUDA TOTAL',
  'NUMERO CUOTAS',
  'FECHA INICIO',
  'OBSERVACIONES',
] as const;

const IMPORT_FIXED_WIDTHS = [10, 12, 38, 28, 30, 20, 14, 14, 14, 14, 30] as const;

type PrestamoCuotaRaw = {
  anio: number;
  mes: number;
  monto: { toNumber(): number };
  origen: string;
};

type PrestamoActivo = Awaited<ReturnType<typeof getPrestamosActivos>>[number];

type PrestamoImportRow = {
  rowNumber: number;
  id: number | null;
  dni: string;
  concepto_descuento: string;
  sub_concepto_descuento: string;
  deuda_total: number;
  numero_cuotas: number;
  fecha_inicio: string;
  observaciones: string | null;
  monthEdits: Map<string, number>; // "ANIO_MES" -> monto
};

type MonthColDef = {
  header: string;
  anio: number;
  mes: number;
};

function getPrestamosActivos(tipoPrestamo?: string) {
  return prisma.prestamo.findMany({
    where: { estado: 'ACTIVO', ...(tipoPrestamo ? { tipo_prestamo: tipoPrestamo } : {}) },
    include: {
      empleado: {
        select: {
          apellido_paterno: true,
          apellido_materno: true,
          nombres: true,
          informacion_laboral: {
            select: { ubicacion: true, estado: true },
          },
        },
      },
      cuotas: {
        orderBy: [{ anio: 'asc' }, { mes: 'asc' }],
      },
    },
    orderBy: { created_at: 'desc' },
  });
}

function normalizeText(value: unknown): string {
  return String(value ?? '').trim();
}

function normalizeDni(value: unknown): string {
  return normalizeText(value).replace(/\s+/g, '');
}

function parsePositiveNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  const normalized = normalizeText(value).replace(/,/g, '');
  return Number(normalized);
}

function parseInteger(value: unknown): number {
  if (typeof value === 'number') return Math.trunc(value);
  return Number.parseInt(normalizeText(value), 10);
}

function formatDateForImport(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().substring(0, 10);
  }
  const raw = normalizeText(value);
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (/^\d{4}-\d{2}$/.test(raw)) return `${raw}-01`;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().substring(0, 10);
}

function isEmptyImportRow(values: unknown[]): boolean {
  return values.every((value) => normalizeText(value) === '');
}

function buildImportRowFromPrestamo(prestamo: PrestamoActivo): (string | number | null)[] {
  const deudaTotal = prestamo.deuda_total.toNumber();
  const apellidosNombres = prestamo.empleado
    ? `${prestamo.empleado.apellido_paterno} ${prestamo.empleado.apellido_materno} ${prestamo.empleado.nombres}`.toUpperCase().trim()
    : prestamo.dni;

  return [
    prestamo.id,
    prestamo.dni,
    apellidosNombres,
    prestamo.concepto_descuento,
    prestamo.sub_concepto_descuento,
    prestamo.empleado?.informacion_laboral?.ubicacion ?? '',
    prestamo.empleado?.informacion_laboral?.estado ?? '',
    deudaTotal,
    prestamo.numero_cuotas,
    prestamo.fecha_inicio.toISOString().substring(0, 10),
    prestamo.observaciones ?? '',
  ];
}

function formatImportSheet(worksheet: ExcelJS.Worksheet, totalCols: number): void {
  const headerRow = worksheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    const isMonth = colNumber > IMPORT_FIXED_COUNT;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: isMonth ? 'FF228B22' : 'FF00529C' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };
  });
  worksheet.getRow(1).height = 40;
  IMPORT_FIXED_WIDTHS.forEach((width, index) => {
    worksheet.getColumn(index + 1).width = width;
  });
  for (let i = IMPORT_FIXED_COUNT + 1; i <= totalCols; i++) {
    worksheet.getColumn(i).width = 13;
  }
  worksheet.views = [{ state: 'frozen', ySplit: 1, xSplit: IMPORT_FIXED_COUNT }];
}

function styleImportDataRow(row: ExcelJS.Row): void {
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };
    if (colNumber === 8) cell.numFmt = '#,##0.00';
    if (colNumber > IMPORT_FIXED_COUNT) {
      cell.numFmt = '#,##0.00';
      cell.alignment = { horizontal: 'right' };
    }
  });
}

function parseImportSheetRow(
  row: ExcelJS.Row,
  monthColDefs: MonthColDef[]
): PrestamoImportRow | null {
  const values = IMPORT_HEADERS_FIXED.map((_, index) => row.getCell(index + 1).value);
  if (isEmptyImportRow(values)) return null;

  const idRaw = normalizeText(values[0]);
  const deudaTotal = parsePositiveNumber(values[7]);
  const numeroCuotas = parseInteger(values[8]);
  const fechaInicio = formatDateForImport(values[9]);

  const monthEdits = new Map<string, number>();
  for (let i = 0; i < monthColDefs.length; i++) {
    const colDef = monthColDefs[i];
    if (!colDef) continue;
    const cell = row.getCell(IMPORT_FIXED_COUNT + 1 + i);
    const rawVal = cell.value;
    if (rawVal !== null && rawVal !== undefined && rawVal !== '') {
      const monto = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/,/g, ''));
      if (!isNaN(monto) && monto > 0) {
        monthEdits.set(`${colDef.anio}_${colDef.mes}`, monto);
      }
    }
  }

  return {
    rowNumber: row.number,
    id: idRaw ? Number.parseInt(idRaw, 10) : null,
    dni: normalizeDni(values[1]),
    concepto_descuento: normalizeText(values[3]),
    sub_concepto_descuento: normalizeText(values[4]),
    deuda_total: deudaTotal,
    numero_cuotas: numeroCuotas,
    fecha_inicio: fechaInicio ?? '',
    observaciones: normalizeText(values[10]) || null,
    monthEdits,
  };
}

function validateImportRows(rows: PrestamoImportRow[]): void {
  const errors: string[] = [];
  const ids = new Set<number>();

  for (const row of rows) {
    if (row.id !== null) {
      if (!Number.isInteger(row.id) || row.id <= 0) {
        errors.push(`Fila ${row.rowNumber}: ID inválido.`);
      } else if (ids.has(row.id)) {
        errors.push(`Fila ${row.rowNumber}: el ID ${row.id} está repetido en el archivo.`);
      } else {
        ids.add(row.id);
      }
    }

    if (!/^\d{7,9}$/.test(row.dni)) {
      errors.push(`Fila ${row.rowNumber}: DNI / CE inválido.`);
    }
    if (!row.concepto_descuento) {
      errors.push(`Fila ${row.rowNumber}: concepto de descuento requerido.`);
    }
    if (!row.sub_concepto_descuento) {
      errors.push(`Fila ${row.rowNumber}: sub concepto de descuento requerido.`);
    }
    if (!Number.isFinite(row.deuda_total) || row.deuda_total <= 0) {
      errors.push(`Fila ${row.rowNumber}: deuda total debe ser mayor a 0.`);
    }
    if (!Number.isInteger(row.numero_cuotas) || row.numero_cuotas < 1) {
      errors.push(`Fila ${row.rowNumber}: número de cuotas debe ser al menos 1.`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.fecha_inicio)) {
      errors.push(`Fila ${row.rowNumber}: fecha inicio inválida. Use YYYY-MM-DD.`);
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.slice(0, 20).join(' '));
  }
}

function addMonths(year: number, month: number, n: number): { year: number; month: number } {
  const totalMonths = (year - 1) * 12 + (month - 1) + n;
  return {
    year: Math.floor(totalMonths / 12) + 1,
    month: (totalMonths % 12) + 1,
  };
}

function monthDiff(aYear: number, aMonth: number, bYear: number, bMonth: number): number {
  return (bYear - aYear) * 12 + (bMonth - aMonth);
}

function computeCuotas(deudaTotal: number, numeroCuotas: number): { cuotaBase: number; ultimaCuota: number } {
  const cuotaBase = Math.round((deudaTotal / numeroCuotas) * 100) / 100;
  const ultimaCuota = Math.round((deudaTotal - cuotaBase * (numeroCuotas - 1)) * 100) / 100;
  return { cuotaBase, ultimaCuota };
}

function generarCuotasData(
  prestamoId: number,
  deudaTotal: number,
  numeroCuotas: number,
  startYear: number,
  startMonth: number
): Array<{ prestamo_id: number; anio: number; mes: number; monto: number; origen: string }> {
  const { cuotaBase, ultimaCuota } = computeCuotas(deudaTotal, numeroCuotas);
  const result = [];
  for (let i = 0; i < numeroCuotas; i++) {
    const { year, month } = addMonths(startYear, startMonth, i);
    result.push({
      prestamo_id: prestamoId,
      anio: year,
      mes: month,
      monto: i === numeroCuotas - 1 ? ultimaCuota : cuotaBase,
      origen: 'AUTO',
    });
  }
  return result;
}

// Recalcula cuotas AUTO distribuyendo el saldo restante tras las MANUAL
function recalcularConManual(
  deudaTotal: number,
  cuotas: Array<{ anio: number; mes: number; monto: number; origen: 'AUTO' | 'MANUAL' }>
): Array<{ anio: number; mes: number; monto: number; origen: 'AUTO' | 'MANUAL' }> {
  const sorted = [...cuotas].sort((a, b) => {
    if (a.anio !== b.anio) return a.anio - b.anio;
    return a.mes - b.mes;
  });

  const totalManual = sorted
    .filter((c) => c.origen === 'MANUAL')
    .reduce((sum, c) => sum + c.monto, 0);
  const autoCount = sorted.filter((c) => c.origen === 'AUTO').length;

  if (autoCount === 0) return sorted;

  const balanceForAuto = Math.round((deudaTotal - totalManual) * 100) / 100;
  const autoBase = Math.round((balanceForAuto / autoCount) * 100) / 100;
  const lastAutoMonto = Math.round((balanceForAuto - autoBase * (autoCount - 1)) * 100) / 100;

  const result: typeof sorted = [];
  let autoSeen = 0;
  for (const cuota of sorted) {
    if (cuota.origen === 'MANUAL') {
      result.push(cuota);
    } else {
      autoSeen++;
      result.push({ ...cuota, monto: autoSeen === autoCount ? lastAutoMonto : autoBase });
    }
  }
  return result;
}

function getEffectiveCuota(
  cuotas: PrestamoCuotaRaw[],
  anio: number,
  mes: number,
  cuotaBase: number,
  ultimaCuota: number,
  cuotaIndex: number,
  numeroCuotas: number
): { monto: number; origen: 'AUTO' | 'MANUAL' } {
  const db = cuotas.find((c) => c.anio === anio && c.mes === mes);
  if (db) return { monto: db.monto.toNumber(), origen: db.origen as 'AUTO' | 'MANUAL' };
  const isLast = cuotaIndex === numeroCuotas - 1;
  return { monto: isLast ? ultimaCuota : cuotaBase, origen: 'AUTO' };
}

function buildPrestamoRow(
  prestamo: PrestamoActivo,
  nowYear: number,
  nowMonth: number,
  columnasMeses: ColumnasMes[]
): PrestamoRow {
  const deudaTotal = prestamo.deuda_total.toNumber();
  const numeroCuotas = prestamo.numero_cuotas;
  const startYear = prestamo.fecha_inicio.getUTCFullYear();
  const startMonth = prestamo.fecha_inicio.getUTCMonth() + 1;
  const { cuotaBase, ultimaCuota } = computeCuotas(deudaTotal, numeroCuotas);

  const elapsed = monthDiff(startYear, startMonth, nowYear, nowMonth);
  const cuotasPagadas = Math.max(0, Math.min(elapsed, numeroCuotas));
  const saldoRestante = Math.max(0, Math.round((deudaTotal - cuotaBase * cuotasPagadas) * 100) / 100);

  const lastCuota = addMonths(startYear, startMonth, numeroCuotas - 1);
  const tieneDeudaSiguienteAnio = lastCuota.year > nowYear;

  const apellidos_nombres = prestamo.empleado
    ? `${prestamo.empleado.apellido_paterno} ${prestamo.empleado.apellido_materno} ${prestamo.empleado.nombres}`.toUpperCase().trim()
    : prestamo.dni;

  const row: PrestamoRow = {
    id: prestamo.id,
    dni: prestamo.dni,
    tipo_prestamo: (prestamo.tipo_prestamo ?? 'FORMAL') as import('../types/prestamo.types').TipoPrestamo,
    apellidos_nombres,
    concepto_descuento: prestamo.concepto_descuento,
    sub_concepto_descuento: prestamo.sub_concepto_descuento,
    centro_costos: prestamo.empleado?.informacion_laboral?.ubicacion ?? '',
    estado_empleado: prestamo.empleado?.informacion_laboral?.estado ?? '',
    deuda_total: deudaTotal,
    saldo_restante: saldoRestante,
    numero_cuotas: numeroCuotas,
    cuota_mensual: cuotaBase,
    fecha_inicio: prestamo.fecha_inicio.toISOString().substring(0, 10),
    estado: prestamo.estado,
    tiene_deuda_siguiente_anio: tieneDeudaSiguienteAnio,
    cuotas_origen: {},
  };

  for (const col of columnasMeses) {
    const cuotaIndex = monthDiff(startYear, startMonth, col.anio, col.mes);
    if (cuotaIndex >= 0 && cuotaIndex < numeroCuotas) {
      const { monto, origen } = getEffectiveCuota(
        prestamo.cuotas,
        col.anio,
        col.mes,
        cuotaBase,
        ultimaCuota,
        cuotaIndex,
        numeroCuotas
      );
      row[col.key] = monto;
      (row.cuotas_origen as Record<string, 'AUTO' | 'MANUAL'>)[col.key] = origen;
    } else {
      row[col.key] = null;
    }
  }

  return row;
}

export class PrestamoService {
  static async buscarEmpleadoPorDni(dni: string): Promise<EmpleadoInfoParaPrestamo | null> {
    const empleado = await prisma.empleado.findUnique({
      where: { dni },
      select: {
        id: true,
        apellido_paterno: true,
        apellido_materno: true,
        nombres: true,
        informacion_laboral: { select: { ubicacion: true, estado: true } },
      },
    });
    if (!empleado) return null;
    return {
      empleado_id: empleado.id,
      apellidos_nombres: `${empleado.apellido_paterno} ${empleado.apellido_materno} ${empleado.nombres}`.toUpperCase().trim(),
      centro_costos: empleado.informacion_laboral?.ubicacion ?? '',
      estado_empleado: empleado.informacion_laboral?.estado ?? '',
    };
  }

  static async listarPrestamos(tipoPrestamo?: string): Promise<ListarPrestamosResponse> {
    const now = new Date();
    const nowYear = now.getFullYear();
    const nowMonth = now.getMonth() + 1;
    const prestamos = await getPrestamosActivos(tipoPrestamo);

    const columnasMeses: ColumnasMes[] = [];
    for (let m = nowMonth; m <= 12; m++) {
      columnasMeses.push({
        key: `mes_${nowYear}_${m}`,
        label: `${MESES_ES[m - 1]} ${nowYear}`,
        mes: m,
        anio: nowYear,
      });
    }

    return {
      prestamos: prestamos.map((p) => buildPrestamoRow(p, nowYear, nowMonth, columnasMeses)),
      anio_actual: nowYear,
      mes_actual: nowMonth,
      columnas_meses: columnasMeses,
    };
  }

  static async crearPrestamo(input: PrestamoInput): Promise<{ id: number }> {
    const empleado = await prisma.empleado.findUnique({
      where: { dni: input.dni },
      select: { id: true },
    });
    const fechaInicio = new Date(input.fecha_inicio + 'T00:00:00Z');
    const startYear = fechaInicio.getUTCFullYear();
    const startMonth = fechaInicio.getUTCMonth() + 1;

    const prestamo = await prisma.$transaction(async (tx) => {
      const created = await tx.prestamo.create({
        data: {
          dni: input.dni,
          empleado_id: empleado?.id ?? null,
          tipo_prestamo: input.tipo_prestamo ?? 'FORMAL',
          concepto_descuento: input.concepto_descuento,
          sub_concepto_descuento: input.sub_concepto_descuento,
          deuda_total: input.deuda_total,
          numero_cuotas: input.numero_cuotas,
          fecha_inicio: fechaInicio,
          observaciones: input.observaciones ?? null,
        },
      });
      await tx.prestamoCuota.createMany({
        data: generarCuotasData(created.id, input.deuda_total, input.numero_cuotas, startYear, startMonth),
      });
      return created;
    });

    return { id: prestamo.id };
  }

  static async actualizarPrestamo(
    id: number,
    input: Partial<Omit<PrestamoInput, 'dni'>>
  ): Promise<void> {
    const data: Record<string, unknown> = {};
    if (input.concepto_descuento !== undefined) data.concepto_descuento = input.concepto_descuento;
    if (input.sub_concepto_descuento !== undefined) data.sub_concepto_descuento = input.sub_concepto_descuento;
    if (input.deuda_total !== undefined) data.deuda_total = input.deuda_total;
    if (input.numero_cuotas !== undefined) data.numero_cuotas = input.numero_cuotas;
    if (input.fecha_inicio !== undefined) data.fecha_inicio = new Date(input.fecha_inicio + 'T00:00:00Z');
    if (input.observaciones !== undefined) data.observaciones = input.observaciones || null;

    const needsRecalc =
      input.deuda_total !== undefined ||
      input.numero_cuotas !== undefined ||
      input.fecha_inicio !== undefined;

    await prisma.$transaction(async (tx) => {
      const updated = await tx.prestamo.update({ where: { id }, data });
      if (!needsRecalc) return;

      const fechaInicio = updated.fecha_inicio;
      const startYear = fechaInicio.getUTCFullYear();
      const startMonth = fechaInicio.getUTCMonth() + 1;
      const deudaTotal = Number(updated.deuda_total);
      const numeroCuotas = updated.numero_cuotas;
      const { cuotaBase, ultimaCuota } = computeCuotas(deudaTotal, numeroCuotas);

      const existingManual = await tx.prestamoCuota.findMany({
        where: { prestamo_id: id, origen: 'MANUAL' },
      });

      await tx.prestamoCuota.deleteMany({ where: { prestamo_id: id } });

      const allMonths: Array<{ anio: number; mes: number; monto: number; origen: 'AUTO' | 'MANUAL' }> = [];
      for (let i = 0; i < numeroCuotas; i++) {
        const { year, month } = addMonths(startYear, startMonth, i);
        const isLast = i === numeroCuotas - 1;
        const autoMonto = isLast ? ultimaCuota : cuotaBase;
        const manual = existingManual.find((m) => m.anio === year && m.mes === month);
        allMonths.push(
          manual
            ? { anio: year, mes: month, monto: Number(manual.monto), origen: 'MANUAL' }
            : { anio: year, mes: month, monto: autoMonto, origen: 'AUTO' }
        );
      }

      const recalculated = recalcularConManual(deudaTotal, allMonths);
      await tx.prestamoCuota.createMany({
        data: recalculated.map((c) => ({ prestamo_id: id, ...c })),
      });
    });
  }

  static async eliminarPrestamo(id: number): Promise<void> {
    await prisma.prestamo.delete({ where: { id } });
  }

  static async generarExcelVista(): Promise<Buffer> {
    const now = new Date();
    const nowYear = now.getFullYear();
    const nowMonth = now.getMonth() + 1;
    const prestamos = await getPrestamosActivos();

    const aniosSet = new Set<number>([nowYear]);
    for (const p of prestamos) {
      const sy = p.fecha_inicio.getUTCFullYear();
      const sm = p.fecha_inicio.getUTCMonth() + 1;
      const last = addMonths(sy, sm, p.numero_cuotas - 1);
      for (let y = sy; y <= last.year; y++) aniosSet.add(y);
    }

    const workbook = new ExcelJS.Workbook();
    const HEADER_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00529C' } };
    const MONTH_FILL: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF228B22' } };
    const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    const fixedHeaders = [
      'APELLIDOS Y NOMBRES', 'DNI / CE', 'CONCEPTO DE DESCUENTO',
      'SUB CONCEPTO DE DESCUENTO', 'C. COSTO', 'ESTADO', 'DEUDA TOTAL', 'SALDO RESTANTE',
    ];

    for (const anio of Array.from(aniosSet).sort()) {
      const columnasMeses: ColumnasMes[] = Array.from({ length: 12 }, (_, i) => ({
        key: `mes_${anio}_${i + 1}`,
        label: MESES_ES[i] as string,
        mes: i + 1,
        anio,
      }));

      const prestamosAnio = prestamos.filter((p) => {
        const sy = p.fecha_inicio.getUTCFullYear();
        const sm = p.fecha_inicio.getUTCMonth() + 1;
        const last = addMonths(sy, sm, p.numero_cuotas - 1);
        return sy <= anio && last.year >= anio;
      });
      if (prestamosAnio.length === 0) continue;

      const ws = workbook.addWorksheet(String(anio));
      const headerRow = ws.addRow([...fixedHeaders, ...MESES_ES]);
      headerRow.eachCell((cell, col) => {
        cell.font = HEADER_FONT;
        cell.fill = col > fixedHeaders.length ? MONTH_FILL : HEADER_FILL;
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      });
      ws.getRow(1).height = 35;
      [40, 12, 30, 40, 25, 12, 14, 14, ...Array(12).fill(13)].forEach((w, i) => { ws.getColumn(i + 1).width = w; });

      for (const p of prestamosAnio) {
        const row = buildPrestamoRow(p, nowYear, nowMonth, columnasMeses);
        const monthVals = columnasMeses.map((col) => {
          const v = row[col.key];
          return typeof v === 'number' && v > 0 ? v : null;
        });
        const dataRow = ws.addRow([
          row.apellidos_nombres, row.dni, row.concepto_descuento, row.sub_concepto_descuento,
          row.centro_costos, row.estado_empleado, row.deuda_total, row.saldo_restante, ...monthVals,
        ]);
        const origenes = row.cuotas_origen as Record<string, 'AUTO' | 'MANUAL'> | undefined;
        dataRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
          if (colNumber > fixedHeaders.length) {
            cell.numFmt = '#,##0.00';
            cell.alignment = { horizontal: 'right' };
            if (cell.value) {
              const colKey = columnasMeses[colNumber - fixedHeaders.length - 1]?.key;
              const isManual = colKey && origenes?.[colKey] === 'MANUAL';
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isManual ? 'FFFFF0AA' : 'FFE8F5E9' } };
            }
          } else if (colNumber >= 7) {
            cell.numFmt = '#,##0.00';
            cell.alignment = { horizontal: 'right' };
          }
        });
      }
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  static async generarPlantillaImportacion(): Promise<Buffer> {
    const now = new Date();
    const nowYear = now.getFullYear();
    const prestamos = await getPrestamosActivos();
    const workbook = new ExcelJS.Workbook();
    const importSheet = workbook.addWorksheet(IMPORT_SHEET_NAME);

    let minYear = nowYear;
    let maxYear = nowYear;
    for (const p of prestamos) {
      const sy = p.fecha_inicio.getUTCFullYear();
      const sm = p.fecha_inicio.getUTCMonth() + 1;
      const last = addMonths(sy, sm, p.numero_cuotas - 1);
      minYear = Math.min(minYear, sy);
      maxYear = Math.max(maxYear, last.year);
    }

    const monthColDefs: MonthColDef[] = [];
    for (let y = minYear; y <= maxYear; y++) {
      for (let m = 1; m <= 12; m++) {
        monthColDefs.push({ header: `${MESES_ES[m - 1]} ${y}`, anio: y, mes: m });
      }
    }

    const totalCols = IMPORT_FIXED_COUNT + monthColDefs.length;
    importSheet.addRow([...IMPORT_HEADERS_FIXED, ...monthColDefs.map((c) => c.header)]);
    formatImportSheet(importSheet, totalCols);

    for (const prestamo of prestamos) {
      const baseRow = buildImportRowFromPrestamo(prestamo);
      const { cuotaBase, ultimaCuota } = computeCuotas(
        prestamo.deuda_total.toNumber(),
        prestamo.numero_cuotas
      );
      const sy = prestamo.fecha_inicio.getUTCFullYear();
      const sm = prestamo.fecha_inicio.getUTCMonth() + 1;
      const nc = prestamo.numero_cuotas;

      const monthValues = monthColDefs.map((col) => {
        const ci = monthDiff(sy, sm, col.anio, col.mes);
        if (ci < 0 || ci >= nc) return null;
        const db = prestamo.cuotas.find((c) => c.anio === col.anio && c.mes === col.mes);
        if (db) return db.monto.toNumber();
        return ci === nc - 1 ? ultimaCuota : cuotaBase;
      });

      const row = importSheet.addRow([...baseRow, ...monthValues]);
      styleImportDataRow(row);

      for (let i = 0; i < monthColDefs.length; i++) {
        const col = monthColDefs[i];
        if (!col) continue;
        const db = prestamo.cuotas.find((c) => c.anio === col.anio && c.mes === col.mes);
        if (db?.origen === 'MANUAL') {
          importSheet.getRow(row.number).getCell(IMPORT_FIXED_COUNT + 1 + i).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFFF0AA' },
          };
        }
      }
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  static async importarExcel(buffer: Buffer): Promise<ImportarPrestamosResultado> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as Parameters<ExcelJS.Workbook['xlsx']['load']>[0]);

    const worksheet = workbook.getWorksheet(IMPORT_SHEET_NAME);
    if (!worksheet) {
      throw new Error(`No se encontró la hoja ${IMPORT_SHEET_NAME}. Use el archivo descargado desde el módulo de préstamos.`);
    }

    // Detectar columnas de mes en el encabezado
    const headerRow = worksheet.getRow(1);
    const monthColDefs: MonthColDef[] = [];
    headerRow.eachCell((cell, colNumber) => {
      if (colNumber <= IMPORT_FIXED_COUNT) return;
      const text = String(cell.value ?? '').trim().toUpperCase();
      const parts = text.split(/\s+/);
      if (parts.length === 2) {
        const monthIdx = MESES_ES.indexOf(parts[0]!);
        const year = Number.parseInt(parts[1]!, 10);
        if (monthIdx >= 0 && !Number.isNaN(year)) {
          monthColDefs.push({ header: text, anio: year, mes: monthIdx + 1 });
        }
      }
    });

    const rows: PrestamoImportRow[] = [];
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const parsed = parseImportSheetRow(row, monthColDefs);
      if (parsed) rows.push(parsed);
    });

    if (rows.length === 0) {
      throw new Error('La hoja IMPORTAR no contiene registros para procesar.');
    }

    validateImportRows(rows);

    const ids = rows.map((r) => r.id).filter((id): id is number => id !== null);
    const existing = ids.length > 0
      ? await prisma.prestamo.findMany({ where: { id: { in: ids } }, select: { id: true } })
      : [];
    const existingIds = new Set(existing.map((e) => e.id));

    for (const row of rows) {
      if (row.id !== null && !existingIds.has(row.id)) {
        throw new Error(`Fila ${row.rowNumber}: no existe un préstamo activo con ID ${row.id}.`);
      }
    }

    const empleados = await prisma.empleado.findMany({
      where: { dni: { in: Array.from(new Set(rows.map((r) => r.dni))) } },
      select: { id: true, dni: true },
    });
    const empleadoIdByDni = new Map(empleados.map((e) => [e.dni, e.id]));

    let creados = 0;
    let actualizados = 0;

    await prisma.$transaction(async (tx) => {
      for (const row of rows) {
        const fechaInicio = new Date(`${row.fecha_inicio}T00:00:00Z`);
        const startYear = fechaInicio.getUTCFullYear();
        const startMonth = fechaInicio.getUTCMonth() + 1;
        const baseData = {
          dni: row.dni,
          empleado_id: empleadoIdByDni.get(row.dni) ?? null,
          concepto_descuento: row.concepto_descuento,
          sub_concepto_descuento: row.sub_concepto_descuento,
          deuda_total: row.deuda_total,
          numero_cuotas: row.numero_cuotas,
          fecha_inicio: fechaInicio,
          observaciones: row.observaciones,
        };

        let prestamoId: number;
        if (row.id !== null) {
          await tx.prestamo.update({ where: { id: row.id }, data: baseData });
          prestamoId = row.id;
          actualizados += 1;
        } else {
          const created = await tx.prestamo.create({ data: baseData });
          prestamoId = created.id;
          creados += 1;
        }

        const deudaTotal = row.deuda_total;
        const numeroCuotas = row.numero_cuotas;
        const { cuotaBase, ultimaCuota } = computeCuotas(deudaTotal, numeroCuotas);

        if (monthColDefs.length > 0) {
          // Preservar MANUAL existentes no sobreescritos en el Excel
          const existingManualMap = row.id !== null
            ? new Map(
                (await tx.prestamoCuota.findMany({ where: { prestamo_id: prestamoId, origen: 'MANUAL' } }))
                  .map((c) => [`${c.anio}_${c.mes}`, Number(c.monto)])
              )
            : new Map<string, number>();

          const allCuotas: Array<{ anio: number; mes: number; monto: number; origen: 'AUTO' | 'MANUAL' }> = [];
          for (let i = 0; i < numeroCuotas; i++) {
            const { year, month } = addMonths(startYear, startMonth, i);
            const key = `${year}_${month}`;
            const isLast = i === numeroCuotas - 1;
            const autoMonto = isLast ? ultimaCuota : cuotaBase;
            const editedMonto = row.monthEdits.get(key);

            if (editedMonto !== undefined && Math.abs(editedMonto - autoMonto) > 0.005) {
              allCuotas.push({ anio: year, mes: month, monto: editedMonto, origen: 'MANUAL' });
            } else if (existingManualMap.has(key) && editedMonto === undefined) {
              allCuotas.push({ anio: year, mes: month, monto: existingManualMap.get(key)!, origen: 'MANUAL' });
            } else {
              allCuotas.push({ anio: year, mes: month, monto: autoMonto, origen: 'AUTO' });
            }
          }

          const recalculated = recalcularConManual(deudaTotal, allCuotas);
          await tx.prestamoCuota.deleteMany({ where: { prestamo_id: prestamoId } });
          await tx.prestamoCuota.createMany({
            data: recalculated.map((c) => ({ prestamo_id: prestamoId, ...c })),
          });
        } else if (row.id === null) {
          await tx.prestamoCuota.createMany({
            data: generarCuotasData(prestamoId, deudaTotal, numeroCuotas, startYear, startMonth),
          });
        }
      }
    });

    return { creados, actualizados, total_procesados: rows.length };
  }
}
