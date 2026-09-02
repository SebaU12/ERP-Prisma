import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const empleado = await prisma.empleado.findUnique({
    where: { dni: '41678446' },
    select: { id: true, informacion_laboral: { select: { id: true, fecha_ingreso: true } } },
  });
  if (!empleado?.informacion_laboral?.id) throw new Error('Empleado o información laboral no encontrado');
  const updated = await prisma.informacionLaboral.update({
    where: { id: empleado.informacion_laboral.id },
    data: { fecha_ingreso: new Date('2026-01-01T00:00:00.000Z') },
    select: { empleado_id: true, fecha_ingreso: true },
  });
  console.log(JSON.stringify(updated));
}
main().catch(console.error).finally(() => prisma.$disconnect());
