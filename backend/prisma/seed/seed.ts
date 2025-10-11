import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de base de datos...')

  // Limpiar datos existentes en orden correcto (por dependencias)
  await prisma.informacionHijos.deleteMany()
  await prisma.salario.deleteMany()
  await prisma.fondosPension.deleteMany()
  await prisma.contacto.deleteMany()
  await prisma.documentacion.deleteMany()
  await prisma.contrato.deleteMany()
  await prisma.informacionLaboral.deleteMany()
  await prisma.empleado.deleteMany()

  console.log('Datos anteriores limpiados')

  // 1. Crear empleados de prueba (incluyendo CESAR GONZALES del ejemplo)
  const empleadoCesar = await prisma.empleado.create({
    data: {
      dni: '16801286',
      apellido_paterno: 'GONZALES',
      apellido_materno: 'FARRO',
      nombres: 'CESAR',
      fecha_nacimiento: new Date('1976-02-07'),
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estado_civil: 'SOLTERO',
    },
  })

  const empleado1 = await prisma.empleado.create({
    data: {
      dni: '12345678',
      apellido_paterno: 'GARCIA',
      apellido_materno: 'LOPEZ',
      nombres: 'JUAN CARLOS',
      fecha_nacimiento: new Date('1985-03-15'),
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estado_civil: 'CASADO',
    },
  })

  const empleado2 = await prisma.empleado.create({
    data: {
      dni: '87654321',
      apellido_paterno: 'RODRIGUEZ',
      apellido_materno: 'SILVA',
      nombres: 'MARIA FERNANDA',
      fecha_nacimiento: new Date('1990-07-22'),
      sexo: 'F',
      nacionalidad: 'PERUANA',
      estado_civil: 'SOLTERA',
    },
  })

  const empleado3 = await prisma.empleado.create({
    data: {
      dni: '11223344',
      apellido_paterno: 'MENDOZA',
      apellido_materno: 'TORRES',
      nombres: 'CARLOS ALBERTO',
      fecha_nacimiento: new Date('1987-11-10'),
      sexo: 'M',
      nacionalidad: 'PERUANA',
      estado_civil: 'DIVORCIADO',
    },
  })

  console.log('Empleados creados')

  // 2. Crear informacion laboral
  await prisma.informacionLaboral.createMany({
    data: [
      {
        empleado_id: empleadoCesar.id,
        cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
        area: 'OPERACIONES',
        ubicacion: 'SEDAPAL',
        turno: '',
        fecha_ingreso: new Date('2012-02-07'),
        fecha_ingreso_planilla: new Date('2012-07-02'),
        estado: 'PLANILLA',
      },
      {
        empleado_id: empleado1.id,
        cargo_ocupacion: 'INGENIERO DE SISTEMAS',
        area: 'TECNOLOGIA',
        ubicacion: 'OFICINA PRINCIPAL - LIMA',
        turno: 'DIURNO',
        fecha_ingreso: new Date('2022-01-15'),
        fecha_ingreso_planilla: new Date('2022-02-01'),
        estado: 'ACTIVO',
      },
      {
        empleado_id: empleado2.id,
        cargo_ocupacion: 'ANALISTA DE RECURSOS HUMANOS',
        area: 'RECURSOS HUMANOS',
        ubicacion: 'OFICINA PRINCIPAL - LIMA',
        turno: 'DIURNO',
        fecha_ingreso: new Date('2021-06-01'),
        fecha_ingreso_planilla: new Date('2021-06-15'),
        estado: 'ACTIVO',
      },
      {
        empleado_id: empleado3.id,
        cargo_ocupacion: 'SUPERVISOR DE OPERACIONES',
        area: 'OPERACIONES',
        ubicacion: 'PLANTA - CALLAO',
        turno: 'ROTATIVO',
        fecha_ingreso: new Date('2020-03-10'),
        fecha_ingreso_planilla: new Date('2020-03-10'),
        estado: 'ACTIVO',
      },
    ],
  })

  console.log('Informacion laboral creada')

  // 3. Crear contratos
  await prisma.contrato.createMany({
    data: [
      // CESAR GONZALES - 1 contrato INDETERMINADO segun ejemplo
      {
        empleado_id: empleadoCesar.id,
        numero_contrato: 1,
        tipo_contrato: 'INDETERMINADO',
        fecha_inicio: new Date('2012-02-07'),
        fecha_vencimiento: null,
        estado: 'VIGENTE',
        observaciones: '',
        salario_contrato: 1500.00,
      },
      // Empleado 1 - Contratos
      {
        empleado_id: empleado1.id,
        numero_contrato: 1,
        tipo_contrato: 'PLAZO FIJO',
        fecha_inicio: new Date('2022-01-15'),
        fecha_vencimiento: new Date('2023-01-14'),
        estado: 'VENCIDO',
        observaciones: 'Primer contrato - Periodo de prueba completado exitosamente',
        salario_contrato: 3500.00,
      },
      {
        empleado_id: empleado1.id,
        numero_contrato: 2,
        tipo_contrato: 'INDETERMINADO',
        fecha_inicio: new Date('2023-01-15'),
        fecha_vencimiento: null,
        estado: 'VIGENTE',
        observaciones: 'Renovacion por buen desempeno - Contrato indefinido',
        motivo_renovacion: 'BUEN DESEMPENO',
        salario_contrato: 4200.00,
      },
      // Empleado 2 - Contratos
      {
        empleado_id: empleado2.id,
        numero_contrato: 1,
        tipo_contrato: 'INDETERMINADO',
        fecha_inicio: new Date('2021-06-01'),
        fecha_vencimiento: null,
        estado: 'VIGENTE',
        observaciones: 'Contrato directo por experiencia previa en RRHH',
        salario_contrato: 3200.00,
      },
      // Empleado 3 - Contratos
      {
        empleado_id: empleado3.id,
        numero_contrato: 1,
        tipo_contrato: 'PLAZO FIJO',
        fecha_inicio: new Date('2020-03-10'),
        fecha_vencimiento: new Date('2021-03-09'),
        estado: 'VENCIDO',
        salario_contrato: 2800.00,
      },
      {
        empleado_id: empleado3.id,
        numero_contrato: 2,
        tipo_contrato: 'PLAZO FIJO',
        fecha_inicio: new Date('2021-03-10'),
        fecha_vencimiento: new Date('2022-03-09'),
        estado: 'VENCIDO',
        motivo_renovacion: 'CONTINUIDAD OPERACIONAL',
        salario_contrato: 3000.00,
      },
      {
        empleado_id: empleado3.id,
        numero_contrato: 3,
        tipo_contrato: 'INDETERMINADO',
        fecha_inicio: new Date('2022-03-10'),
        fecha_vencimiento: null,
        estado: 'VIGENTE',
        observaciones: 'Promocion a supervisor - Contrato indefinido',
        motivo_renovacion: 'PROMOCION',
        salario_contrato: 3800.00,
      },
    ],
  })

  console.log('Contratos creados')

  // 4. Crear documentacion (ACTUALIZADA con nuevos tipos de datos)
  await prisma.documentacion.createMany({
    data: [
      // CESAR GONZALES - Datos exactos segun ejemplo
      {
        empleado_id: empleadoCesar.id,
        f16_ficha_registral: true,
        decl_jurada_domicilio: true,
        copia_dni: new Date('2028-11-02'), // Ahora es fecha
        copia_brevete: 'A III-C', // Ahora es string con tipo de brevete
        fecha_vencimiento_brevete: new Date('2027-02-23'),
        carnet_sanidad: new Date('2024-07-14'), // Ahora es fecha
        ante_policiales_fecha_emision: new Date('2016-04-05'), // Nuevo campo con fecha
        ante_penales_fecha_emision: new Date('2016-10-06'), // Nuevo campo con fecha
        ante_judiciales_fecha_emision: null, // Nuevo campo, null en el ejemplo
        curriculum_vitae: true,
        alta_sunat: true,
        dni_hijos: true,
        certificados: '-', // Ahora es string
        anexo_ii_contrato: true, // Ahora es boolean
      },
      // Empleado 1
      {
        empleado_id: empleado1.id,
        f16_ficha_registral: true,
        decl_jurada_domicilio: true,
        copia_dni: new Date('2025-12-31'),
        copia_brevete: 'A IIb',
        fecha_vencimiento_brevete: new Date('2025-12-31'),
        carnet_sanidad: new Date('2024-01-15'),
        ante_policiales_fecha_emision: null,
        ante_penales_fecha_emision: null,
        ante_judiciales_fecha_emision: null,
        curriculum_vitae: true,
        alta_sunat: true,
        dni_hijos: false,
        certificados: 'Certificados IT',
        anexo_ii_contrato: false,
      },
      // Empleado 2
      {
        empleado_id: empleado2.id,
        f16_ficha_registral: true,
        decl_jurada_domicilio: true,
        copia_dni: new Date('2026-06-15'),
        copia_brevete: null,
        fecha_vencimiento_brevete: null,
        carnet_sanidad: null,
        ante_policiales_fecha_emision: null,
        ante_penales_fecha_emision: null,
        ante_judiciales_fecha_emision: null,
        curriculum_vitae: true,
        alta_sunat: true,
        dni_hijos: false,
        certificados: 'Certificados RRHH',
        anexo_ii_contrato: false,
      },
      // Empleado 3
      {
        empleado_id: empleado3.id,
        f16_ficha_registral: true,
        decl_jurada_domicilio: true,
        copia_dni: new Date('2024-08-15'),
        copia_brevete: 'B IIc',
        fecha_vencimiento_brevete: new Date('2024-08-15'),
        carnet_sanidad: new Date('2023-12-01'),
        ante_policiales_fecha_emision: new Date('2020-01-15'),
        ante_penales_fecha_emision: new Date('2020-01-20'),
        ante_judiciales_fecha_emision: null,
        curriculum_vitae: true,
        alta_sunat: true,
        dni_hijos: true,
        certificados: 'Certificados Operaciones',
        anexo_ii_contrato: true,
      },
    ],
  })

  console.log('Documentacion creada')

  // 5. Crear informacion de contacto
  await prisma.contacto.createMany({
    data: [
      // CESAR GONZALES
      {
        empleado_id: empleadoCesar.id,
        direccion: 'URB. LAS MORERAS AV.LA PAZ LA PERLA-CALLAO',
        telefono_movil: '999437970',
        telefono_fijo: null,
        email_personal: null,
        email_corporativo: 'cesar.gonzales@prismasac.com',
        contacto_emergencia_nombre: null,
        contacto_emergencia_telefono: null,
        contacto_emergencia_relacion: null,
      },
      // Empleado 1
      {
        empleado_id: empleado1.id,
        direccion: 'AV. LIMA 123, SAN MIGUEL, LIMA',
        telefono_movil: '987654321',
        telefono_fijo: '014567890',
        email_personal: 'juan.garcia@gmail.com',
        email_corporativo: 'jgarcia@tecnologiasprisma.com',
        contacto_emergencia_nombre: 'ROSA GARCIA MENDOZA',
        contacto_emergencia_telefono: '987123456',
        contacto_emergencia_relacion: 'ESPOSA',
      },
      // Empleado 2
      {
        empleado_id: empleado2.id,
        direccion: 'JR. AMAZONAS 456, JESUS MARIA, LIMA',
        telefono_movil: '912345678',
        telefono_fijo: null,
        email_personal: 'maria.rodriguez@hotmail.com',
        email_corporativo: 'mrodriguez@tecnologiasprisma.com',
        contacto_emergencia_nombre: 'LUIS RODRIGUEZ PEREZ',
        contacto_emergencia_telefono: '998765432',
        contacto_emergencia_relacion: 'PADRE',
      },
      // Empleado 3
      {
        empleado_id: empleado3.id,
        direccion: 'CA. LAS FLORES 789, CALLAO',
        telefono_movil: '956789123',
        telefono_fijo: '014123789',
        email_personal: 'carlos.mendoza@outlook.com',
        email_corporativo: 'cmendoza@tecnologiasprisma.com',
        contacto_emergencia_nombre: 'ANA TORRES SILVA',
        contacto_emergencia_telefono: '987456123',
        contacto_emergencia_relacion: 'HERMANA',
      },
    ],
  })

  console.log('Informacion de contacto creada')

  // 6. Crear fondos de pension
  await prisma.fondosPension.createMany({
    data: [
      // CESAR GONZALES
      {
        empleado_id: empleadoCesar.id,
        tipo_pension: 'SPP',
        afp_nombre: 'PRIMA',
        numero_cuspp: '160812860001',
        fecha_afiliacion: new Date('2012-02-07'),
        comision_porcentaje: 0.0160,
        seguro_porcentaje: 0.0017,
        fondo_tipo: 'MIXTO',
        aporte_voluntario: 0.00,
        estado: 'ACTIVO',
      },
      // Empleado 1
      {
        empleado_id: empleado1.id,
        tipo_pension: 'SPP',
        afp_nombre: 'PRIMA',
        numero_cuspp: '123456789012',
        fecha_afiliacion: new Date('2022-02-01'),
        comision_porcentaje: 0.0125,
        seguro_porcentaje: 0.0017,
        fondo_tipo: 'MIXTO',
        aporte_voluntario: 200.00,
        estado: 'ACTIVO',
      },
      // Empleado 2
      {
        empleado_id: empleado2.id,
        tipo_pension: 'SPP',
        afp_nombre: 'INTEGRA',
        numero_cuspp: '876543210987',
        fecha_afiliacion: new Date('2021-06-15'),
        comision_porcentaje: 0.0155,
        seguro_porcentaje: 0.0017,
        fondo_tipo: 'CONSERV',
        aporte_voluntario: 0.00,
        estado: 'ACTIVO',
      },
      // Empleado 3
      {
        empleado_id: empleado3.id,
        tipo_pension: 'SNP',
        afp_nombre: null,
        numero_cuspp: null,
        fecha_afiliacion: new Date('2020-03-10'),
        comision_porcentaje: null,
        seguro_porcentaje: null,
        fondo_tipo: null,
        aporte_voluntario: 0.00,
        estado: 'ACTIVO',
      },
    ],
  })

  console.log('Fondos de pension creados')

  // 7. Crear salarios actuales
  await prisma.salario.createMany({
    data: [
      // CESAR GONZALES
      {
        empleado_id: empleadoCesar.id,
        sueldo_basico: 1500.00,
        asignacion_familiar: 102.50,
        bonificacion_especial: 0.00,
        horas_extra_autorizadas: 0,
        tarifa_hora_extra: 0.00,
        bonificacion_movilidad: 0.00,
        bonificacion_alimentacion: 0.00,
        fecha_vigencia_desde: new Date('2012-02-07'),
        estado: 'VIGENTE',
      },
      // Empleado 1
      {
        empleado_id: empleado1.id,
        sueldo_basico: 4200.00,
        asignacion_familiar: 102.50,
        bonificacion_especial: 300.00,
        horas_extra_autorizadas: 10,
        tarifa_hora_extra: 25.00,
        bonificacion_movilidad: 150.00,
        bonificacion_alimentacion: 200.00,
        fecha_vigencia_desde: new Date('2023-01-15'),
        estado: 'VIGENTE',
      },
      // Empleado 2
      {
        empleado_id: empleado2.id,
        sueldo_basico: 3200.00,
        asignacion_familiar: 0.00,
        bonificacion_especial: 200.00,
        horas_extra_autorizadas: 5,
        tarifa_hora_extra: 18.75,
        bonificacion_movilidad: 120.00,
        bonificacion_alimentacion: 150.00,
        fecha_vigencia_desde: new Date('2021-06-01'),
        estado: 'VIGENTE',
      },
      // Empleado 3
      {
        empleado_id: empleado3.id,
        sueldo_basico: 3800.00,
        asignacion_familiar: 102.50,
        bonificacion_especial: 250.00,
        horas_extra_autorizadas: 15,
        tarifa_hora_extra: 22.50,
        bonificacion_movilidad: 180.00,
        bonificacion_alimentacion: 180.00,
        fecha_vigencia_desde: new Date('2022-03-10'),
        estado: 'VIGENTE',
      },
    ],
  })

  console.log('Salarios creados')

  // 8. Crear informacion de hijos
  await prisma.informacionHijos.createMany({
    data: [
      // CESAR GONZALES - Segun ejemplo: 1 hijo entre 0-3
      {
        empleado_id: empleadoCesar.id,
        rango_0_3: 1,
        rango_3_6: 0,
        rango_6_9: 0,
        rango_9_12: 0,
        total_hijos: 1,
        observaciones: 'Hijo de 2 anos',
      },
      // Empleado 1
      {
        empleado_id: empleado1.id,
        rango_0_3: 1,
        rango_3_6: 0,
        rango_6_9: 1,
        rango_9_12: 0,
        total_hijos: 2,
        observaciones: 'Hijo de 2 anos y hija de 7 anos',
      },
      // Empleado 2
      {
        empleado_id: empleado2.id,
        rango_0_3: 0,
        rango_3_6: 0,
        rango_6_9: 0,
        rango_9_12: 0,
        total_hijos: 0,
        observaciones: 'Sin hijos',
      },
      // Empleado 3
      {
        empleado_id: empleado3.id,
        rango_0_3: 0,
        rango_3_6: 1,
        rango_6_9: 0,
        rango_9_12: 1,
        total_hijos: 2,
        observaciones: 'Hijo de 4 anos y hija de 11 anos',
      },
    ],
  })

  console.log('Informacion de hijos creada')

  console.log('Seed completado exitosamente!')
  console.log('Datos creados:')
  console.log('   - 4 empleados (incluyendo CESAR GONZALES)')
  console.log('   - 4 registros de informacion laboral') 
  console.log('   - 7 contratos (incluyendo historial)')
  console.log('   - 4 registros de documentacion (con campos corregidos)')
  console.log('   - 4 registros de contacto')
  console.log('   - 4 registros de fondos de pension')
  console.log('   - 4 registros de salarios')
  console.log('   - 4 registros de informacion de hijos')
  
  // Mostrar empleados creados
  const empleadosCreados = await prisma.empleado.findMany({
    select: {
      dni: true,
      apellido_paterno: true,
      apellido_materno: true,
      nombres: true,
    }
  })
  
  console.log('Empleados creados:')
  empleadosCreados.forEach((emp, index) => {
    console.log(`   ${index + 1}. ${emp.dni} - ${emp.apellido_paterno} ${emp.apellido_materno}, ${emp.nombres}`)
  })
}

main()
  .catch((e) => {
    console.error('Error durante el seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
