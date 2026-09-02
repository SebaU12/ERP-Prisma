import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const dni = '41678446';

  const empleado = await prisma.empleado.findUnique({
    where: { dni },
    select: {
      id: true,
      dni: true,
      apellido_paterno: true,
      apellido_materno: true,
      nombres: true,
      informacion_laboral: { select: { fecha_ingreso: true, estado: true, ubicacion: true } },
      fondos_pension: { select: { tipo_pension: true, afp_nombre: true } },
      salarios: {
        where: { estado: 'VIGENTE' },
        orderBy: [{ fecha_vigencia_desde: 'desc' }, { id: 'desc' }],
        take: 1,
        select: { sueldo_basico: true, asignacion_familiar: true, fecha_vigencia_desde: true },
      },
    },
  });
  console.log('EMPLEADO', JSON.stringify(empleado));

  const rems = await prisma.remuneracionMensual.findMany({
    where: { dni, anio: 2026, mes: { in: [1,2,3,4,5,6,7,8] } },
    orderBy: { mes: 'asc' },
    select: {
      mes: true,
      origen_datos: true,
      total_remun: true,
      neto_pagar: true,
      quinta_categoria: true,
      remun_basico: true,
      asig_familiar: true,
      grati: true,
      bonific_extraord_remun: true,
      afp_total: true,
      total_dscto: true,
    },
  });
  console.log('REMUNERACIONES', JSON.stringify(rems));

  const movs = empleado ? await prisma.movimientoPlanilla.findMany({
    where: { empleado_id: empleado.id, anio: 2026, mes: { in: [1,2,3,4,5,6,7,8] } },
    orderBy: { mes: 'asc' },
    select: { mes: true, quinta_categoria: true, grati: true, horas_extras: true, feriados: true },
  }) : [];
  console.log('MOVIMIENTOS', JSON.stringify(movs));

  const utilidades = await prisma.utilidadesEmpleado.findMany({
    where: { dni },
    select: {
      monto: true,
      periodo: {
        select: { anio_utilidades: true, mes_pago: true, anio_pago: true, fecha_pago: true, estado: true },
      },
    },
  });
  console.log('UTILIDADES', JSON.stringify(utilidades));
}

main().catch(console.error).finally(() => prisma.$disconnect());
