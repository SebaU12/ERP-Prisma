/**
 * Elimina el período de utilidades de un año de pago para pruebas.
 * Los empleados del detalle se borran por CASCADE automáticamente.
 *
 * Uso:
 *   make db-reset-utilidades ANIO=2026
 *   (por defecto elimina anio_pago=2026)
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const anio = parseInt(process.argv[2] ?? '2026', 10);
  if (isNaN(anio)) {
    console.error('Año inválido. Uso: npx tsx scripts/reset-utilidades.ts <anio_pago>');
    process.exit(1);
  }

  const periodo = await prisma.utilidadesPeriodo.findFirst({
    where: { anio_pago: anio },
    select: { id: true, anio_utilidades: true, estado: true, detalle: { select: { id: true } } },
  });

  if (!periodo) {
    console.log(`No existe ningún período de utilidades con anio_pago=${anio}.`);
    return;
  }

  console.log(`Período encontrado:`);
  console.log(`  ID             : ${periodo.id}`);
  console.log(`  Año fiscal     : ${periodo.anio_utilidades}`);
  console.log(`  Año de pago    : ${anio}`);
  console.log(`  Estado actual  : ${periodo.estado}`);
  console.log(`  Empleados      : ${periodo.detalle.length}`);

  // Eliminar — los empleados se borran por CASCADE
  await prisma.utilidadesPeriodo.delete({ where: { id: periodo.id } });

  console.log(`\nPeriodo eliminado correctamente. Puedes volver a subir el Excel.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
