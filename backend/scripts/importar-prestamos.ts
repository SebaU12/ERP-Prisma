/**
 * Importa préstamos desde CSV al ERP.
 *
 * Detecta automáticamente el tipo:
 *   FORMAL    → columna SALDO (préstamo de dinero sin concepto de falta)
 *   POR_FALTA → columna CONCEPTO (siniestro, daño material, papeleta, etc.)
 *
 * Uso:
 *   make import-prestamos FILE=/ruta/al/archivo.csv
 *   npx tsx scripts/importar-prestamos.ts /ruta/al/archivo.csv
 *
 * Lógica de cuotas:
 *   - Meses con valor > 0 en el CSV → MANUAL (cuotas ya programadas)
 *   - Saldo restante luego de diciembre → AUTO distribuido al mismo monto mensual
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient({ log: ['error'] });

// Columnas de meses en el CSV (agosto-diciembre 2026)
const MONTH_COLS: Array<{ names: string[]; num: number }> = [
  { names: ['AGOSTO'], num: 8 },
  { names: ['SEPTIEMBRE', 'SETIEMBRE'], num: 9 },
  { names: ['OCTUBRE'], num: 10 },
  { names: ['NOVIEMBRE'], num: 11 },
  { names: ['DICIEMBRE'], num: 12 },
];
const CSV_YEAR = 2026;

function normalizarDni(raw: string): string {
  const stripped = raw.trim().replace(/^0+/, '');
  if (stripped.length === 7) return '0' + stripped;
  return stripped;
}

function parseNum(s: string | undefined): number {
  if (!s) return 0;
  const n = parseFloat(s.trim().replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
}

function readCsv(filePath: string): { headers: string[]; rows: string[][] } {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  const headers = lines[0]!.split(',').map(h => h.trim().toUpperCase());
  const rows = lines.slice(1).map(l => l.split(',').map(c => c.trim()));
  return { headers, rows };
}

function colVal(headers: string[], row: string[], name: string): string {
  const idx = headers.indexOf(name);
  return idx >= 0 ? (row[idx] ?? '') : '';
}

interface CuotaInput {
  anio: number;
  mes: number;
  monto: number;
  origen: 'MANUAL' | 'AUTO';
}

function buildAutoCuotas(
  saldo: number,
  cuotaMensual: number,
  startAnio: number,
  startMes: number,
): CuotaInput[] {
  if (saldo <= 0.005 || cuotaMensual <= 0) return [];
  const cuotas: CuotaInput[] = [];
  let restante = saldo;
  let anio = startAnio;
  let mes = startMes;
  while (restante > 0.005) {
    const monto = parseFloat(Math.min(restante, cuotaMensual).toFixed(2));
    cuotas.push({ anio, mes, monto, origen: 'AUTO' });
    restante = parseFloat((restante - monto).toFixed(2));
    mes++;
    if (mes > 12) { mes = 1; anio++; }
  }
  return cuotas;
}

interface PrestamoInput {
  dni: string;
  concepto_descuento: string;
  sub_concepto_descuento: string;
  tipo_prestamo: 'FORMAL' | 'POR_FALTA';
  deuda_total: number;
  numero_cuotas: number;
  fecha_inicio: Date;
  observaciones: string;
  cuotas: CuotaInput[];
}

function procesarFila(
  headers: string[],
  row: string[],
  tipo: 'FORMAL' | 'POR_FALTA',
): PrestamoInput | null {
  const rawDni = colVal(headers, row, 'DNI');
  if (!rawDni.trim()) return null;
  const dni = normalizarDni(rawDni);

  let concepto: string;
  let subConcepto: string;
  let saldoRestante: number;
  let observaciones: string;

  if (tipo === 'FORMAL') {
    concepto = 'PRÉSTAMO FORMAL';
    subConcepto = '';
    saldoRestante = parseNum(colVal(headers, row, 'SALDO'));
    observaciones = colVal(headers, row, 'OBSERVACION / CUOTAS');
  } else {
    concepto = colVal(headers, row, 'CONCEPTO') || 'PRÉSTAMO POR FALTA';
    subConcepto = colVal(headers, row, 'SUBCONCEPTO');
    saldoRestante = parseNum(colVal(headers, row, 'SALDO LUEGO DE PROGRAMACION'));
    observaciones = '';
  }

  // Cuotas MANUAL desde columnas de mes
  const manualCuotas: CuotaInput[] = [];
  let primeraNoZero = 0;

  for (const col of MONTH_COLS) {
    let val = 0;
    for (const name of col.names) {
      const v = parseNum(colVal(headers, row, name));
      if (v > 0) { val = v; break; }
    }
    if (val > 0) {
      manualCuotas.push({ anio: CSV_YEAR, mes: col.num, monto: val, origen: 'MANUAL' });
      if (primeraNoZero === 0) primeraNoZero = val;
    }
  }

  // AUTO desde enero 2027 con mismo monto mensual
  const autoCuotas = buildAutoCuotas(saldoRestante, primeraNoZero, 2027, 1);

  const todasCuotas = [...manualCuotas, ...autoCuotas];
  const deuda_total = parseFloat(
    (manualCuotas.reduce((s, c) => s + c.monto, 0) + saldoRestante).toFixed(2),
  );
  const numero_cuotas = todasCuotas.length;

  const primeraCuota = manualCuotas[0];
  const fecha_inicio = primeraCuota
    ? new Date(primeraCuota.anio, primeraCuota.mes - 1, 1)
    : new Date(CSV_YEAR, 7, 1);

  if (numero_cuotas === 0 || deuda_total <= 0) return null;

  return {
    dni,
    concepto_descuento: concepto,
    sub_concepto_descuento: subConcepto,
    tipo_prestamo: tipo,
    deuda_total,
    numero_cuotas,
    fecha_inicio,
    observaciones,
    cuotas: todasCuotas,
  };
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Uso: npx tsx scripts/importar-prestamos.ts <archivo.csv>');
    process.exit(1);
  }
  if (!fs.existsSync(filePath)) {
    console.error(`Archivo no encontrado: ${filePath}`);
    process.exit(1);
  }

  const { headers, rows } = readCsv(filePath);

  const tipo: 'FORMAL' | 'POR_FALTA' = headers.includes('CONCEPTO') ? 'POR_FALTA' : 'FORMAL';
  console.log(`\nTipo detectado: ${tipo}`);
  console.log(`Filas encontradas: ${rows.length}\n`);

  let creados = 0;
  let sinEmpleado = 0;
  let yaExistente = 0;
  let sinCuotas = 0;
  let errores = 0;
  const sinEmpleadoDnis: string[] = [];

  for (const row of rows) {
    if (!row[0]?.trim()) continue;

    const data = procesarFila(headers, row, tipo);
    if (!data) { sinCuotas++; continue; }

    try {
      const empleado = await prisma.empleado.findFirst({
        where: { dni: data.dni },
        select: { id: true },
      });

      if (!empleado) {
        sinEmpleado++;
        sinEmpleadoDnis.push(data.dni);
        continue;
      }

      // Evitar duplicados: mismo tipo + activo
      const existing = await prisma.prestamo.findFirst({
        where: { empleado_id: empleado.id, tipo_prestamo: tipo, estado: 'ACTIVO' },
        select: { id: true },
      });

      if (existing) {
        yaExistente++;
        console.log(`  [SKIP] DNI ${data.dni} ya tiene préstamo ${tipo} activo`);
        continue;
      }

      await prisma.$transaction(async (tx) => {
        const prestamo = await tx.prestamo.create({
          data: {
            empleado_id: empleado.id,
            dni: data.dni,
            concepto_descuento: data.concepto_descuento,
            sub_concepto_descuento: data.sub_concepto_descuento,
            tipo_prestamo: data.tipo_prestamo,
            deuda_total: data.deuda_total,
            numero_cuotas: data.numero_cuotas,
            fecha_inicio: data.fecha_inicio,
            observaciones: data.observaciones || null,
            estado: 'ACTIVO',
          },
        });

        await tx.prestamoCuota.createMany({
          data: data.cuotas.map(c => ({
            prestamo_id: prestamo.id,
            anio: c.anio,
            mes: c.mes,
            monto: c.monto,
            origen: c.origen,
          })),
        });
      });

      creados++;
      const m = data.cuotas.filter(c => c.origen === 'MANUAL').length;
      const a = data.cuotas.filter(c => c.origen === 'AUTO').length;
      console.log(`  [OK] DNI ${data.dni} | S/ ${data.deuda_total.toFixed(2)} | ${m} MANUAL + ${a} AUTO`);

    } catch (err) {
      errores++;
      console.error(`  [ERROR] DNI ${data.dni}:`, err instanceof Error ? err.message : err);
    }
  }

  console.log('\n=== RESULTADO ===');
  console.log(`Creados:        ${creados}`);
  console.log(`Ya existentes:  ${yaExistente}`);
  console.log(`Sin empleado:   ${sinEmpleado}`);
  console.log(`Sin cuotas:     ${sinCuotas}`);
  console.log(`Errores:        ${errores}`);
  if (sinEmpleadoDnis.length > 0) {
    console.log('\nDNIs sin empleado activo en BD:');
    sinEmpleadoDnis.forEach(d => console.log(`  ${d}`));
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
