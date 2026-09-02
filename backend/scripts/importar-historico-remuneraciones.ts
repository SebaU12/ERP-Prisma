import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

const MONTHS = [
  { num: 1, remun: 'Total Remun Enero', neto: 'Neto a Pagar Enero', quinta: 'ENERO' },
  { num: 2, remun: 'Total Remun Febrero', neto: 'Neto a Pagar Febrero', quinta: 'FEBRERO' },
  { num: 3, remun: 'Total Remun Marzo', neto: 'Neto a Pagar Marzo', quinta: 'MARZO' },
  { num: 4, remun: 'Total Remun Abril', neto: 'Neto a Pagar Abril', quinta: 'ABRIL' },
  { num: 5, remun: 'Total Remun Mayo', neto: 'Neto a Pagar Mayo', quinta: 'MAYO' },
  { num: 6, remun: 'Total Remun Junio', neto: 'Neto a Pagar Junio', quinta: 'JUNIO' },
  { num: 7, remun: 'Total Remun Julio', neto: 'Neto a Pagar Julio', quinta: 'JULIO' },
] as const;

function normalizeDni(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 7) return `0${digits}`;
  return digits;
}

function parseNum(raw: unknown): number | null {
  const value = String(raw ?? '').trim().replace(/,/g, '');
  if (!value) return null;
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function readCommaCsv(filePath: string): Array<Record<string, string>> {
  const content = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const headers = lines[0]!.split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(',');
    return Object.fromEntries(headers.map((h, i) => [h, (cells[i] ?? '').trim()]));
  });
}

function readSemicolonCsvFromHeaderRow(filePath: string, headerRowIndex: number): Array<Record<string, string>> {
  const content = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const headers = lines[headerRowIndex]!.split(';').map((h) => h.trim());
  return lines.slice(headerRowIndex + 1).map((line) => {
    const cells = line.split(';');
    return Object.fromEntries(headers.map((h, i) => [h, (cells[i] ?? '').trim()]));
  });
}

async function main() {
  const remunPath = process.argv[2];
  const quintasPath = process.argv[3];

  if (!remunPath || !quintasPath) {
    console.error('Uso: npx tsx scripts/importar-historico-remuneraciones.ts <remuneraciones.csv> <quintas.csv>');
    process.exit(1);
  }

  const remuneraciones = readCommaCsv(remunPath);
  const quintas = readSemicolonCsvFromHeaderRow(quintasPath, 3);

  const quintasPorDni = new Map<string, Record<string, string>>();
  for (const row of quintas) {
    const dni = normalizeDni(row['DNI']);
    if (!dni) continue;
    quintasPorDni.set(dni, row);
  }

  const dnis = Array.from(new Set(remuneraciones.map((row) => normalizeDni(row['DNI']))).values()).filter(Boolean);
  const empleados = await prisma.empleado.findMany({
    where: { dni: { in: dnis } },
    select: {
      id: true,
      dni: true,
      apellido_paterno: true,
      apellido_materno: true,
      nombres: true,
      fondos_pension: { select: { tipo_pension: true } },
    },
  });
  const empleadosPorDni = new Map(empleados.map((e) => [e.dni, e]));

  let empleadosEncontrados = 0;
  let sinEmpleado = 0;
  let remuneracionesCreadas = 0;
  let remuneracionesActualizadas = 0;
  let movimientosCreados = 0;
  let movimientosActualizados = 0;
  const dnisSinEmpleado: string[] = [];

  for (const row of remuneraciones) {
    const dni = normalizeDni(row['DNI']);
    if (!dni) continue;

    const empleado = empleadosPorDni.get(dni);
    if (!empleado) {
      sinEmpleado += 1;
      dnisSinEmpleado.push(dni);
      continue;
    }

    empleadosEncontrados += 1;
    const quintaRow = quintasPorDni.get(dni);

    for (const month of MONTHS) {
      const totalRemun = parseNum(row[month.remun]);
      const netoPagar = parseNum(row[month.neto]);
      const quintaCategoria = parseNum(quintaRow?.[month.quinta]) ?? 0;

      if (totalRemun === null && netoPagar === null && quintaCategoria === 0) {
        continue;
      }

      const existingRem = await prisma.remuneracionMensual.findUnique({
        where: {
          dni_mes_anio: {
            dni,
            mes: month.num,
            anio: 2026,
          },
        },
      });

      if (existingRem) {
        await prisma.remuneracionMensual.update({
          where: { id: existingRem.id },
          data: {
            empleado_id: empleado.id,
            apellido_paterno: existingRem.apellido_paterno || empleado.apellido_paterno,
            apellido_materno: existingRem.apellido_materno || empleado.apellido_materno,
            nombres: existingRem.nombres || empleado.nombres,
            apellidos_nombres: existingRem.apellidos_nombres || `${empleado.apellido_paterno} ${empleado.apellido_materno} ${empleado.nombres}`,
            tipo_pension: existingRem.tipo_pension || empleado.fondos_pension?.tipo_pension || null,
            total_remun: totalRemun ?? existingRem.total_remun,
            neto_pagar: netoPagar ?? existingRem.neto_pagar,
            quinta_categoria: quintaCategoria,
            origen_datos: 'IMPORTADO_HISTORICO',
          },
        });
        remuneracionesActualizadas += 1;
      } else {
        await prisma.remuneracionMensual.create({
          data: {
            empleado_id: empleado.id,
            dni,
            apellido_paterno: empleado.apellido_paterno,
            apellido_materno: empleado.apellido_materno,
            nombres: empleado.nombres,
            apellidos_nombres: `${empleado.apellido_paterno} ${empleado.apellido_materno} ${empleado.nombres}`,
            tipo_pension: empleado.fondos_pension?.tipo_pension || null,
            mes: month.num,
            anio: 2026,
            total_remun: totalRemun ?? 0,
            neto_pagar: netoPagar ?? 0,
            quinta_categoria: quintaCategoria,
            origen_datos: 'IMPORTADO_HISTORICO',
          },
        });
        remuneracionesCreadas += 1;
      }

      const existingMov = await prisma.movimientoPlanilla.findUnique({
        where: {
          empleado_id_mes_anio: {
            empleado_id: empleado.id,
            mes: month.num,
            anio: 2026,
          },
        },
      });

      if (existingMov) {
        await prisma.movimientoPlanilla.update({
          where: { id: existingMov.id },
          data: { quinta_categoria: quintaCategoria },
        });
        movimientosActualizados += 1;
      } else {
        await prisma.movimientoPlanilla.create({
          data: {
            empleado_id: empleado.id,
            mes: month.num,
            anio: 2026,
            quinta_categoria: quintaCategoria,
          },
        });
        movimientosCreados += 1;
      }
    }
  }

  console.log('=== VALIDACION / IMPORT HISTORICO ===');
  console.log(`Empleados encontrados en BD: ${empleadosEncontrados}`);
  console.log(`Filas sin empleado en BD: ${sinEmpleado}`);
  console.log(`Remuneraciones creadas: ${remuneracionesCreadas}`);
  console.log(`Remuneraciones actualizadas: ${remuneracionesActualizadas}`);
  console.log(`Movimientos creados: ${movimientosCreados}`);
  console.log(`Movimientos actualizados: ${movimientosActualizados}`);

  if (dnisSinEmpleado.length > 0) {
    console.log('\nDNIs sin empleado en BD:');
    for (const dni of dnisSinEmpleado.slice(0, 50)) {
      console.log(`- ${dni}`);
    }
    if (dnisSinEmpleado.length > 50) {
      console.log(`... y ${dnisSinEmpleado.length - 50} mas`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
}).finally(() => prisma.$disconnect());
