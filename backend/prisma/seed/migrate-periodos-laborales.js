/**
 * Script de migración: poblar periodos_laborales para empleados existentes.
 *
 * Ejecutar UNA SOLA VEZ después de correr la migración del schema:
 *   node prisma/seed/migrate-periodos-laborales.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando migración de periodos_laborales...');

  const empleados = await prisma.empleado.findMany({
    include: {
      informacion_laboral: {
        include: { tipo_empleado: true },
      },
      periodos_laborales: true,
    },
  });

  console.log(`Total de empleados encontrados: ${empleados.length}`);

  let creados = 0;
  let omitidos = 0;
  let errores = 0;

  for (const empleado of empleados) {
    if (!empleado.informacion_laboral) {
      console.warn(`  [OMITIDO] Empleado ${empleado.dni} sin informacion_laboral`);
      omitidos++;
      continue;
    }

    if (empleado.periodos_laborales.length > 0) {
      console.log(`  [OMITIDO] Empleado ${empleado.dni} ya tiene ${empleado.periodos_laborales.length} periodo(s)`);
      omitidos++;
      continue;
    }

    const tipoNombre = empleado.informacion_laboral.tipo_empleado.nombre;
    const tipoEmpleadoPeriodo = tipoNombre !== 'CESADO' ? tipoNombre : null;
    const fechaFin = empleado.informacion_laboral.fecha_ceses ?? null;

    try {
      await prisma.periodoLaboral.create({
        data: {
          empleado_id: empleado.id,
          numero_periodo: 1,
          tipo_periodo: 'INICIAL',
          tipo_empleado: tipoEmpleadoPeriodo,
          fecha_inicio: empleado.informacion_laboral.fecha_ingreso,
          fecha_fin: fechaFin,
        },
      });

      console.log(
        `  [OK] ${empleado.dni} - ${empleado.apellido_paterno} ${empleado.nombres} | tipo: ${tipoNombre} | fecha_fin: ${fechaFin ? fechaFin.toISOString().split('T')[0] : 'activo'}`
      );
      creados++;
    } catch (error) {
      console.error(`  [ERROR] Empleado ${empleado.dni}:`, error.message);
      errores++;
    }
  }

  console.log('\n=== Resumen de migración ===');
  console.log(`  Creados:  ${creados}`);
  console.log(`  Omitidos: ${omitidos}`);
  console.log(`  Errores:  ${errores}`);
  console.log('============================');
}

main()
  .catch((e) => {
    console.error('Error fatal en migración:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
