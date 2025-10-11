import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
      estado_civil: 'CASADO'
    },
    {
      dni: '8464680',
      apellido_paterno: 'RODRIGUEZ',
      apellido_materno: 'SILVA',
      nombres: 'MIGUEL ANGEL',
      fecha_nacimiento: new Date('1980-07-22'),
      sexo: 'M',
      estado_civil: 'SOLTERO'
    },
    {
      dni: '46978347',
      apellido_paterno: 'MENDOZA',
      apellido_materno: 'TORRES',
      nombres: 'JOSE LUIS',
      fecha_nacimiento: new Date('1978-12-10'),
      sexo: 'M',
      estado_civil: 'CASADO'
    },
    {
      dni: '45742894',
      apellido_paterno: 'FERNANDEZ',
      apellido_materno: 'RAMIREZ',
      nombres: 'PEDRO ANTONIO',
      fecha_nacimiento: new Date('1982-05-18'),
      sexo: 'M',
      estado_civil: 'DIVORCIADO'
    },
    {
      dni: '32487284',
      apellido_paterno: 'VARGAS',
      apellido_materno: 'MORALES',
      nombres: 'RICHARD DANIEL',
      fecha_nacimiento: new Date('1987-11-03'),
      sexo: 'M',
      estado_civil: 'SOLTERO'
    },
    {
      dni: '42641201',
      apellido_paterno: 'CASTILLO',
      apellido_materno: 'HERRERA',
      nombres: 'ALBERTO MANUEL',
      fecha_nacimiento: new Date('1984-09-25'),
      sexo: 'M',
      estado_civil: 'CASADO'
    },
    {
      dni: '45546335',
      apellido_paterno: 'JIMENEZ',
      apellido_materno: 'SANTOS',
      nombres: 'FRANCISCO JAVIER',
      fecha_nacimiento: new Date('1979-04-12'),
      sexo: 'M',
      estado_civil: 'CASADO'
    },
    {
      dni: '42144710',
      apellido_paterno: 'PAREDES',
      apellido_materno: 'GUTIERREZ',
      nombres: 'EDWIN CARLOS',
      fecha_nacimiento: new Date('1986-01-30'),
      sexo: 'M',
      estado_civil: 'SOLTERO'
    },
    {
      dni: '80394103',
      apellido_paterno: 'QUISPE',
      apellido_materno: 'MAMANI',
      nombres: 'WALTER JOSE',
      fecha_nacimiento: new Date('1983-08-14'),
      sexo: 'M',
      estado_civil: 'CASADO'
    },
    {
      dni: '7500624',
      apellido_paterno: 'HUAMAN',
      apellido_materno: 'CONDORI',
      nombres: 'MARIO CESAR',
      fecha_nacimiento: new Date('1981-06-07'),
      sexo: 'M',
      estado_civil: 'DIVORCIADO'
    },
    {
      dni: '41467881',
      apellido_paterno: 'TORRES',
      apellido_materno: 'ESPINOZA',
      nombres: 'ROBERTO CARLOS',
      fecha_nacimiento: new Date('1988-02-20'),
      sexo: 'M',
      estado_civil: 'SOLTERO'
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
        cargo_ocupacion: 'CHOFER DE RESIDUOS SOLIDOS',
        area: 'OPERACIONES',
        ubicacion: 'PUENTE PIEDRA',
        turno: 'DIA',
        fecha_ingreso: new Date('2023-01-15'),
        fecha_ingreso_planilla: new Date('2023-02-01'),
        estado: 'ACTIVO'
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

    await prisma.documentacion.create({
      data: {
        empleado_id: empleado.id,
        f16_ficha_registral: true,
        decl_jurada_domicilio: true,
        copia_dni: new Date('2024-01-15'),
        copia_brevete: ['A II-a', 'A III-C', 'B IIc'][Math.floor(Math.random() * 3)],
        fecha_vencimiento_brevete: new Date('2026-12-31'),
        carnet_sanidad: new Date('2024-06-15'),
        ante_policiales_fecha_emision: new Date('2024-01-10'),
        ante_penales_fecha_emision: new Date('2024-01-10'),
        ante_judiciales_fecha_emision: new Date('2024-01-10'),
        curriculum_vitae: true,
        alta_sunat: true,
        dni_hijos: empleadoData.estado_civil === 'CASADO',
        certificados: 'Certificado de Manejo Defensivo',
        anexo_ii_contrato: true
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

    console.log(`Empleado ${empleadoData.nombres} registrado exitosamente con DNI ${empleadoData.dni}`);
  }

  console.log('Seed de empleados completado exitosamente');
  console.log('DNIs registrados:', empleadosData.map(e => e.dni).join(', '));
}

async function main() {
  try {
    await seedEmployeesForTareo();
  } catch (error) {
    console.error('Error en el seed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
