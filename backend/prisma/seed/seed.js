const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedTiposEmpleado() {
  console.log('Insertando tipos de empleado...');
  await prisma.tipoEmpleado.createMany({
    data: [
      { id: 1, nombre: 'OPERATIVO', descripcion: 'Personal operativo de campo', activo: true },
      { id: 2, nombre: 'ADMINISTRATIVO', descripcion: 'Personal administrativo de oficina', activo: true },
      { id: 3, nombre: 'CESADO', descripcion: 'Personal que ha cesado sus funciones', activo: true }
    ],
    skipDuplicates: true
  });
  console.log('Tipos de empleado insertados correctamente');
}

async function seedEmpleadosSEDAPAL() {
  console.log('Creando empleados SEDAPAL...');

  const empleadosData = [
    {
      dni: '06740956',
      apellido_paterno: 'MARTEL',
      apellido_materno: 'CONDESA',
      nombres: 'JORGE LUIS',
      fecha_nacimiento: new Date('1966-10-05'),
      sexo: 'M',
      estado_civil: 'CASADO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2018-04-23'),
      fecha_ingreso_planilla: new Date('2018-04-23'),
      estado: 'PLANILLA',
      cargo_politica_salarial: null,
      direccion: 'ASENT. H. NUEVA JERUSALEN MZ L LOTE 6- CARABAYLLO-LIMA-LIMA',
      movil: '912771129',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '9/22/2029',
      copia_brevete: 'A III-C / A Especial',
      fecha_vencimiento_brevete: new Date('2025-11-11'),
      carnet_sanidad: '5/5/2024',
      ante_policiales_fecha_emision: new Date('2016-03-29'),
      ante_penales_fecha_emision: null,
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: 'X',
      contratos: [
        { numero: 1, fecha: new Date('2018-04-23'), tipo: 'INDETERMINADO' },
        { numero: 2, fecha: new Date('2020-05-01'), tipo: 'INDETERMINADO' },
        { numero: 3, fecha: new Date('2021-01-01'), tipo: 'INDETERMINADO' },
        { numero: 4, fecha: new Date('2021-07-01'), tipo: 'INDETERMINADO' },
        { numero: 5, fecha: new Date('2022-01-01'), tipo: 'INDETERMINADO' },
        { numero: 6, fecha: new Date('2022-07-01'), tipo: 'INDETERMINADO' },
        { numero: 7, fecha: new Date('2023-01-01'), tipo: 'INDETERMINADO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      pension_tipo: 'SNP',
      afp_nombre: null,
      numero_cuspp: null,
      fi_spp: null,
      banco_haberes: 'BCP',
      cuenta_haberes: '19195719658020',
      cci_haberes: '00219119571965802053',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110057710731714003'
    },
    {
      dni: '07645008',
      apellido_paterno: 'MELO',
      apellido_materno: 'QUIQUIA',
      nombres: 'AGATON MARTIN',
      fecha_nacimiento: new Date('1965-12-07'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2009-02-01'),
      fecha_ingreso_planilla: new Date('2009-02-01'),
      estado: 'PLANILLA',
      cargo_politica_salarial: null,
      direccion: 'ASOC. DE VIV. LOS ALISOS 0 MZ. A LT. 2-LIMA-PUENTE PIEDRA',
      movil: '975287029',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '1/17/2027',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2025-11-23'),
      carnet_sanidad: '5/17/2024',
      ante_policiales_fecha_emision: new Date('2015-03-11'),
      ante_penales_fecha_emision: new Date('2015-06-09'),
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: null,
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: 'X',
      contratos: [
        { numero: 1, fecha: new Date('2009-02-01'), tipo: 'INDETERMINADO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 0,
      pension_tipo: 'SNP',
      afp_nombre: null,
      numero_cuspp: null,
      fi_spp: null,
      banco_haberes: 'BCP',
      cuenta_haberes: '19195719662024',
      cci_haberes: '00219119571966202459',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110505510709253575'
    },
    {
      dni: '23160409',
      apellido_paterno: 'POPAYAN',
      apellido_materno: 'CELESTINO',
      nombres: 'RAUL NERY',
      fecha_nacimiento: new Date('1965-08-28'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'AYUDANTE DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2013-04-08'),
      fecha_ingreso_planilla: new Date('2013-04-08'),
      estado: 'PLANILLA',
      cargo_politica_salarial: null,
      direccion: 'AGRUP. FAM DE VIV BELLAVISTA DE LAS LOMAS MZ B LOTE 09- CARABAYLLO- LIMA-LIMA',
      movil: '957863863',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '10/6/2026',
      copia_brevete: null,
      fecha_vencimiento_brevete: null,
      carnet_sanidad: '5/16/2024',
      ante_policiales_fecha_emision: new Date('2016-07-25'),
      ante_penales_fecha_emision: new Date('2016-07-25'),
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: null,
      contratos: [
        { numero: 1, fecha: new Date('2013-04-08'), tipo: 'INDETERMINADO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 1650.00,
      asignacion_familiar: 0,
      pension_tipo: 'SNP',
      afp_nombre: null,
      numero_cuspp: null,
      fi_spp: null,
      banco_haberes: 'BCP',
      cuenta_haberes: '19195719656018',
      cci_haberes: '00219119571965601859',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110057720714203429'
    },
    {
      dni: '16801286',
      apellido_paterno: 'GONZALES',
      apellido_materno: 'FARRO',
      nombres: 'CESAR',
      fecha_nacimiento: new Date('1976-07-02'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2012-07-02'),
      fecha_ingreso_planilla: new Date('2012-07-02'),
      estado: 'PLANILLA',
      cargo_politica_salarial: null,
      direccion: 'URB. LAS MORERAS AV.LA PAZ LA PERLA-CALLAO',
      movil: '999437970',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '2/11/2028',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2027-02-23'),
      carnet_sanidad: '7/14/2024',
      ante_policiales_fecha_emision: new Date('2016-05-04'),
      ante_penales_fecha_emision: new Date('2016-06-10'),
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      certificados: '-',
      anexo_ii_contrato: 'X',
      contratos: [
        { numero: 1, fecha: new Date('2012-07-02'), tipo: 'INDETERMINADO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      pension_tipo: 'AFP',
      afp_nombre: 'PROFUTURO',
      numero_cuspp: '579411CGFZR7',
      fi_spp: '27/02/1999',
      banco_haberes: 'BCP',
      cuenta_haberes: '19195719675037',
      cci_haberes: '00219119571967503756',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110057760712821915'
    },
    {
      dni: '09987667',
      apellido_paterno: 'RODRIGUEZ',
      apellido_materno: 'CHACCHI',
      nombres: 'JORGE LUIS',
      fecha_nacimiento: new Date('1972-12-25'),
      sexo: 'M',
      estado_civil: 'CASADO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2019-09-05'),
      fecha_ingreso_planilla: new Date('2019-09-13'),
      estado: 'PLANILLA',
      cargo_politica_salarial: 'Por Necesidad de Mercado',
      direccion: 'URB. SANTA LUZMILA JR GREGORIO PAREDES 136- COMAS -LIMA-LIMA',
      movil: '992797985',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '7/18/2032',
      copia_brevete: 'A III-B',
      fecha_vencimiento_brevete: new Date('2026-09-27'),
      carnet_sanidad: '5/8/2024',
      ante_policiales_fecha_emision: new Date('2019-09-04'),
      ante_penales_fecha_emision: null,
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: null,
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: 'X',
      contratos: [
        { numero: 1,  fecha: new Date('2019-09-13'), tipo: 'PLAZO FIJO' },
        { numero: 2,  fecha: new Date('2020-06-01'), tipo: 'PLAZO FIJO' },
        { numero: 3,  fecha: new Date('2020-09-01'), tipo: 'PLAZO FIJO' },
        { numero: 4,  fecha: new Date('2021-01-01'), tipo: 'PLAZO FIJO' },
        { numero: 5,  fecha: new Date('2021-07-01'), tipo: 'PLAZO FIJO' },
        { numero: 6,  fecha: new Date('2022-01-01'), tipo: 'PLAZO FIJO' },
        { numero: 7,  fecha: new Date('2022-07-01'), tipo: 'PLAZO FIJO' },
        { numero: 8,  fecha: new Date('2023-01-01'), tipo: 'PLAZO FIJO' },
        { numero: 9,  fecha: new Date('2023-07-01'), tipo: 'PLAZO FIJO' },
        { numero: 10, fecha: new Date('2024-01-01'), tipo: 'PLAZO FIJO' },
        { numero: 11, fecha: new Date('2024-04-01'), tipo: 'PLAZO FIJO' },
        { numero: 12, fecha: new Date('2024-09-01'), tipo: 'PLAZO FIJO' },
        { numero: 13, fecha: new Date('2025-01-01'), tipo: 'PLAZO FIJO' },
        { numero: 14, fecha: new Date('2025-07-01'), tipo: 'PLAZO FIJO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 0,
      pension_tipo: 'AFP',
      afp_nombre: 'PRIMA',
      numero_cuspp: '266561JRCRC5',
      fi_spp: '23/09/1993',
      banco_haberes: 'BCP',
      cuenta_haberes: '19195986905067',
      cci_haberes: '00219119598690506750',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110057720732743481'
    },
    {
      dni: '09599410',
      apellido_paterno: 'BORJA',
      apellido_materno: 'ARCA',
      nombres: 'MANUEL JESUS',
      fecha_nacimiento: new Date('1971-12-28'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'CHOFER DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2008-03-01'),
      fecha_ingreso_planilla: new Date('2008-03-01'),
      estado: 'PLANILLA',
      cargo_politica_salarial: null,
      direccion: 'MZ. B LT. 7 C.P.R. LAS HIGUERAS-PUENTE PIEDRA',
      movil: '913048605',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '8/16/2025',
      copia_brevete: 'A III-C',
      fecha_vencimiento_brevete: new Date('2027-07-04'),
      carnet_sanidad: '5/3/2024',
      ante_policiales_fecha_emision: new Date('2017-05-29'),
      ante_penales_fecha_emision: new Date('2017-05-29'),
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: 'X',
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: 'X',
      contratos: [
        { numero: 1, fecha: new Date('2008-03-01'), tipo: 'INDETERMINADO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 2800.00,
      asignacion_familiar: 113.00,
      pension_tipo: 'SNP',
      afp_nombre: null,
      numero_cuspp: null,
      fi_spp: null,
      banco_haberes: 'BCP',
      cuenta_haberes: '19195719679041',
      cci_haberes: '00219119571967904154',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110505540709929420'
    },
    {
      dni: '40372982',
      apellido_paterno: 'RUIZ',
      apellido_materno: 'CHILCON',
      nombres: 'JUAN DE DIOS',
      fecha_nacimiento: new Date('1979-03-08'),
      sexo: 'M',
      estado_civil: 'SOLTERO',
      nacionalidad: 'PERUANA',
      cargo_ocupacion: 'AYUDANTE DE RESIDUOS INDUSTRIALES',
      area: 'OPERACIONES',
      ubicacion: 'SEDAPAL',
      turno: null,
      fecha_ingreso: new Date('2012-07-16'),
      fecha_ingreso_planilla: new Date('2012-07-16'),
      estado: 'PLANILLA',
      cargo_politica_salarial: null,
      direccion: 'ASENT.H.CESAR VALLEJO MZ. D LT.10 LIMA-PUENTE PIEDRA',
      movil: '991641509',
      f16_ficha_registral: 'X',
      decl_jurada_domicilio: 'X',
      copia_dni: '1/7/2025',
      copia_brevete: null,
      fecha_vencimiento_brevete: null,
      carnet_sanidad: '5/4/2024',
      ante_policiales_fecha_emision: new Date('2016-06-21'),
      ante_penales_fecha_emision: null,
      ante_judiciales_fecha_emision: null,
      curriculum_vitae: 'X',
      alta_sunat: 'X',
      dni_hijos: null,
      certificados: 'C. ESTUDIOS',
      anexo_ii_contrato: null,
      contratos: [
        { numero: 1, fecha: new Date('2012-07-16'), tipo: 'INDETERMINADO' }
      ],
      hijos: { rango_0_3: 0, rango_3_6: 0, rango_6_9: 0, rango_9_12: 0 },
      remuneracion_basico: 1650.00,
      asignacion_familiar: 0,
      pension_tipo: 'SNP',
      afp_nombre: null,
      numero_cuspp: null,
      fi_spp: null,
      banco_haberes: 'BCP',
      cuenta_haberes: '19195719672034',
      cci_haberes: '00219119571967203456',
      banco_cts: 'BBVA CONTINENTAL',
      cuenta_cts: '00110057700712822687'
    }
  ];

  for (const d of empleadosData) {
    console.log(`Procesando: ${d.apellido_paterno} ${d.apellido_materno}, ${d.nombres} (${d.dni})`);

    const empleado = await prisma.empleado.create({
      data: {
        dni: d.dni,
        apellido_paterno: d.apellido_paterno,
        apellido_materno: d.apellido_materno,
        nombres: d.nombres,
        fecha_nacimiento: d.fecha_nacimiento,
        sexo: d.sexo,
        nacionalidad: d.nacionalidad,
        estado_civil: d.estado_civil
      }
    });

    await prisma.informacionLaboral.create({
      data: {
        empleado_id: empleado.id,
        tipo_empleado_id: 1,
        cargo_ocupacion: d.cargo_ocupacion,
        area: d.area,
        ubicacion: d.ubicacion,
        turno: d.turno,
        fecha_ingreso: d.fecha_ingreso,
        fecha_ingreso_planilla: d.fecha_ingreso_planilla,
        estado: d.estado,
        cargo_politica_salarial: d.cargo_politica_salarial || null,
        fecha_ceses: null
      }
    });

    await prisma.contacto.create({
      data: {
        empleado_id: empleado.id,
        direccion: d.direccion,
        telefono_movil: d.movil || null,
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
        f16_ficha_registral: d.f16_ficha_registral || null,
        decl_jurada_domicilio: d.decl_jurada_domicilio || null,
        copia_dni: d.copia_dni || null,
        copia_brevete: d.copia_brevete || null,
        fecha_vencimiento_brevete: d.fecha_vencimiento_brevete || null,
        carnet_sanidad: d.carnet_sanidad || null,
        ante_policiales_fecha_emision: d.ante_policiales_fecha_emision || null,
        ante_penales_fecha_emision: d.ante_penales_fecha_emision || null,
        ante_judiciales_fecha_emision: d.ante_judiciales_fecha_emision || null,
        curriculum_vitae: d.curriculum_vitae || null,
        alta_sunat: d.alta_sunat || null,
        dni_hijos: d.dni_hijos || null,
        certificados: d.certificados || null,
        anexo_ii_contrato: d.anexo_ii_contrato || null
      }
    });

    for (const c of d.contratos) {
      await prisma.contrato.create({
        data: {
          empleado_id: empleado.id,
          numero_contrato: c.numero,
          tipo_contrato: c.tipo,
          fecha_inicio: c.fecha,
          fecha_vencimiento: null,
          estado: 'VIGENTE',
          observaciones: null,
          salario_contrato: null
        }
      });
    }

    await prisma.fondosPension.create({
      data: {
        empleado_id: empleado.id,
        tipo_pension: d.pension_tipo,
        afp_nombre: d.afp_nombre || null,
        numero_cuspp: d.numero_cuspp || null,
        fecha_afiliacion: d.fecha_ingreso_planilla,
        comision_porcentaje: null,
        seguro_porcentaje: null,
        fondo_tipo: null,
        fondo_inversion_spp: d.fi_spp || null,
        aporte_voluntario: 0,
        estado: 'ACTIVO'
      }
    });

    await prisma.salario.create({
      data: {
        empleado_id: empleado.id,
        sueldo_basico: d.remuneracion_basico,
        asignacion_familiar: d.asignacion_familiar,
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
        fecha_vigencia_desde: d.fecha_ingreso_planilla,
        fecha_vigencia_hasta: null,
        estado: 'VIGENTE'
      }
    });

    await prisma.informacionHijos.create({
      data: {
        empleado_id: empleado.id,
        rango_0_3: d.hijos.rango_0_3,
        rango_3_6: d.hijos.rango_3_6,
        rango_6_9: d.hijos.rango_6_9,
        rango_9_12: d.hijos.rango_9_12,
        total_hijos: d.hijos.rango_0_3 + d.hijos.rango_3_6 + d.hijos.rango_6_9 + d.hijos.rango_9_12,
        fecha_actualizacion: new Date(),
        observaciones: null
      }
    });

    await prisma.informacionBancaria.create({
      data: {
        empleado_id: empleado.id,
        banco: d.banco_haberes,
        numero_cuenta: d.cuenta_haberes,
        cci: d.cci_haberes,
        banco_cts: d.banco_cts || null,
        cuenta_cts: d.cuenta_cts || null,
        cci_cts: null,
        descuento_judicial: null,
        estado: 'ACTIVO'
      }
    });

    console.log(`  -> Registrado con id: ${empleado.id}`);
  }

  console.log('Seed de empleados SEDAPAL completado');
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
    console.log('Iniciando seed de datos...');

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
    await seedEmpleadosSEDAPAL();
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

main().catch((e) => {
  console.error('Error en seed:', e);
  process.exit(1);
});
