import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const empleados = await prisma.empleado.findMany({
    where: {
      salarios: {
        some: {
          estado: 'VIGENTE',
          sueldo_basico: '4000',
          asignacion_familiar: '113',
        },
      },
    },
    select: {
      dni: true,
      apellido_paterno: true,
      apellido_materno: true,
      nombres: true,
      salarios: {
        where: { estado: 'VIGENTE' },
        orderBy: [{ fecha_vigencia_desde: 'desc' }, { id: 'desc' }],
        take: 1,
        select: { sueldo_basico: true, asignacion_familiar: true },
      },
      remuneraciones_mensuales: {
        where: { anio: 2026, mes: { in: [1,2,3,4,5,6,7,8] } },
        orderBy: { mes: 'asc' },
        select: { mes: true, total_remun: true, neto_pagar: true, quinta_categoria: true },
      },
    },
    take: 5,
  });
  console.log(JSON.stringify(empleados));
}
main().finally(() => prisma.$disconnect());
