import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const dnis = ['09599410', '06562913', '44914178'];

  for (const dni of dnis) {
    const rems = await prisma.remuneracionMensual.findMany({
      where: { dni, anio: 2026, mes: { in: [1, 2, 3, 4, 5, 6, 7] } },
      orderBy: { mes: 'asc' },
      select: { mes: true, total_remun: true, neto_pagar: true, quinta_categoria: true },
    });
    console.log('REM', dni, JSON.stringify(rems));
  }

  const empleados = await prisma.empleado.findMany({
    where: { dni: { in: dnis } },
    select: { id: true, dni: true },
  });

  for (const e of empleados) {
    const movs = await prisma.movimientoPlanilla.findMany({
      where: { empleado_id: e.id, anio: 2026, mes: { in: [1, 2, 3, 4, 5, 6, 7] } },
      orderBy: { mes: 'asc' },
      select: { mes: true, quinta_categoria: true },
    });
    console.log('MOV', e.dni, JSON.stringify(movs));
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
