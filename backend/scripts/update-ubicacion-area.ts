/**
 * Script de actualización masiva de UBICACION y AREA desde datos.csv
 * Uso: npx tsx backend/scripts/update-ubicacion-area.ts
 */

import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CSV_PATH = path.resolve(__dirname, '../../datos.csv');

async function main() {
  const raw = fs.readFileSync(CSV_PATH, 'utf-8');
  const lines = raw.split('\n').filter(Boolean);

  // Saltar cabecera
  const rows = lines.slice(1).map((line) => {
    const [dni, ubicacion, area] = line.split(';');
    return {
      dni: (dni ?? '').trim(),
      ubicacion: (ubicacion ?? '').trim(),
      area: (area ?? '').trim(),
    };
  }).filter((r) => r.dni);

  console.log(`Procesando ${rows.length} registros...`);

  let updated = 0;
  let notFound = 0;
  const notFoundList: string[] = [];

  for (const row of rows) {
    const empleado = await prisma.empleado.findUnique({
      where: { dni: row.dni },
      select: { id: true },
    });

    if (!empleado) {
      notFound++;
      notFoundList.push(row.dni);
      continue;
    }

    await prisma.informacionLaboral.update({
      where: { empleado_id: empleado.id },
      data: {
        ubicacion: row.ubicacion,
        area: row.area,
      },
    });

    updated++;
  }

  console.log(`\nResultado:`);
  console.log(`  Actualizados : ${updated}`);
  console.log(`  No encontrados: ${notFound}`);

  if (notFoundList.length > 0) {
    console.log(`\nDNIs no encontrados en la BD:`);
    notFoundList.forEach((dni) => console.log(`  - ${dni}`));
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
