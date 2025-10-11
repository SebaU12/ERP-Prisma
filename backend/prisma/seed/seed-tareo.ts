import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed con datos de empleados para tareos...');

  // Limpiar datos existentes (orden importante por las relaciones)
  await prisma.tareoEmpleado.deleteMany();
  await prisma.tareo.deleteMany();
  await prisma.tareoConfiguracion.deleteMany();
  await prisma.informacionHijos.deleteMany();
  await prisma.salario.deleteMany();
  await prisma.fondosPension.deleteMany();
  await prisma.contacto.deleteMany();
  await prisma.documentacion.deleteMany();
  await prisma.contrato.deleteMany();
  await prisma.informacionLaboral.deleteMany();
  await prisma.empleado.deleteMany();

  console.log('🗑️  Base de datos limpia');

  // Empleados base existentes + empleados de Puente Piedra para tareos
  const empleadosData = [
    // Empleado de referencia original
    {
      dni: '16801286',
      apellidoPaterno: 'GONZALES',
      apellidoMaterno: 'FARRO',
      nombres: 'CESAR',
      fechaNacimiento: '1976-02-07',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'SOLTERO',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      cargoOcupacion: 'CHOFER DE RESIDUOS INDUSTRIALES'
    },
    
    // Empleados para Puente Piedra Turno Dia
    {
      dni: '20154789',
      apellidoPaterno: 'RAMIREZ',
      apellidoMaterno: 'LOPEZ',
      nombres: 'JOSE ANTONIO',
      fechaNacimiento: '1985-05-15',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'CASADO',
      area: 'OPERACIONES',
      ubicacion: 'PUENTE PIEDRA',
      cargoOcupacion: 'OPERARIO DE LIMPIEZA'
    },
    {
      dni: '44556677',
      apellidoPaterno: 'SILVA',
      apellidoMaterno: 'TORRES',
      nombres: 'MARIA ELENA',
      fechaNacimiento: '1990-08-22',
      sexo: 'F',
      nacionalidad: 'PERUANA',
      estadoCivil: 'SOLTERA',
      area: 'OPERACIONES',
      ubicacion: 'PUENTE PIEDRA',
      cargoOcupacion: 'SUPERVISORA DE TURNO'
    },
    {
      dni: '33445566',
      apellidoPaterno: 'MARTINEZ',
      apellidoMaterno: 'QUISPE',
      nombres: 'CARLOS EDUARDO',
      fechaNacimiento: '1982-11-30',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'CASADO',
      area: 'OPERACIONES',
      ubicacion: 'PUENTE PIEDRA',
      cargoOcupacion: 'CHOFER DE COMPACTADORA'
    },
    {
      dni: '77889900',
      apellidoPaterno: 'FLORES',
      apellidoMaterno: 'GARCIA',
      nombres: 'LUIS MIGUEL',
      fechaNacimiento: '1988-03-14',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'SOLTERO',
      area: 'OPERACIONES',
      ubicacion: 'PUENTE PIEDRA',
      cargoOcupacion: 'OPERARIO DE BARRIDO'
    },
    {
      dni: '55667788',
      apellidoPaterno: 'MENDOZA',
      apellidoMaterno: 'RAMOS',
      nombres: 'PEDRO JOSE',
      fechaNacimiento: '1983-07-08',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'DIVORCIADO',
      area: 'OPERACIONES',
      ubicacion: 'PUENTE PIEDRA',
      cargoOcupacion: 'CHOFER DE VOLQUETE'
    },
    
    // Empleados para otras ubicaciones (Base San Antonio, Breña)
    {
      dni: '12345678',
      apellidoPaterno: 'GARCIA',
      apellidoMaterno: 'RODRIGUEZ',
      nombres: 'JUAN CARLOS',
      fechaNacimiento: '1985-03-10',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'CASADO',
      area: 'OPERACIONES',
      ubicacion: 'BASE SAN ANTONIO',
      cargoOcupacion: 'SUPERVISOR DE OPERACIONES'
    },
    {
      dni: '87654321',
      apellidoPaterno: 'RODRIGUEZ',
      apellidoMaterno: 'FERNANDEZ',
      nombres: 'MARIA FERNANDA',
      fechaNacimiento: '1992-07-18',
      sexo: 'F',
      nacionalidad: 'PERUANA',
      estadoCivil: 'SOLTERA',
      area: 'OPERACIONES',
      ubicacion: 'BREÑA',
      cargoOcupacion: 'COORDINADORA DE ZONA'
    },
    {
      dni: '11223344',
      apellidoPaterno: 'MENDOZA',
      apellidoMaterno: 'CASTRO',
      nombres: 'CARLOS ALBERTO',
      fechaNacimiento: '1980-12-02',
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estadoCivil: 'DIVORCIADO',
      area: 'OPERACIONES',
      ubicacion: 'BASE SAN ANTONIO',
      cargoOcupacion: 'JEFE DE TURNO'
    }
  ];

  // Crear empleados
  const empleados = [];
  for (const emp of empleadosData) {
    const empleado = await prisma.empleado.create({
      data: {
        dni: emp.dni,
        apellido_paterno: emp.apellidoPaterno,
        apellido_materno: emp.apellidoMaterno,
        nombres: emp.nombres,
        fecha_nacimiento: new Date(emp.fechaNacimiento),
        sexo: emp.sexo,
        nacionalidad: emp.nacionalidad,
        estado_civil: emp.estadoCivil
      }
    });
    empleados.push({ ...empleado, ubicacion: emp.ubicacion, area: emp.area, cargo: emp.cargoOcupacion });
  }

  console.log(`✅ ${empleados.length} empleados creados`);

  // Crear información laboral para cada empleado
  for (const emp of empleados) {
    await prisma.informacionLaboral.create({
      data: {
        empleado_id: emp.id,
        cargo_ocupacion: emp.cargo,
        area: emp.area,
        ubicacion: emp.ubicacion,
        turno: emp.ubicacion === 'PUENTE PIEDRA' ? 'DIA' : null,
        fecha_ingreso: new Date('2020-01-15'),
        fecha_ingreso_planilla: new Date('2020-01-15'),
        estado: emp.ubicacion === 'SEDAPAL' ? 'PLANILLA' : 'ACTIVO'
      }
    });

    // Crear contacto
    await prisma.contacto.create({
      data: {
        empleado_id: emp.id,
        direccion: `URB. EJEMPLO ${emp.apellido_paterno} - LIMA`,
        telefono_movil: `99${Math.floor(Math.random() * 9000000) + 1000000}`,
        email_corporativo: `${emp.nombres.toLowerCase().replace(/\s+/g, '.')}.${emp.apellido_paterno.toLowerCase()}@prisma.com`
      }
    });

    // Crear documentación
    await prisma.documentacion.create({
      data: {
        empleado_id: emp.id,
        f16_ficha_registral: true,
        decl_jurada_domicilio: true,
        copia_dni: new Date('2024-01-15'),
        copia_brevete: Math.random() > 0.5 ? 'A III-C' : null,
        fecha_vencimiento_brevete: Math.random() > 0.5 ? new Date('2027-12-31') : null,
        carnet_sanidad: new Date('2024-07-15'),
        ante_policiales_fecha_emision: new Date('2023-05-10'),
        ante_penales_fecha_emision: new Date('2023-06-10'),
        curriculum_vitae: true,
        alta_sunat: true,
        dni_hijos: Math.random() > 0.7,
        certificados: Math.random() > 0.8 ? 'Certificados de Capacitación' : '-',
        anexo_ii_contrato: true
      }
    });

    // Crear contrato
    await prisma.contrato.create({
      data: {
        empleado_id: emp.id,
        numero_contrato: 1,
        tipo_contrato: Math.random() > 0.3 ? 'INDETERMINADO' : 'PLAZO FIJO',
        fecha_inicio: new Date('2020-01-15'),
        fecha_vencimiento: Math.random() > 0.3 ? null : new Date('2025-12-31'),
        estado: 'VIGENTE',
        observaciones: null,
        salario_contrato: 1200 + Math.floor(Math.random() * 800)
      }
    });

    // Crear información de hijos (aleatorio)
    const tieneHijos = Math.random() > 0.4;
    if (tieneHijos) {
      const rango03 = Math.floor(Math.random() * 2);
      const rango36 = Math.floor(Math.random() * 2);
      const rango69 = Math.floor(Math.random() * 2);
      const rango912 = Math.floor(Math.random() * 2);
      
      await prisma.informacionHijos.create({
        data: {
          empleado_id: emp.id,
          rango_0_3: rango03,
          rango_3_6: rango36,
          rango_6_9: rango69,
          rango_9_12: rango912,
          total_hijos: rango03 + rango36 + rango69 + rango912
        }
      });
    } else {
      await prisma.informacionHijos.create({
        data: {
          empleado_id: emp.id,
          rango_0_3: 0,
          rango_3_6: 0,
          rango_6_9: 0,
          rango_9_12: 0,
          total_hijos: 0
        }
      });
    }
  }

  console.log('✅ Información complementaria de empleados creada');

  // Crear configuración de tareos para testing
  const configuracion = await prisma.tareoConfiguracion.create({
    data: {
      drive_folder_id: '1BxC8kL9mN2oP3qR4sT5uV6wX7yZ8aB9c', // ID de ejemplo, debe reemplazarse por el real
      patron_archivo: '.*\\.(xlsx|XLSX)$',
      activo: true
    }
  });

  console.log(`✅ Configuración de tareo creada con ID: ${configuracion.id}`);

  // Crear tareo de ejemplo para Puente Piedra
  const tareoEjemplo = await prisma.tareo.create({
    data: {
      mes_anio: '2025-08',
      ubicacion: 'PUENTE PIEDRA',
      turno: 'DIA',
      nombre_archivo: 'Puente Piedra Turno Dia Agosto 2025.xlsx',
      archivo_drive_url: 'https://drive.google.com/file/d/ejemplo123/view',
      archivo_drive_id: 'ejemplo123',
      total_empleados: 0,
      estado: 'PROCESANDO',
      fecha_procesamiento: null
    }
  });

  console.log(`✅ Tareo de ejemplo creado con ID: ${tareoEjemplo.id}`);

  // Crear registros de tareo_empleados de ejemplo para Puente Piedra
  const empleadosPuentePiedra = empleados.filter(emp => emp.ubicacion === 'PUENTE PIEDRA');
  
  for (const emp of empleadosPuentePiedra) {
    await prisma.tareoEmpleado.create({
      data: {
        tareo_id: tareoEjemplo.id,
        empleado_id: emp.id,
        dni: emp.dni,
        zona: 'ZONA 1',
        placa: `P${Math.floor(Math.random() * 900) + 100}`,
        cut: `CUT${Math.floor(Math.random() * 9000) + 1000}`,
        tipo_unidad_maneja: 'COMPACTADORA',
        tipo_unidad: 'VEHICULAR',
        vueltas: Math.floor(Math.random() * 8) + 1,
        dias_trabajados: 22 + Math.floor(Math.random() * 9),
        dias_doble_turno: Math.floor(Math.random() * 3),
        dias_faltas: Math.floor(Math.random() * 2),
        dias_permisos: Math.floor(Math.random() * 2),
        dias_descanso_medico: 0,
        dias_vacaciones: 0,
        dias_cesado: 0,
        dias_licencia_paternidad: 0,
        dias_licencia_sin_goce: 0,
        dias_suspension: 0,
        feriados_trabajados: Math.floor(Math.random() * 2),
        observaciones: Math.random() > 0.8 ? 'Observación de ejemplo' : null
      }
    });
  }

  // Actualizar total de empleados en el tareo
  await prisma.tareo.update({
    where: { id: tareoEjemplo.id },
    data: { 
      total_empleados: empleadosPuentePiedra.length,
      estado: 'COMPLETO',
      fecha_procesamiento: new Date()
    }
  });

  console.log(`✅ ${empleadosPuentePiedra.length} registros de tareo_empleados creados`);

  console.log(`
🎉 Seed completado exitosamente!
📊 Resumen:
   - ${empleados.length} empleados creados
   - ${empleadosPuentePiedra.length} empleados en Puente Piedra
   - 1 configuración de tareo
   - 1 tareo de ejemplo procesado
   - ${empleadosPuentePiedra.length} registros de tareo_empleados
   
🔍 Para testing:
   - Configuración ID: ${configuracion.id}
   - Tareo ejemplo ID: ${tareoEjemplo.id}
   - Drive Folder ID: ${configuracion.drive_folder_id} (actualizar con ID real)
  `);
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
