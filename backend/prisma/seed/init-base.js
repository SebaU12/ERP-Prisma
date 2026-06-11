'use strict';

/**
 * Inserta solo los datos base necesarios para el sistema:
 *   - tipos_empleado (OPERATIVO, ADMINISTRATIVO, CESADO)
 *   - payroll_config (tasas legales SNP/ESSALUD)
 *   - afp_tasas (HABITAT, INTEGRA, PROFUTURO, PRIMA)
 *
 * No inserta empleados de prueba.
 * Es idempotente: usa skipDuplicates, se puede ejecutar múltiples veces.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Insertando datos base...');

  await prisma.tipoEmpleado.createMany({
    data: [
      { id: 1, nombre: 'OPERATIVO',      descripcion: 'Personal operativo de campo',          activo: true },
      { id: 2, nombre: 'ADMINISTRATIVO', descripcion: 'Personal administrativo de oficina',   activo: true },
      { id: 3, nombre: 'CESADO',         descripcion: 'Personal que ha cesado sus funciones', activo: true },
    ],
    skipDuplicates: true,
  });
  console.log('  [OK] tipos_empleado');

  await prisma.payrollConfig.createMany({
    data: [
      {
        nombre: 'Config Legal Base',
        tasas_legales: {
          snp_onp: 0.13,
          essalud: 0.09,
          bonificacion_gratificacion: 0.09,
        },
        vigente_desde: new Date('2025-01-01'),
        vigente_hasta: null,
      },
    ],
    skipDuplicates: true,
  });
  console.log('  [OK] payroll_config');

  await prisma.afpTasa.createMany({
    data: [
      { afp_nombre: 'HABITAT',   fp: 0.10, seguro: 0.0137, comision_ra: 0.0147, comision_mixta: 0.0, vigencia_desde: new Date('2025-01-01') },
      { afp_nombre: 'INTEGRA',   fp: 0.10, seguro: 0.0137, comision_ra: 0.0155, comision_mixta: 0.0, vigencia_desde: new Date('2025-01-01') },
      { afp_nombre: 'PROFUTURO', fp: 0.10, seguro: 0.0137, comision_ra: 0.0169, comision_mixta: 0.0, vigencia_desde: new Date('2025-01-01') },
      { afp_nombre: 'PRIMA',     fp: 0.10, seguro: 0.0137, comision_ra: 0.0160, comision_mixta: 0.0, vigencia_desde: new Date('2025-01-01') },
    ],
    skipDuplicates: true,
  });
  console.log('  [OK] afp_tasas');

  console.log('\nDatos base listos. Ahora ejecuta: make db-import FILE=/ruta/excel.xlsx');
}

main()
  .catch(err => { console.error('Error:', err.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
