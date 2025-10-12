const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedTiposEmpleado() {
  console.log('Insertando tipos de empleado...');

  await prisma.tipoEmpleado.createMany({
    data: [
      {
        id: 1,
        nombre: 'OPERATIVO',
        descripcion: 'Personal operativo de campo',
        activo: true
      },
      {
        id: 2,
        nombre: 'ADMINISTRATIVO',
        descripcion: 'Personal administrativo de oficina',
        activo: true
      },
      {
        id: 3,
        nombre: 'CESADO',
        descripcion: 'Personal que ha cesado sus funciones',
        activo: true
      }
    ],
    skipDuplicates: true
  });

  console.log('Tipos de empleado insertados correctamente');
}

async function seedEmployeesForTareo() {
  console.log('Iniciando seed de empleados para tareo...');

  const empleadosData = [
    {
      dni: '44915903',
      apellido_paterno: 'GARCIA',
      apellido_materno: 'LOPEZ',
      nombres: 'CARLOS ALBERTO',
      fecha_nacimiento: new Date('1985-03-15'),
      sexo: 'M',
      estado_civil: 'CASADO',
      banco: 'BANCO DE CREDITO DEL PERU',
      numero_cuenta: '1931234567890',
      cci: '00219300123456789012'
    },
    {
      dni: '8464680',
      apellido_paterno: 'RODRIGUEZ',
      apellido_materno: 'SILVA',
      nombres: 'MIGUEL ANGEL',
      fecha_nacimiento: new Date('1980-07-22'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      banco: 'BBVA',
      numero_cuenta: '0011234567890123',
      cci: '01101100123456789013'
    },
    {
      dni: '46978347',
      apellido_paterno: 'MENDOZA',
      apellido_materno: 'TORRES',
      nombres: 'JOSE LUIS',
      fecha_nacimiento: new Date('1978-12-10'),
      sexo: 'M',
      estado_civil: 'CASADO',
      banco: 'INTERBANK',
      numero_cuenta: '2001234567890',
      cci: '00320300123456789014'
    },
    {
      dni: '45742894',
      apellido_paterno: 'FERNANDEZ',
      apellido_materno: 'RAMIREZ',
      nombres: 'PEDRO ANTONIO',
      fecha_nacimiento: new Date('1982-05-18'),
      sexo: 'M',
      estado_civil: 'DIVORCIADO',
      banco: 'SCOTIABANK',
      numero_cuenta: '7001234567890',
      cci: '00970900123456789015'
    },
    {
      dni: '32487284',
      apellido_paterno: 'VARGAS',
      apellido_materno: 'MORALES',
      nombres: 'RICHARD DANIEL',
      fecha_nacimiento: new Date('1987-11-03'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      banco: 'BANCO DE CREDITO DEL PERU',
      numero_cuenta: '1931234567891',
      cci: '00219300123456789016'
    },
    {
      dni: '42641201',
      apellido_paterno: 'CASTILLO',
      apellido_materno: 'HERRERA',
      nombres: 'ALBERTO MANUEL',
      fecha_nacimiento: new Date('1984-09-25'),
      sexo: 'M',
      estado_civil: 'CASADO',
      banco: 'BBVA',
      numero_cuenta: '0011234567890124',
      cci: '01101100123456789017'
    },
    {
      dni: '45546335',
      apellido_paterno: 'JIMENEZ',
      apellido_materno: 'SANTOS',
      nombres: 'FRANCISCO JAVIER',
      fecha_nacimiento: new Date('1979-04-12'),
      sexo: 'M',
      estado_civil: 'CASADO',
      banco: 'INTERBANK',
      numero_cuenta: '2001234567891',
      cci: '00320300123456789018'
    },
    {
      dni: '42144710',
      apellido_paterno: 'PAREDES',
      apellido_materno: 'GUTIERREZ',
      nombres: 'EDWIN CARLOS',
      fecha_nacimiento: new Date('1986-01-30'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      banco: 'SCOTIABANK',
      numero_cuenta: '7001234567891',
      cci: '00970900123456789019'
    },
    {
      dni: '80394103',
      apellido_paterno: 'QUISPE',
      apellido_materno: 'MAMANI',
      nombres: 'WALTER JOSE',
      fecha_nacimiento: new Date('1983-08-14'),
      sexo: 'M',
      estado_civil: 'CASADO',
      banco: 'BANCO DE CREDITO DEL PERU',
      numero_cuenta: '1931234567892',
      cci: '00219300123456789020'
    },
    {
      dni: '7500624',
      apellido_paterno: 'HUAMAN',
      apellido_materno: 'CONDORI',
      nombres: 'MARIO CESAR',
      fecha_nacimiento: new Date('1981-06-07'),
      sexo: 'M',
      estado_civil: 'DIVORCIADO',
      banco: 'BBVA',
      numero_cuenta: '0011234567890125',
      cci: '01101100123456789021'
    },
    {
      dni: '41467881',
      apellido_paterno: 'TORRES',
      apellido_materno: 'ESPINOZA',
      nombres: 'ROBERTO CARLOS',
      fecha_nacimiento: new Date('1988-02-20'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      banco: 'INTERBANK',
      numero_cuenta: '2001234567892',
      cci: '00320300123456789022'
    }
  ];

  for (const empleadoData of empleadosData) {
    console.log(`Procesando empleado: ${empleadoData.nombres} (${empleadoData.dni})`);
    
    const empleado = await prisma.empleado.create({
      data: {
        dni: empleadoData.dni,
        apellido_paterno: empleadoData.apellido_paterno,
        apellido_materno: empleadoData.apellido_materno,
        nombres: empleadoData.nombres,
        fecha_nacimiento: empleadoData.fecha_nacimiento,
        sexo: empleadoData.sexo,
        nacionalidad: 'PERUANA',
        estado_civil: empleadoData.estado_civil
      }
    });

    await prisma.informacionLaboral.create({
      data: {
        empleado_id: empleado.id,
        tipo_empleado_id: 1,
        cargo_ocupacion: 'CHOFER DE RESIDUOS SOLIDOS',
        area: 'OPERACIONES',
        ubicacion: 'PUENTE PIEDRA',
        turno: 'DIA',
        fecha_ingreso: new Date('2023-01-15'),
        fecha_ingreso_planilla: new Date('2023-02-01'),
        estado: 'ACTIVO',
        cargo_politica_salarial: 'CONDUCTOR OPERATIVO - NIVEL B',
        fecha_ceses: null
      }
    });

    await prisma.contacto.create({
      data: {
        empleado_id: empleado.id,
        direccion: `Av. Principal ${Math.floor(Math.random() * 999) + 100}, Puente Piedra, Lima`,
        telefono_movil: `9${Math.floor(Math.random() * 89999999) + 10000000}`,
        telefono_fijo: null,
        email_personal: `${empleadoData.nombres.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
        email_corporativo: null,
        contacto_emergencia_nombre: 'FAMILIAR DE CONTACTO',
        contacto_emergencia_telefono: `9${Math.floor(Math.random() * 89999999) + 10000000}`,
        contacto_emergencia_relacion: 'ESPOSA'
      }
    });

    const fechaDni = new Date('2024-01-15');
    const fechaCarnetSanidad = new Date('2024-06-15');
    
    await prisma.documentacion.create({
      data: {
        empleado_id: empleado.id,
        f16_ficha_registral: 'X',
        decl_jurada_domicilio: 'X',
        copia_dni: `${fechaDni.getMonth() + 1}/${fechaDni.getDate()}/${fechaDni.getFullYear()}`,
        copia_brevete: ['A II-a', 'A III-C', 'B IIc'][Math.floor(Math.random() * 3)],
        fecha_vencimiento_brevete: new Date('2026-12-31'),
        carnet_sanidad: `${fechaCarnetSanidad.getMonth() + 1}/${fechaCarnetSanidad.getDate()}/${fechaCarnetSanidad.getFullYear()}`,
        ante_policiales_fecha_emision: new Date('2024-01-10'),
        ante_penales_fecha_emision: new Date('2024-01-10'),
        ante_judiciales_fecha_emision: new Date('2024-01-10'),
        curriculum_vitae: 'X',
        alta_sunat: 'X',
        dni_hijos: empleadoData.estado_civil === 'CASADO' ? 'X' : null,
        certificados: 'Certificado de Manejo Defensivo',
        anexo_ii_contrato: 'X'
      }
    });

    await prisma.contrato.create({
      data: {
        empleado_id: empleado.id,
        numero_contrato: 1,
        tipo_contrato: 'PLAZO FIJO',
        fecha_inicio: new Date('2023-01-15'),
        fecha_vencimiento: new Date('2025-01-14'),
        estado: 'VIGENTE',
        observaciones: 'Contrato inicial de trabajo',
        salario_contrato: 1500.00
      }
    });

    await prisma.fondosPension.create({
      data: {
        empleado_id: empleado.id,
        tipo_pension: 'SPP',
        afp_nombre: ['HABITAT', 'INTEGRA', 'PRIMA', 'PROFUTURO'][Math.floor(Math.random() * 4)],
        numero_cuspp: `${empleadoData.dni}001`,
        fecha_afiliacion: new Date('2023-02-01'),
        comision_porcentaje: 1.25,
        seguro_porcentaje: 1.36,
        fondo_tipo: 'TIPO 2',
        aporte_voluntario: 0,
        estado: 'ACTIVO'
      }
    });

    await prisma.salario.create({
      data: {
        empleado_id: empleado.id,
        sueldo_basico: 1500.00,
        asignacion_familiar: empleadoData.estado_civil === 'CASADO' ? 102.50 : 0,
        bonificacion_especial: 0,
        horas_extra_autorizadas: 8,
        tarifa_hora_extra: 12.50,
        bonificacion_movilidad: 150.00,
        bonificacion_alimentacion: 200.00,
        otros_ingresos: 0,
        descuento_tardanzas: 0,
        descuento_faltas: 0,
        prestamos_empresa: 0,
        otros_descuentos: 0,
        fecha_vigencia_desde: new Date('2023-02-01'),
        fecha_vigencia_hasta: null,
        estado: 'VIGENTE'
      }
    });

    const hijosData = empleadoData.estado_civil === 'CASADO' ? {
      rango_0_3: Math.floor(Math.random() * 2),
      rango_3_6: Math.floor(Math.random() * 2),
      rango_6_9: Math.floor(Math.random() * 2),
      rango_9_12: Math.floor(Math.random() * 2)
    } : {
      rango_0_3: 0,
      rango_3_6: 0,
      rango_6_9: 0,
      rango_9_12: 0
    };

    await prisma.informacionHijos.create({
      data: {
        empleado_id: empleado.id,
        rango_0_3: hijosData.rango_0_3,
        rango_3_6: hijosData.rango_3_6,
        rango_6_9: hijosData.rango_6_9,
        rango_9_12: hijosData.rango_9_12,
        total_hijos: hijosData.rango_0_3 + hijosData.rango_3_6 + hijosData.rango_6_9 + hijosData.rango_9_12,
        fecha_actualizacion: new Date(),
        observaciones: null
      }
    });

    await prisma.informacionBancaria.create({
      data: {
        empleado_id: empleado.id,
        banco: empleadoData.banco,
        numero_cuenta: empleadoData.numero_cuenta,
        cci: empleadoData.cci,
        descuento_judicial: null,
        estado: 'ACTIVO'
      }
    });

    console.log(`Empleado ${empleadoData.nombres} registrado exitosamente con DNI ${empleadoData.dni}`);
  }

  console.log('Seed de empleados completado exitosamente');
  console.log('DNIs registrados:', empleadosData.map(e => e.dni).join(', '));
}

async function seedEmpleadosEspecificos() {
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
          tipo_empleado_id: 1,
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
      },
      informacion_bancaria: {
        create: {
          banco: 'BANCO DE CREDITO DEL PERU',
          numero_cuenta: '1931234567893',
          cci: '00219300123456789023',
          descuento_judicial: null,
          estado: 'ACTIVO'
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
          tipo_empleado_id: 1,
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
      },
      informacion_bancaria: {
        create: {
          banco: 'BBVA',
          numero_cuenta: '0011234567890126',
          cci: '01101100123456789024',
          descuento_judicial: null,
          estado: 'ACTIVO'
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
          tipo_empleado_id: 1,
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
      },
      informacion_bancaria: {
        create: {
          banco: 'INTERBANK',
          numero_cuenta: '2001234567893',
          cci: '00320300123456789025',
          descuento_judicial: null,
          estado: 'ACTIVO'
        }
      }
    }
  });

  console.log(`Empleados especificos creados: ${empleado1.id}, ${empleado2.id}, ${empleado3.id}`);
}

async function main() {
  try {
    console.log('Iniciando seed de datos de prueba...');

    console.log('Limpiando datos existentes...');
    await prisma.tareoEmpleado.deleteMany({});
    await prisma.tareo.deleteMany({});
    await prisma.tareoConfiguracion.deleteMany({});
    await prisma.informacionBancaria.deleteMany({});
    await prisma.informacionHijos.deleteMany({});
    await prisma.salario.deleteMany({});
    await prisma.fondosPension.deleteMany({});
    await prisma.contrato.deleteMany({});
    await prisma.contacto.deleteMany({});
    await prisma.documentacion.deleteMany({});
    await prisma.informacionLaboral.deleteMany({});
    await prisma.empleado.deleteMany({});

    await seedTiposEmpleado();
    await seedEmployeesForTareo();
    await seedEmpleadosEspecificos();

    console.log('Seed completado exitosamente!');
  } catch (error) {
    console.error('Error en el seed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  });