import type {
  CreacionEmpleadoRequest,
  EmpleadoCreacionMasiva,
  ResumenCreacionMasiva,
  ResultadoCreacionEmpleado,
  ResultadoCreacionIndividualMasiva,
} from '../../types/empleado.types';
import { prisma } from '../prisma';
import {
  dateToPrismaDateOnly,
  esDniValido,
  normalizarDni,
  parsearDecimal,
  parsearFecha,
  parsearFechaIngresoFormato,
} from './helpers';

export const crearEmpleado = async (
  datosEmpleado: CreacionEmpleadoRequest
): Promise<ResultadoCreacionEmpleado> => {
  const errores: string[] = [];

  try {
    const camposRequeridos = [
      'dni',
      'estado',
      'nacionalidad',
      'apellido_paterno',
      'nombres',
    ];

    for (const campo of camposRequeridos) {
      if (!datosEmpleado[campo] || String(datosEmpleado[campo]).trim() === '') {
        errores.push(`El campo "${campo}" es requerido`);
      }
    }

    if (errores.length > 0) {
      return {
        success: false,
        dni: datosEmpleado.dni || '',
        nombre_completo: 'Datos incompletos',
        mensaje: 'Faltan campos requeridos',
        errores,
      };
    }

    const dni = normalizarDni(datosEmpleado.dni);

    if (!esDniValido(dni)) {
      return {
        success: false,
        dni,
        nombre_completo: 'DNI invalido',
        mensaje: 'El DNI debe tener 8 o 9 digitos numericos',
        errores: ['DNI invalido'],
      };
    }

    const empleadoExistente = await prisma.empleado.findUnique({
      where: { dni },
    });

    if (empleadoExistente) {
      return {
        success: false,
        dni,
        nombre_completo: `${empleadoExistente.apellido_paterno} ${empleadoExistente.apellido_materno}, ${empleadoExistente.nombres}`,
        mensaje: 'El DNI ya existe en la base de datos',
        errores: ['DNI duplicado'],
      };
    }

    const apellidoPaterno = String(datosEmpleado.apellido_paterno).trim();
    const apellidoMaterno = String(datosEmpleado.apellido_materno).trim();
    const nombres = String(datosEmpleado.nombres).trim();
    const nombreCompleto = `${apellidoPaterno} ${apellidoMaterno}, ${nombres}`;

    const datosEmpleadoBase: any = {
      dni,
      apellido_paterno: apellidoPaterno,
      apellido_materno: apellidoMaterno,
      nombres,
      nacionalidad: String(datosEmpleado.nacionalidad).trim(),
      fecha_nacimiento: new Date('1990-01-01'),
    };

    if (datosEmpleado.sexo) {
      const sexo = String(datosEmpleado.sexo).trim().toUpperCase();
      if (sexo === 'M' || sexo === 'F') {
        datosEmpleadoBase.sexo = sexo;
      }
    }

    if (datosEmpleado.fecha_nacimiento) {
      const fechaNacimiento = parsearFecha(datosEmpleado.fecha_nacimiento);
      if (fechaNacimiento) {
        datosEmpleadoBase.fecha_nacimiento = fechaNacimiento;
      }
    }

    if (datosEmpleado.estado_civil) {
      datosEmpleadoBase.estado_civil = String(datosEmpleado.estado_civil).trim();
    }

    const nuevoEmpleado = await prisma.empleado.create({
      data: datosEmpleadoBase,
    });

    console.log(`Empleado creado con ID: ${nuevoEmpleado.id}`);

    let tipoEmpleadoId = datosEmpleado.tipo_empleado_id || 1;

    const tiposValidos = ['OPERATIVO', 'ADMINISTRATIVO', 'CESADO'];
    const tipoFromExplicito = datosEmpleado.tipo_empleado
      ? String(datosEmpleado.tipo_empleado).trim().toUpperCase()
      : '';
    const tipoFromEstado = datosEmpleado.estado
      ? String(datosEmpleado.estado).trim().toUpperCase()
      : '';
    const tipoFinal = tiposValidos.includes(tipoFromExplicito)
      ? tipoFromExplicito
      : tiposValidos.includes(tipoFromEstado)
      ? tipoFromEstado
      : null;

    if (tipoFinal) {
      const tipoEncontrado = await prisma.tipoEmpleado.findFirst({
        where: { nombre: tipoFinal },
      });
      if (tipoEncontrado) tipoEmpleadoId = tipoEncontrado.id;
    }

    const datosInformacionLaboral: any = {
      empleado_id: nuevoEmpleado.id,
      tipo_empleado_id: tipoEmpleadoId,
      cargo_ocupacion: datosEmpleado.cargo_ocupacion
        ? String(datosEmpleado.cargo_ocupacion).trim()
        : 'SIN ESPECIFICAR',
      area: datosEmpleado.area
        ? String(datosEmpleado.area).trim()
        : 'SIN ESPECIFICAR',
      ubicacion: datosEmpleado.ubicacion
        ? String(datosEmpleado.ubicacion).trim()
        : 'SIN ESPECIFICAR',
      fecha_ingreso: new Date(),
      estado: String(datosEmpleado.estado).trim().toUpperCase(),
    };

    if (datosEmpleado.turno) {
      datosInformacionLaboral.turno = String(datosEmpleado.turno).trim();
    }

    if (datosEmpleado.fecha_ingreso) {
      const fechaIngreso = parsearFecha(datosEmpleado.fecha_ingreso);
      if (fechaIngreso) {
        datosInformacionLaboral.fecha_ingreso = dateToPrismaDateOnly(fechaIngreso);
      }
    }

    if (datosEmpleado.fecha_ingreso_planilla) {
      const fechaIngresoPlanilla = parsearFechaIngresoFormato(
        datosEmpleado.fecha_ingreso_planilla
      );
      if (fechaIngresoPlanilla) {
        datosInformacionLaboral.fecha_ingreso_planilla = dateToPrismaDateOnly(fechaIngresoPlanilla);
      }
    }

    if (datosEmpleado.cargo_politica_salarial) {
      datosInformacionLaboral.cargo_politica_salarial = String(
        datosEmpleado.cargo_politica_salarial
      ).trim();
    }

    if (datosEmpleado.fecha_ceses) {
      const fechaCeses = parsearFechaIngresoFormato(datosEmpleado.fecha_ceses);
      if (fechaCeses) {
        datosInformacionLaboral.fecha_ceses = dateToPrismaDateOnly(fechaCeses);
      }
    }

    await prisma.informacionLaboral.create({
      data: datosInformacionLaboral,
    });

    console.log('Informacion laboral creada');

    const datosContacto: any = {
      empleado_id: nuevoEmpleado.id,
      direccion: datosEmpleado.direccion
        ? String(datosEmpleado.direccion).trim()
        : 'SIN ESPECIFICAR',
    };

    if (datosEmpleado.movil) {
      datosContacto.telefono_movil = String(datosEmpleado.movil).trim();
    }

    await prisma.contacto.create({
      data: datosContacto,
    });

    console.log('Contacto creado');

    await prisma.documentacion.create({
      data: {
        empleado_id: nuevoEmpleado.id,
      },
    });

    console.log('Documentacion creada (registro base)');

    const tieneDocumentacion = [
      'f_16_ficha_registral',
      'decl_jurada_domicilio',
      'copia_dni',
      'copia_brevete',
      'carnet_sanidad',
      'curriculum_vitae',
      'alta_sunat',
      'dni_hijos',
      'certificados',
      'anexo_ii_contrato',
    ].some(campo => campo in datosEmpleado && datosEmpleado[campo]);

    if (tieneDocumentacion) {
      const actualizacionesDoc: any = {};

      const camposDocumentacion = [
        'f_16_ficha_registral',
        'decl_jurada_domicilio',
        'copia_dni',
        'copia_brevete',
        'carnet_sanidad',
        'curriculum_vitae',
        'alta_sunat',
        'dni_hijos',
        'certificados',
        'anexo_ii_contrato',
      ];

      for (const campo of camposDocumentacion) {
        if (campo in datosEmpleado && datosEmpleado[campo]) {
          const campoBD =
            campo === 'f_16_ficha_registral' ? 'f16_ficha_registral' : campo;
          actualizacionesDoc[campoBD] = String(datosEmpleado[campo]).trim();
        }
      }

      if (datosEmpleado.fecha_vencimiento_brevete) {
        const fecha = parsearFechaIngresoFormato(
          datosEmpleado.fecha_vencimiento_brevete
        );
        if (fecha) {
          actualizacionesDoc.fecha_vencimiento_brevete = fecha;
        }
      }

      const camposFechas = [
        'ante_policiales_fecha_emision',
        'ante_penales_fecha_emision',
        'ante_judiciales_fecha_emision',
      ];

      for (const campo of camposFechas) {
        if (campo in datosEmpleado && datosEmpleado[campo]) {
          const fecha = parsearFecha(datosEmpleado[campo]);
          if (fecha) {
            actualizacionesDoc[campo] = fecha;
          }
        }
      }

      if (Object.keys(actualizacionesDoc).length > 0) {
        await prisma.documentacion.update({
          where: { empleado_id: nuevoEmpleado.id },
          data: actualizacionesDoc,
        });
        console.log('Documentacion actualizada con datos proporcionados');
      }
    }

    for (let i = 1; i <= 17; i++) {
      const campoContrato = `contrato_${i}`;
      if (campoContrato in datosEmpleado && datosEmpleado[campoContrato]) {
        const valorContrato = datosEmpleado[campoContrato];

        if (valorContrato === 'INDETERMINADO') {
          await prisma.contrato.create({
            data: {
              empleado_id: nuevoEmpleado.id,
              numero_contrato: i,
              tipo_contrato: 'INDETERMINADO',
              fecha_inicio: new Date(),
              estado: 'VIGENTE',
            },
          });
        } else {
          const fechaInicio = parsearFechaIngresoFormato(valorContrato);
          if (fechaInicio) {
            await prisma.contrato.create({
              data: {
                empleado_id: nuevoEmpleado.id,
                numero_contrato: i,
                tipo_contrato: 'PLAZO FIJO',
                fecha_inicio: fechaInicio,
                estado: 'VIGENTE',
              },
            });
          }
        }
      }
    }

    await prisma.informacionHijos.create({
      data: {
        empleado_id: nuevoEmpleado.id,
        rango_0_3: 0,
        rango_3_6: 0,
        rango_6_9: 0,
        rango_9_12: 0,
        total_hijos: 0,
        fecha_actualizacion: new Date(),
      },
    });

    console.log('Informacion de hijos creada (registro base)');

    const rangosHijos = ['0_3', '3_6', '6_9', '9_12'];
    const tieneHijos = rangosHijos.some(
      rango => rango in datosEmpleado && datosEmpleado[rango]
    );

    if (tieneHijos) {
      const actualizacionesHijos: any = {
        rango_0_3: datosEmpleado['0_3'] || 0,
        rango_3_6: datosEmpleado['3_6'] || 0,
        rango_6_9: datosEmpleado['6_9'] || 0,
        rango_9_12: datosEmpleado['9_12'] || 0,
        fecha_actualizacion: new Date(),
      };

      actualizacionesHijos.total_hijos =
        actualizacionesHijos.rango_0_3 +
        actualizacionesHijos.rango_3_6 +
        actualizacionesHijos.rango_6_9 +
        actualizacionesHijos.rango_9_12;

      await prisma.informacionHijos.update({
        where: { empleado_id: nuevoEmpleado.id },
        data: actualizacionesHijos,
      });

      console.log('Informacion de hijos actualizada con datos proporcionados');
    }

    const datosSalarioBase: any = {
      empleado_id: nuevoEmpleado.id,
      sueldo_basico: 0,
      fecha_vigencia_desde: new Date(),
      estado: 'VIGENTE',
    };

    if (datosEmpleado.remuneracion_basico) {
      const sueldo = parsearDecimal(datosEmpleado.remuneracion_basico);
      if (sueldo !== null) {
        datosSalarioBase.sueldo_basico = sueldo;
      }
    }

    if (datosEmpleado.asignacion_familiar) {
      const asignacion = parsearDecimal(datosEmpleado.asignacion_familiar);
      if (asignacion !== null) {
        datosSalarioBase.asignacion_familiar = asignacion;
      }
    }

    await prisma.salario.create({
      data: datosSalarioBase,
    });

    console.log('Salario creado (registro base)');

    const datosFondosBase: any = {
      empleado_id: nuevoEmpleado.id,
      tipo_pension: 'SNP',
      estado: 'ACTIVO',
    };

    if (datosEmpleado.afp) {
      const afpRaw = String(datosEmpleado.afp).trim().toUpperCase();
      if (afpRaw === 'SNP' || afpRaw === 'JUBILADO') {
        datosFondosBase.tipo_pension = afpRaw;
      } else {
        datosFondosBase.tipo_pension = 'SPP';
        datosFondosBase.afp_nombre = String(datosEmpleado.afp).trim();
      }
    }

    if (datosEmpleado.scui_spp) {
      datosFondosBase.numero_cuspp = String(datosEmpleado.scui_spp).trim();
    }

    if (datosEmpleado.comision) {
      const comisionRaw = String(datosEmpleado.comision).trim().toUpperCase();
      const comision = parsearDecimal(comisionRaw);
      if (comision !== null) {
        datosFondosBase.comision_porcentaje = comision;
      } else if (comisionRaw) {
        datosFondosBase.fondo_tipo = comisionRaw;
      }
    }

    if (datosEmpleado.fi_spp) {
      const fiSppRaw = String(datosEmpleado.fi_spp).trim();
      const fechaAfiliacion = parsearFechaIngresoFormato(fiSppRaw);
      if (fechaAfiliacion) {
        datosFondosBase.fecha_afiliacion = fechaAfiliacion;
      } else if (fiSppRaw) {
        datosFondosBase.fondo_inversion_spp = fiSppRaw;
      }
    }

    await prisma.fondosPension.create({
      data: datosFondosBase,
    });

    console.log('Fondos de pension creados (registro base)');

    const datosBancariosBase: any = {
      empleado_id: nuevoEmpleado.id,
      banco: 'SIN ESPECIFICAR',
      numero_cuenta: '0000000000',
      cci: '00000000000000000000',
      estado: 'ACTIVO',
    };

    if (datosEmpleado.banco_cuenta_haberes) {
      datosBancariosBase.banco = String(datosEmpleado.banco_cuenta_haberes).trim();
    }

    if (datosEmpleado.cuenta_haberes) {
      datosBancariosBase.numero_cuenta = String(
        datosEmpleado.cuenta_haberes
      ).trim();
    }

    if (datosEmpleado.cci_cuenta_haberes) {
      datosBancariosBase.cci = String(datosEmpleado.cci_cuenta_haberes).trim();
    }

    if (datosEmpleado.banco_cts) {
      datosBancariosBase.banco_cts = String(datosEmpleado.banco_cts).trim();
    }

    if (datosEmpleado.cuenta_cts) {
      datosBancariosBase.cuenta_cts = String(datosEmpleado.cuenta_cts).trim();
    }

    if (datosEmpleado.cci_cts) {
      datosBancariosBase.cci_cts = String(datosEmpleado.cci_cts).trim();
    }

    await prisma.informacionBancaria.create({
      data: datosBancariosBase,
    });

    console.log('Informacion bancaria creada (registro base)');

    const tipoEmpleadoPeriodo =
      datosEmpleado.estado && String(datosEmpleado.estado).trim().toUpperCase() !== 'CESADO'
        ? String(datosEmpleado.estado).trim().toUpperCase()
        : null;

    const fechaFinPeriodo =
      datosInformacionLaboral.fecha_ceses instanceof Date
        ? datosInformacionLaboral.fecha_ceses
        : null;

    await prisma.periodoLaboral.create({
      data: {
        empleado_id: nuevoEmpleado.id,
        numero_periodo: 1,
        tipo_periodo: 'INICIAL',
        tipo_empleado: tipoEmpleadoPeriodo,
        fecha_inicio: datosInformacionLaboral.fecha_ingreso,
        fecha_fin: fechaFinPeriodo,
      },
    });

    console.log('Periodo laboral inicial creado');

    return {
      success: true,
      empleado_id: nuevoEmpleado.id,
      dni,
      nombre_completo: nombreCompleto,
      mensaje: 'Empleado creado exitosamente con todas sus relaciones',
    };
  } catch (error) {
    console.error('Error al crear empleado:', error);

    return {
      success: false,
      dni: datosEmpleado.dni || '',
      nombre_completo: 'Error al procesar',
      mensaje: 'Error interno al crear empleado',
      errores: [error instanceof Error ? error.message : 'Error desconocido'],
    };
  }
};

export const crearEmpleadosMasivamente = async (
  empleados: EmpleadoCreacionMasiva[]
): Promise<ResumenCreacionMasiva> => {
  const tiempoInicio = Date.now();
  const detalles: ResultadoCreacionIndividualMasiva[] = [];
  const erroresGenerales: string[] = [];

  let exitosos = 0;
  let conErrores = 0;
  let dniDuplicadosEnBD = 0;

  console.log(`Iniciando creacion masiva de ${empleados.length} empleados`);

  const dnisAVerificar = empleados.map(e => e.dni);
  const empleadosExistentes = await prisma.empleado.findMany({
    where: {
      dni: {
        in: dnisAVerificar,
      },
    },
    select: {
      dni: true,
      apellido_paterno: true,
      apellido_materno: true,
      nombres: true,
    },
  });

  const dnisDuplicados = new Set(empleadosExistentes.map(e => e.dni));

  console.log(`DNIs existentes en BD: ${dnisDuplicados.size}`);
  if (dnisDuplicados.size > 0) {
    console.log('[CREACION MASIVA] DNIs detectados como duplicados en BD:');
    for (const empleadoExistente of empleadosExistentes) {
      console.log(
        `  DNI ${empleadoExistente.dni} | ${empleadoExistente.apellido_paterno} ${empleadoExistente.apellido_materno}, ${empleadoExistente.nombres}`
      );
    }
  }

  for (const empleadoData of empleados) {
    const errores: string[] = [];
    const advertencias: string[] = [];
    const dni = empleadoData.dni;
    const nombreCompleto = `${empleadoData.apellido_paterno || ''} ${
      empleadoData.apellido_materno || ''
    }, ${empleadoData.nombres || ''}`;

    if (dnisDuplicados.has(dni)) {
      console.log(
        `[CREACION SKIP] Fila ${empleadoData.fila_excel} | DNI ${dni} | ${nombreCompleto.trim()} → ya existe en BD`
      );
      dniDuplicadosEnBD++;
      detalles.push({
        dni,
        nombre_completo: nombreCompleto,
        fila_excel: empleadoData.fila_excel,
        creado: false,
        errores: ['El DNI ya existe en la base de datos'],
        advertencias: [],
      });
      conErrores++;
      continue;
    }

    try {
      const resultado = await crearEmpleado(empleadoData);

      if (resultado.success && resultado.empleado_id !== undefined) {
        console.log(
          `[CREACION OK] Fila ${empleadoData.fila_excel} | DNI ${dni} | ${resultado.nombre_completo.trim()} | empleado_id=${resultado.empleado_id}`
        );
        exitosos++;
        detalles.push({
          dni,
          nombre_completo: resultado.nombre_completo,
          fila_excel: empleadoData.fila_excel,
          creado: true,
          empleado_id: resultado.empleado_id,
          errores: [],
          advertencias: [],
        });
      } else if (resultado.success && resultado.empleado_id === undefined) {
        console.warn(
          `[CREACION WARN] Fila ${empleadoData.fila_excel} | DNI ${dni} | ${nombreCompleto.trim()} → creado sin empleado_id en respuesta`
        );
        conErrores++;
        detalles.push({
          dni,
          nombre_completo: nombreCompleto,
          fila_excel: empleadoData.fila_excel,
          creado: false,
          errores: ['Empleado creado pero no se obtuvo ID'],
          advertencias: [],
        });
      } else {
        conErrores++;
        const erroresDetalle = resultado.errores || [resultado.mensaje];
        console.error(`[CREACION ERROR] Fila ${empleadoData.fila_excel} | DNI ${dni} | ${nombreCompleto.trim()} → ${erroresDetalle.join('; ')}`);
        detalles.push({
          dni,
          nombre_completo: nombreCompleto,
          fila_excel: empleadoData.fila_excel,
          creado: false,
          errores: erroresDetalle,
          advertencias: [],
        });
      }
    } catch (error) {
      conErrores++;
      const mensajeError = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[CREACION ERROR] Fila ${empleadoData.fila_excel} | DNI ${dni} | ${nombreCompleto.trim()} → ${mensajeError}`);
      detalles.push({
        dni,
        nombre_completo: nombreCompleto,
        fila_excel: empleadoData.fila_excel,
        creado: false,
        errores: [mensajeError],
        advertencias: [],
      });
    }
  }

  const tiempoTotal = Date.now() - tiempoInicio;

  console.log(
    `Creacion masiva completada: ${exitosos} exitosos, ${conErrores} con errores`
  );

  if (conErrores > 0) {
    const fallidos = detalles.filter(d => !d.creado);
    console.log('\n========== RESUMEN DE ERRORES ==========');
    for (const f of fallidos) {
      console.log(`  Fila ${f.fila_excel} | ${f.dni} | ${f.nombre_completo.trim()} → ${f.errores.join('; ')}`);
    }
    console.log('========================================\n');
  }

  return {
    total_procesados: empleados.length,
    exitosos,
    con_errores: conErrores,
    dni_duplicados_en_bd: dniDuplicadosEnBD,
    dni_duplicados_en_archivo: 0,
    detalle_dni_duplicados_en_archivo: [],
    detalles,
    errores_generales: erroresGenerales,
    tiempo_procesamiento_ms: tiempoTotal,
  };
};
