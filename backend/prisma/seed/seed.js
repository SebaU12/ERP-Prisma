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

async function seedEmpleadosMDSL() {
  console.log('Creando empleados MDSL...');

  const empleadosData = [
    {
      dni: '42209640',
      apellido_paterno: 'GABRIEL',
      apellido_materno: 'MENDOZA',
      nombres: 'JESUS JUAN',
      fecha_nacimiento: new Date('1983-12-25'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2025-05-15'),
      fecha_ingreso_planilla: new Date('2025-05-28'),
      estado: 'PLANILLA',
      direccion: 'AV.LOS CISNES MZ.Z LT.23 HUACHIPA LIMA-LIMA-ATE',
      movil: '928748612',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '22/11/2025',
      copia_brevete: 'A III-B',
      fecha_vencimiento_brevete: new Date('2027-06-22'),
      carnet_sanidad: 'No registra',
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '28/05/2025' },
        { numero: 2, fecha: '01/09/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      afp: 'PRIMA',
      scui_spp: '606731JGMRD2',
      comision: 'MIXTA',
      fi_spp: '11/07/2017',
      banco_cuenta_haberes: 'BBVA',
      cuenta_haberes: '00110579020235708026',
      cci_cuenta_haberes: '011-579-000235708026-02'
    },
    {
      dni: '15727831',
      apellido_paterno: 'GIRON',
      apellido_materno: 'RIVERA',
      nombres: 'MIGUEL ANGEL',
      fecha_nacimiento: new Date('1972-08-24'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2023-06-05'),
      fecha_ingreso_planilla: new Date('2023-06-15'),
      estado: 'PLANILLA',
      direccion: 'LEONCIO PRADO 385- HUAURA - HUACHO-LIMA',
      movil: '904677169',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '06/10/2030',
      copia_brevete: 'A III-B',
      fecha_vencimiento_brevete: new Date('2027-10-06'),
      carnet_sanidad: 'No registra',
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '15/06/2023' },
        { numero: 2, fecha: '01/10/2023' },
        { numero: 3, fecha: '01/01/2024' },
        { numero: 4, fecha: '01/04/2024' },
        { numero: 5, fecha: '01/09/2024' },
        { numero: 6, fecha: '01/01/2025' },
        { numero: 7, fecha: '01/04/2025' },
        { numero: 8, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      afp: 'PROFUTURO',
      scui_spp: '565331MGROE0',
      comision: 'MIXTA',
      fi_spp: '12/10/2000',
      banco_cuenta_haberes: 'BBVA',
      cuenta_haberes: '00110579010217666219',
      cci_cuenta_haberes: '01157900021766621901',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110579020715932139'
    },
    {
      dni: '75500890',
      apellido_paterno: 'CUSQUE',
      apellido_materno: 'HUMAN',
      nombres: 'SEGUNDO FELIPE',
      fecha_nacimiento: new Date('1998-02-19'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'TECNICO OPERADOR DE SISTEMA DE COMPACTACION',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2025-06-25'),
      fecha_ingreso_planilla: new Date('2025-07-01'),
      estado: 'PLANILLA',
      direccion: 'CASERIO PAITORAN PIURA-HUANCABAMBA-HUARMACA',
      movil: '982421803',
      f_16_ficha_registral: 'FALTA',
      decl_jurada_domicilio: 'FALTA',
      copia_dni: '14/05/2035',
      carnet_sanidad: 'No registra',
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: null,
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '01/07/2025' },
        { numero: 2, fecha: '01/10/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 1500.00,
      asignacion_familiar: 113.00,
      afp: 'INTEGRA',
      scui_spp: '658431SCHQM2',
      comision: 'MIXTA',
      fi_spp: '30/04/2021',
      banco_cuenta_haberes: 'BBVA',
      cuenta_haberes: '00110579040236436585',
      cci_cuenta_haberes: '01157900023643658504'
    },
    {
      dni: '40114807',
      apellido_paterno: 'BALDEON',
      apellido_materno: 'ROJAS',
      nombres: 'CESAR AUGUSTO',
      fecha_nacimiento: new Date('1978-03-15'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2019-08-01'),
      fecha_ingreso_planilla: new Date('2019-09-26'),
      estado: 'PLANILLA',
      direccion: 'JR MARIANO MELGAR MZ Q LOTE 14 PJ MATEO PUMACAHUA -SANTIAGO DE SURCO-LIMA-LIMA',
      movil: '907103950',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '18/02/2028',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2027-11-14'),
      carnet_sanidad: '08/09/2022',
      ante_policiales_fecha_emision: new Date('2020-07-02'),
      ante_penales_fecha_emision: new Date('2019-05-02'),
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '26/09/2019' },
        { numero: 2, fecha: '01/01/2020' },
        { numero: 3, fecha: '01/02/2020' },
        { numero: 4, fecha: '01/05/2020' },
        { numero: 5, fecha: '01/01/2021' },
        { numero: 6, fecha: '01/07/2021' },
        { numero: 7, fecha: '01/01/2022' },
        { numero: 8, fecha: '01/04/2022' },
        { numero: 9, fecha: '01/01/2023' },
        { numero: 10, fecha: '01/07/2023' },
        { numero: 11, fecha: '01/01/2024' },
        { numero: 12, fecha: '01/04/2024' },
        { numero: 13, fecha: '01/09/2024' },
        { numero: 14, fecha: '01/01/2025' },
        { numero: 15, fecha: '01/04/2025' },
        { numero: 16, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      afp: 'PRIMA',
      scui_spp: '585621CBRDA4',
      comision: 'MIXTA',
      fi_spp: '29/02/2012',
      banco_cuenta_haberes: 'BAN BIF',
      cuenta_haberes: '8028397263',
      cci_cuenta_haberes: '03850710802839726307',
      banco_cts: 'INTERBANK',
      cuenta_cts: '2003386268950'
    },
    {
      dni: '07492126',
      apellido_paterno: 'OSCCO',
      apellido_materno: 'VARGAS',
      nombres: 'BENJAMIN',
      fecha_nacimiento: new Date('1971-03-26'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2022-06-12'),
      fecha_ingreso_planilla: new Date('2022-06-27'),
      estado: 'PLANILLA',
      direccion: 'PSJ.CARLOS BONDY 2080 LIMA-LIMA-LA VICTORIA',
      movil: '981555353',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '07/02/2027',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2027-09-19'),
      carnet_sanidad: '07/09/2022',
      ante_policiales_fecha_emision: new Date('2021-06-25'),
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '27/06/2022' },
        { numero: 2, fecha: '01/10/2022' },
        { numero: 3, fecha: '01/01/2023' },
        { numero: 4, fecha: '01/10/2023' },
        { numero: 5, fecha: '01/01/2024' },
        { numero: 6, fecha: '01/04/2024' },
        { numero: 7, fecha: '01/09/2024' },
        { numero: 8, fecha: '01/01/2025' },
        { numero: 9, fecha: '01/04/2025' },
        { numero: 10, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 0,
      afp: 'SNP',
      banco_cuenta_haberes: 'BBVA',
      cuenta_haberes: '00110579080204649862',
      cci_cuenta_haberes: '01157900020464986208',
      banco_cts: 'BAN BIF',
      cuenta_cts: '8025813509'
    },
    {
      dni: '42715604',
      apellido_paterno: 'BAZAN',
      apellido_materno: 'LOAYZA',
      nombres: 'MARCO ANTONIO',
      fecha_nacimiento: new Date('1984-09-15'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2019-06-11'),
      fecha_ingreso_planilla: new Date('2019-06-11'),
      estado: 'PLANILLA',
      direccion: 'ASENT H 1 DE JUNIO MZ X LOTE 25- SAN JUAN DE MIRAFLORES-LIMA-LIMA',
      movil: '950156520',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '15/02/2025',
      copia_brevete: 'A III-B',
      fecha_vencimiento_brevete: new Date('2027-12-20'),
      carnet_sanidad: '17/05/2024',
      ante_policiales_fecha_emision: new Date('2020-07-01'),
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '23/07/2019' },
        { numero: 2, fecha: '01/04/2020' },
        { numero: 3, fecha: '01/01/2021' },
        { numero: 4, fecha: '01/07/2021' },
        { numero: 5, fecha: '01/01/2022' },
        { numero: 6, fecha: '01/04/2022' },
        { numero: 7, fecha: '01/01/2023' },
        { numero: 8, fecha: '01/07/2023' },
        { numero: 9, fecha: '01/01/2024' },
        { numero: 10, fecha: '01/07/2024' },
        { numero: 11, fecha: '01/01/2025' },
        { numero: 12, fecha: '01/04/2025' },
        { numero: 13, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      afp: 'PROFUTURO',
      scui_spp: '609381MBLAY3',
      comision: 'MIXTA',
      fi_spp: '18/05/2011',
      banco_cuenta_haberes: 'BAN BIF',
      cuenta_haberes: '8016625479',
      cci_cuenta_haberes: '03810110801662547928',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110057770732744534'
    },
    {
      dni: '09969104',
      apellido_paterno: 'MONTERO',
      apellido_materno: 'CAHUAYA',
      nombres: 'JOSE LUIS',
      fecha_nacimiento: new Date('1971-05-06'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2024-05-06'),
      fecha_ingreso_planilla: new Date('2024-05-09'),
      estado: 'PLANILLA',
      direccion: 'CALLE 27 DE NOVIEMBRE 686 P.JOVEN EL CARMEN LIMA-LIMA-COMAS',
      movil: '995156766',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '14/06/2026',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2027-05-11'),
      carnet_sanidad: 'No registra',
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '09/05/2024' },
        { numero: 2, fecha: '01/09/2024' },
        { numero: 3, fecha: '01/01/2025' },
        { numero: 4, fecha: '01/04/2025' },
        { numero: 5, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      afp: 'PROFUTURO',
      scui_spp: '560571JMCTU8',
      comision: 'FLUJO',
      fi_spp: '28/05/1998',
      banco_cuenta_haberes: 'BBVA',
      cuenta_haberes: '00110579000221886029',
      cci_cuenta_haberes: '01157900022188602900',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110579030724046990'
    },
    {
      dni: '45061836',
      apellido_paterno: 'PRIETO',
      apellido_materno: 'MONZON',
      nombres: 'WILLIAN ALAN',
      fecha_nacimiento: new Date('1988-04-01'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2020-10-24'),
      fecha_ingreso_planilla: new Date('2020-11-27'),
      estado: 'PLANILLA',
      direccion: 'LAS FLORES DE VILLA MZ M1 LOTE 31- SAN JUAN DE MIRAFLORES-LIMA-LIMA',
      movil: '962208956',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '03/05/2029',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2026-07-27'),
      carnet_sanidad: '11/11/2022',
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '27/11/2020' },
        { numero: 2, fecha: '01/03/2021' },
        { numero: 3, fecha: '01/07/2021' },
        { numero: 4, fecha: '01/01/2022' },
        { numero: 5, fecha: '01/04/2022' },
        { numero: 6, fecha: '01/01/2023' },
        { numero: 7, fecha: '01/07/2023' },
        { numero: 8, fecha: '01/01/2024' },
        { numero: 9, fecha: '01/04/2024' },
        { numero: 10, fecha: '01/09/2024' },
        { numero: 11, fecha: '01/01/2025' },
        { numero: 12, fecha: '01/04/2025' },
        { numero: 13, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      afp: 'SNP',
      banco_cuenta_haberes: 'BAN BIF',
      cuenta_haberes: '8020392416',
      cci_cuenta_haberes: '03841510802039241663',
      banco_cts: 'BAN BIF',
      cuenta_cts: '8021553839'
    },
    {
      dni: '42443366',
      apellido_paterno: 'TORRES',
      apellido_materno: 'HUAYHUALLA',
      nombres: 'JORGE ARMANDO',
      fecha_nacimiento: new Date('1984-04-21'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'OPERADOR PROFESIONAL DE MAQUINARIA',
      area: 'OPERACIONES',
      ubicacion: 'MDSL',
      turno: '',
      fecha_ingreso: new Date('2022-07-12'),
      fecha_ingreso_planilla: new Date('2022-08-01'),
      estado: 'PLANILLA',
      direccion: 'MZ.9 LT.15 ASOC.VILLA DE JESUS LIMA-LIMA-VILLA EL SALVADOR',
      movil: '955163660',
      f_16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '25/04/2027',
      copia_brevete: 'A III-B',
      fecha_vencimiento_brevete: new Date('2029-12-30'),
      carnet_sanidad: '22/06/2022',
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      anexo_ii_contrato: 'X',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      tipo_contrato: 'X',
      vencimiento_contrato: '31/12/2025',
      contratos: [
        { numero: 1, fecha: '01/08/2022' },
        { numero: 2, fecha: '01/11/2022' },
        { numero: 3, fecha: '01/05/2023' },
        { numero: 4, fecha: '01/07/2023' },
        { numero: 5, fecha: '01/01/2024' },
        { numero: 6, fecha: '01/04/2024' },
        { numero: 7, fecha: '01/09/2024' },
        { numero: 8, fecha: '01/01/2025' },
        { numero: 9, fecha: '01/04/2025' },
        { numero: 10, fecha: '01/07/2025' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 0,
      afp: 'SNP',
      banco_cuenta_haberes: 'BAN BIF',
      cuenta_haberes: '8022260819',
      cci_cuenta_haberes: '03841510802226081963',
      banco_cts: 'BAN BIF',
      cuenta_cts: '8025813746'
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
        nacionalidad: empleadoData.nacionalidad,
        estado_civil: empleadoData.estado_civil
      }
    });

    await prisma.informacionLaboral.create({
      data: {
        empleado_id: empleado.id,
        tipo_empleado_id: 1,
        cargo_ocupacion: empleadoData.cargo_ocupacion,
        area: empleadoData.area,
        ubicacion: empleadoData.ubicacion,
        turno: empleadoData.turno || null,
        fecha_ingreso: empleadoData.fecha_ingreso,
        fecha_ingreso_planilla: empleadoData.fecha_ingreso_planilla,
        estado: empleadoData.estado,
        cargo_politica_salarial: empleadoData.cargo_politica_salarial || null,
        fecha_ceses: null
      }
    });

    await prisma.contacto.create({
      data: {
        empleado_id: empleado.id,
        direccion: empleadoData.direccion,
        telefono_movil: empleadoData.movil || null,
        telefono_fijo: null,
        email_personal: null,
        email_corporativo: null,
        contacto_emergencia_nombre: null,
        contacto_emergencia_telefono: null,
        contacto_emergencia_relacion: null
      }
    });

    await prisma.documentacion.create({
      data: {
        empleado_id: empleado.id,
        f16_ficha_registral: empleadoData.f_16_ficha_registral || null,
        decl_jurada_domicilio: empleadoData.decl_jurada_domicilio || null,
        copia_dni: empleadoData.copia_dni || null,
        copia_brevete: empleadoData.copia_brevete || null,
        fecha_vencimiento_brevete: empleadoData.fecha_vencimiento_brevete || null,
        carnet_sanidad: empleadoData.carnet_sanidad || null,
        ante_policiales_fecha_emision: empleadoData.ante_policiales_fecha_emision || null,
        ante_penales_fecha_emision: empleadoData.ante_penales_fecha_emision || null,
        ante_judiciales_fecha_emision: empleadoData.ante_judiciales_fecha_emision || null,
        curriculum_vitae: empleadoData.curriculum_vitae || null,
        alta_sunat: empleadoData.alta_sunat || null,
        dni_hijos: empleadoData.dni_hijos || null,
        certificados: empleadoData.certificados || null,
        anexo_ii_contrato: empleadoData.anexo_ii_contrato || null
      }
    });

    for (const contrato of empleadoData.contratos) {
      const parseFecha = (fechaStr) => {
        const [dia, mes, anio] = fechaStr.split('/');
        return new Date(parseInt(anio), parseInt(mes) - 1, parseInt(dia));
      };

      await prisma.contrato.create({
        data: {
          empleado_id: empleado.id,
          numero_contrato: contrato.numero,
          tipo_contrato: 'PLAZO FIJO',
          fecha_inicio: parseFecha(contrato.fecha),
          fecha_vencimiento: null,
          estado: 'VIGENTE',
          observaciones: null,
          salario_contrato: null
        }
      });
    }

    const tipoPension = empleadoData.afp === 'SNP' ? 'SNP' : 'SPP';
    
    await prisma.fondosPension.create({
      data: {
        empleado_id: empleado.id,
        tipo_pension: tipoPension,
        afp_nombre: empleadoData.afp !== 'SNP' ? empleadoData.afp : null,
        numero_cuspp: empleadoData.scui_spp || null,
        fecha_afiliacion: empleadoData.fecha_ingreso_planilla,
        comision_porcentaje: null,
        seguro_porcentaje: null,
        fondo_tipo: null,
        fondo_inversion_spp: empleadoData.fi_spp || null,
        aporte_voluntario: 0,
        estado: 'ACTIVO'
      }
    });

    await prisma.salario.create({
      data: {
        empleado_id: empleado.id,
        sueldo_basico: empleadoData.remuneracion_basico,
        asignacion_familiar: empleadoData.asignacion_familiar,
        bonificacion_especial: 0,
        horas_extra_autorizadas: 0,
        tarifa_hora_extra: null,
        bonificacion_movilidad: 0,
        bonificacion_alimentacion: 0,
        otros_ingresos: 0,
        descuento_tardanzas: 0,
        descuento_faltas: 0,
        prestamos_empresa: 0,
        otros_descuentos: 0,
        fecha_vigencia_desde: empleadoData.fecha_ingreso_planilla,
        fecha_vigencia_hasta: null,
        estado: 'VIGENTE'
      }
    });

    await prisma.informacionHijos.create({
      data: {
        empleado_id: empleado.id,
        rango_0_3: empleadoData.hijos.rango_0_3,
        rango_3_6: empleadoData.hijos.rango_3_6,
        rango_6_9: empleadoData.hijos.rango_6_9,
        rango_9_12: empleadoData.hijos.rango_9_12,
        total_hijos: empleadoData.hijos.rango_0_3 + empleadoData.hijos.rango_3_6 + 
                     empleadoData.hijos.rango_6_9 + empleadoData.hijos.rango_9_12,
        fecha_actualizacion: new Date(),
        observaciones: null
      }
    });

    await prisma.informacionBancaria.create({
      data: {
        empleado_id: empleado.id,
        banco: empleadoData.banco_cuenta_haberes,
        numero_cuenta: empleadoData.cuenta_haberes,
        cci: empleadoData.cci_cuenta_haberes,
        banco_cts: empleadoData.banco_cts || null,
        cuenta_cts: empleadoData.cuenta_cts || null,
        cci_cts: empleadoData.cci_cts || null,
        descuento_judicial: null,
        estado: 'ACTIVO'
      }
    });

    console.log(`Empleado ${empleadoData.nombres} registrado exitosamente con DNI ${empleadoData.dni}`);
  }

  console.log('Seed de empleados MDSL completado exitosamente');
}

async function seedPayrollConfig() {
  console.log('Insertando configuracion de planilla...');

  await prisma.payrollConfig.createMany({
    data: [
      {
        nombre: 'Config Legal Base',
        tasas_legales: {
          snp_onp: 0.13,
          essalud: 0.09,
          bonificacion_gratificacion: 0.09
        },
        vigente_desde: new Date('2025-01-01'),
        vigente_hasta: null
      }
    ],
    skipDuplicates: true
  });

  console.log('Configuracion de planilla insertada correctamente');
}

async function seedAfpTasas() {
  console.log('Insertando tasas AFP...');

  await prisma.afpTasa.createMany({
    data: [
      {
        afp_nombre: 'HABITAT',
        fp: 0.10,
        seguro: 0.0137,
        comision_ra: 0.0147,
        comision_mixta: 0.0,
        vigencia_desde: new Date('2025-01-01'),
        vigencia_hasta: null
      },
      {
        afp_nombre: 'INTEGRA',
        fp: 0.10,
        seguro: 0.0137,
        comision_ra: 0.0155,
        comision_mixta: 0.0,
        vigencia_desde: new Date('2025-01-01'),
        vigencia_hasta: null
      },
      {
        afp_nombre: 'PROFUTURO',
        fp: 0.10,
        seguro: 0.0137,
        comision_ra: 0.0169,
        comision_mixta: 0.0,
        vigencia_desde: new Date('2025-01-01'),
        vigencia_hasta: null
      },
      {
        afp_nombre: 'PRIMA',
        fp: 0.10,
        seguro: 0.0137,
        comision_ra: 0.0160,
        comision_mixta: 0.0,
        vigencia_desde: new Date('2025-01-01'),
        vigencia_hasta: null
      }
    ],
    skipDuplicates: true
  });

  console.log('Tasas AFP insertadas correctamente');
}

async function main() {
  try {
    console.log('Iniciando seed de datos de prueba...');

    console.log('Limpiando datos existentes...');
    await prisma.tareoEmpleado.deleteMany({});
    await prisma.tareo.deleteMany({});
    await prisma.tareoConfiguracion.deleteMany({});
    await prisma.remuneracionMensual.deleteMany({});
    await prisma.movimientoPlanilla.deleteMany({});
    await prisma.afpTasa.deleteMany({});
    await prisma.payrollConfig.deleteMany({});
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
    await seedEmpleadosMDSL();
    await seedPayrollConfig();
    await seedAfpTasas();

    console.log('Seed completado exitosamente');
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
