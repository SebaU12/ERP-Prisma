const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed de datos de prueba...');

  console.log('Limpiando datos existentes...');
  await prisma.tareoEmpleado.deleteMany({});
  await prisma.tareo.deleteMany({});
  await prisma.tareoConfiguracion.deleteMany({});
  await prisma.informacionHijos.deleteMany({});
  await prisma.salario.deleteMany({});
  await prisma.fondosPension.deleteMany({});
  await prisma.contrato.deleteMany({});
  await prisma.contacto.deleteMany({});
  await prisma.documentacion.deleteMany({});
  await prisma.informacionLaboral.deleteMany({});
  await prisma.empleado.deleteMany({});

  console.log('Creando empleados operativos...');

  const empleado1 = await prisma.empleado.create({
    data: {
      dni: '16801286',
      apellido_paterno: 'GONZALES',
      apellido_materno: 'FARRO',
      nombres: 'CESAR',
      fecha_nacimiento: new Date('1976-02-07'),
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estado_civil: 'SOLTERO',
      informacion_laboral: {
        create: {
          cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
          area: 'OPERACIONES',
          ubicacion: 'SEDAPAL',
          turno: '',
          fecha_ingreso: new Date('2012-02-07'),
          fecha_ingreso_planilla: new Date('2012-07-02'),
          estado: 'PLANILLA',
          cargo_politica_salarial: null,
          fecha_ceses: null
        }
      },
      contacto: {
        create: {
          direccion: 'URB. LAS MORERAS AV.LA PAZ LA PERLA-CALLAO',
          telefono_movil: '999437970',
          telefono_fijo: null,
          email_personal: null,
          email_corporativo: null,
          contacto_emergencia_nombre: null,
          contacto_emergencia_telefono: null,
          contacto_emergencia_relacion: null
        }
      },
      documentacion: {
        create: {
          f16_ficha_registral: 'X',
          decl_jurada_domicilio: 'X',
          copia_dni: '02/11/2028',
          copia_brevete: 'A III-C',
          fecha_vencimiento_brevete: new Date('2027-02-23'),
          carnet_sanidad: '14/07/2024',
          ante_policiales_fecha_emision: new Date('2016-04-05'),
          ante_penales_fecha_emision: new Date('2016-10-06'),
          ante_judiciales_fecha_emision: null,
          curriculum_vitae: 'X',
          alta_sunat: 'X',
          dni_hijos: 'X',
          certificados: '-',
          anexo_ii_contrato: 'X'
        }
      },
      contratos: {
        create: {
          numero_contrato: 1,
          tipo_contrato: 'INDETERMINADO',
          fecha_inicio: new Date('2012-07-02'),
          fecha_vencimiento: null,
          estado: 'VIGENTE',
          observaciones: '',
          motivo_renovacion: null,
          salario_contrato: null
        }
      },
      informacion_hijos: {
        create: {
          rango_0_3: 1,
          rango_3_6: 0,
          rango_6_9: 0,
          rango_9_12: 0,
          total_hijos: 1,
          fecha_actualizacion: new Date(),
          observaciones: null
        }
      }
    }
  });

  console.log('Creando empleado cesado (EXTERNO)...');

  const empleado2 = await prisma.empleado.create({
    data: {
      dni: '76575417',
      apellido_paterno: 'VASQUEZ',
      apellido_materno: 'GAMA',
      nombres: 'JEAN FRANCI',
      fecha_nacimiento: new Date('1995-11-05'),
      sexo: null,
      nacionalidad: null,
      estado_civil: null,
      informacion_laboral: {
        create: {
          cargo_ocupacion: 'AYUDANTE',
          area: 'OPERACIONES',
          ubicacion: 'MDLO',
          turno: null,
          fecha_ingreso: new Date('2016-04-01'),
          fecha_ingreso_planilla: null,
          estado: 'EXTERNO',
          cargo_politica_salarial: null,
          fecha_ceses: null
        }
      },
      contacto: {
        create: {
          direccion: 'MARQUEZ MZ 50 C LOTE 15- CALLAO',
          telefono_movil: null,
          telefono_fijo: null,
          email_personal: null,
          email_corporativo: null,
          contacto_emergencia_nombre: null,
          contacto_emergencia_telefono: null,
          contacto_emergencia_relacion: null
        }
      },
      documentacion: {
        create: {
          f16_ficha_registral: null,
          decl_jurada_domicilio: null,
          copia_dni: null,
          copia_brevete: null,
          fecha_vencimiento_brevete: new Date('2021-06-17'),
          carnet_sanidad: null,
          ante_policiales_fecha_emision: null,
          ante_penales_fecha_emision: null,
          ante_judiciales_fecha_emision: null,
          curriculum_vitae: null,
          alta_sunat: null,
          dni_hijos: null,
          certificados: null,
          anexo_ii_contrato: null
        }
      }
    }
  });

  console.log('Creando empleado cesado (PLANILLA)...');

  const empleado3 = await prisma.empleado.create({
    data: {
      dni: '25458443',
      apellido_paterno: 'URIOL',
      apellido_materno: 'FAJARDO',
      nombres: 'ANIBAL RAFAEL',
      fecha_nacimiento: new Date('1966-09-07'),
      sexo: null,
      nacionalidad: 'PERUANA',
      estado_civil: 'SOLTERO',
      informacion_laboral: {
        create: {
          cargo_ocupacion: 'CHOFER',
          area: 'OPERACIONES',
          ubicacion: 'VENTANILLA',
          turno: null,
          fecha_ingreso: new Date('2020-07-12'),
          fecha_ingreso_planilla: new Date('2020-08-20'),
          estado: 'PLANILLA',
          cargo_politica_salarial: 'Por Necedidad de Mercado',
          fecha_ceses: new Date('2020-08-31')
        }
      },
      contacto: {
        create: {
          direccion: 'URB. ALBINO HERRERA MZ. O-1 LT. 7 -CALLAO-CALLAO',
          telefono_movil: null,
          telefono_fijo: null,
          email_personal: null,
          email_corporativo: null,
          contacto_emergencia_nombre: null,
          contacto_emergencia_telefono: null,
          contacto_emergencia_relacion: null
        }
      },
      documentacion: {
        create: {
          f16_ficha_registral: 'FALTA',
          decl_jurada_domicilio: 'FALTA',
          copia_dni: 'FALTA',
          copia_brevete: 'FALTA',
          fecha_vencimiento_brevete: null,
          carnet_sanidad: 'FALTA',
          ante_policiales_fecha_emision: null,
          ante_penales_fecha_emision: null,
          ante_judiciales_fecha_emision: null,
          curriculum_vitae: 'FALTA',
          alta_sunat: 'X',
          dni_hijos: 'X',
          certificados: null,
          anexo_ii_contrato: null
        }
      }
    }
  });

  console.log('Seed completado exitosamente!');
  console.log(`Empleados creados: ${empleado1.id}, ${empleado2.id}, ${empleado3.id}`);
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
