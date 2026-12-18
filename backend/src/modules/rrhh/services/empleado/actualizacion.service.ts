import type {
  ActualizacionEmpleadoIndividual,
  CambioDetectado,
  ResultadoActualizacionEmpleado,
  ResumenActualizacionMasiva,
  ResultadoActualizacionIndividual,
} from '../../types/empleado.types';
import { EmpleadoActualizacion } from '../excelUpdateProcessor.service';
import { prisma } from '../prisma';
import {
  dateToPrismaDateOnly,
  esValorContratoVacio,
  normalizarDni,
  normalizarFechaSinHora,
  parsearDecimal,
  parsearFecha,
  parsearFechaIngresoFormato,
  sonFechasMismoDia,
} from './helpers';

const ASIGNACION_FAMILIAR_MONTO = 113;

const tieneHijosEnRangos = (rangos: Array<number | null | undefined>): boolean => {
  return rangos.some((valor) => (valor ?? 0) > 0);
};

const resolverAsignacionFamiliarObjetivo = (
  rangos: Array<number | null | undefined>,
  valorImportado: unknown,
  valorActual: number | null
): number | null => {
  if (tieneHijosEnRangos(rangos)) {
    return ASIGNACION_FAMILIAR_MONTO;
  }

  const valorImportadoParseado = parsearDecimal(valorImportado);
  if (valorImportadoParseado !== null) {
    return valorImportadoParseado;
  }

  return valorActual;
};

export const actualizarEmpleadosDesdeExcel = async (
  empleadosExcel: EmpleadoActualizacion[],
  tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
): Promise<ResumenActualizacionMasiva> => {
  const tiempoInicio = Date.now();
  const detalles: ResultadoActualizacionEmpleado[] = [];
  const erroresGenerales: string[] = [];

  let exitosos = 0;
  let conErrores = 0;
  let sinCambios = 0;

  for (const empleadoExcel of empleadosExcel) {
    const resultado = await actualizarEmpleadoIndividual(
      empleadoExcel,
      tipoMatriz
    );
    detalles.push(resultado);

    if (resultado.actualizado) {
      if (resultado.cambios.length > 0) {
        exitosos++;
      } else {
        sinCambios++;
      }
    } else {
      conErrores++;
    }
  }

  const tiempoTotal = Date.now() - tiempoInicio;

  return {
    total_procesados: empleadosExcel.length,
    exitosos,
    con_errores: conErrores,
    sin_cambios: sinCambios,
    detalles,
    errores_generales: erroresGenerales,
    tiempo_procesamiento_ms: tiempoTotal,
  };
};

const actualizarEmpleadoIndividual = async (
  empleadoExcel: EmpleadoActualizacion,
  tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
): Promise<ResultadoActualizacionEmpleado> => {
  const cambios: CambioDetectado[] = [];
  const errores: string[] = [];

  const dniSeguro = normalizarDni(empleadoExcel.dni);
  const apellidoPaternoSeguro = empleadoExcel.apellido_paterno ?? '';
  const apellidoMaternoSeguro = empleadoExcel.apellido_materno ?? '';
  const nombresSeguro = empleadoExcel.nombres ?? '';
  const nombreCompleto = `${apellidoPaternoSeguro} ${apellidoMaternoSeguro}, ${nombresSeguro}`;

  try {
    if (!dniSeguro) {
      return {
        dni: '',
        nombre_completo: 'DNI no proporcionado',
        fila_excel: empleadoExcel.fila_excel,
        actualizado: false,
        cambios: [],
        errores: ['DNI no proporcionado en el archivo'],
      };
    }

    const empleadoBD = await prisma.empleado.findUnique({
      where: { dni: dniSeguro },
      include: {
        informacion_laboral: true,
        contacto: true,
        documentacion: true,
        contratos: {
          where: { periodo_laboral_id: null },
          orderBy: { numero_contrato: 'asc' },
        },
        informacion_hijos: true,
        salarios: {
          where: {
            estado: 'VIGENTE',
          },
          orderBy: {
            fecha_vigencia_desde: 'desc',
          },
          take: 1,
        },
        fondos_pension: true,
        informacion_bancaria: true,
      },
    });

    if (!empleadoBD) {
      return {
        dni: dniSeguro,
        nombre_completo: nombreCompleto,
        fila_excel: empleadoExcel.fila_excel,
        actualizado: false,
        cambios: [],
        errores: ['Empleado no encontrado en la base de datos'],
      };
    }

    await detectarYAplicarCambiosEmpleado(empleadoBD, empleadoExcel, cambios);
    await detectarYAplicarCambiosInformacionLaboral(
      empleadoBD,
      empleadoExcel,
      cambios
    );
    await detectarYAplicarCambiosContacto(empleadoBD, empleadoExcel, cambios);
    await detectarYAplicarCambiosDocumentacion(
      empleadoBD,
      empleadoExcel,
      cambios
    );
    await detectarYAplicarCambiosContratos(empleadoBD, empleadoExcel, cambios);

    if (tipoMatriz === 'OPERATIVO' || tipoMatriz === 'ADMINISTRATIVO') {
      await detectarYAplicarCambiosHijos(empleadoBD, empleadoExcel, cambios);
    }

    if (tipoMatriz === 'CESADO') {
      await detectarYAplicarCambiosFechaCeses(empleadoBD, empleadoExcel, cambios);
    }

    await detectarYAplicarCambiosSalarios(empleadoBD, empleadoExcel, cambios);
    await detectarYAplicarCambiosFondosPension(empleadoBD, empleadoExcel, cambios);
    await detectarYAplicarCambiosInformacionBancaria(
      empleadoBD,
      empleadoExcel,
      cambios
    );

    return {
      dni: dniSeguro,
      nombre_completo: `${empleadoBD.apellido_paterno} ${empleadoBD.apellido_materno}, ${empleadoBD.nombres}`,
      fila_excel: empleadoExcel.fila_excel,
      actualizado: true,
      cambios,
      errores,
    };
  } catch (error) {
    console.error(`Error al actualizar empleado ${dniSeguro}:`, error);

    return {
      dni: dniSeguro,
      nombre_completo: nombreCompleto,
      fila_excel: empleadoExcel.fila_excel,
      actualizado: false,
      cambios: [],
      errores: [error instanceof Error ? error.message : 'Error desconocido'],
    };
  }
};

const detectarYAplicarCambiosEmpleado = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  const actualizaciones: any = {};

  const camposBasicos = [
    'apellido_paterno',
    'apellido_materno',
    'nombres',
    'nacionalidad',
    'sexo',
    'estado_civil',
  ];

  camposBasicos.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];
    const valorBD = empleadoBD[campo];

    if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
      cambios.push({
        campo,
        valorAnterior: valorBD,
        valorNuevo: valorExcel,
        tabla: 'empleados',
      });
      actualizaciones[campo] = valorExcel;
    }
  });

  if (empleadoExcel.fecha_nacimiento) {
    const fechaExcel = parsearFecha(empleadoExcel.fecha_nacimiento);
    if (fechaExcel) {
      const fechaBD = empleadoBD.fecha_nacimiento
        ? new Date(empleadoBD.fecha_nacimiento)
        : null;
      if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
        cambios.push({
          campo: 'fecha_nacimiento',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'empleados',
        });
        actualizaciones.fecha_nacimiento = fechaExcel;
      }
    }
  }

  if (Object.keys(actualizaciones).length > 0) {
    await prisma.empleado.update({
      where: { id: empleadoBD.id },
      data: actualizaciones,
    });
  }
};

const detectarYAplicarCambiosInformacionLaboral = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  if (!empleadoBD.informacion_laboral) return;

  const actualizaciones: any = {};

  const camposLaborales = [
    'cargo_ocupacion',
    'area',
    'ubicacion',
    'turno',
    'estado',
    'cargo_politica_salarial',
  ];

  camposLaborales.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];
    const valorBD = (empleadoBD.informacion_laboral as any)[campo];

    if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
      cambios.push({
        campo,
        valorAnterior: valorBD,
        valorNuevo: valorExcel,
        tabla: 'informacion_laboral',
      });
      actualizaciones[campo] = valorExcel;
    }
  });

  if (empleadoExcel.fecha_ingreso) {
    const fechaExcel = parsearFecha(empleadoExcel.fecha_ingreso);
    if (fechaExcel) {
      const fechaBD = empleadoBD.informacion_laboral.fecha_ingreso
        ? new Date(empleadoBD.informacion_laboral.fecha_ingreso)
        : null;
      if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
        cambios.push({
          campo: 'fecha_ingreso',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'informacion_laboral',
        });
        actualizaciones.fecha_ingreso = dateToPrismaDateOnly(fechaExcel);
      }
    }
  }

  if (empleadoExcel.fecha_ingreso_planilla) {
    const fechaExcel = parsearFechaIngresoFormato(
      empleadoExcel.fecha_ingreso_planilla
    );
    if (fechaExcel) {
      const fechaBD = empleadoBD.informacion_laboral.fecha_ingreso_planilla
        ? new Date(empleadoBD.informacion_laboral.fecha_ingreso_planilla)
        : null;
      if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
        cambios.push({
          campo: 'fecha_ingreso_planilla',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'informacion_laboral',
        });
        actualizaciones.fecha_ingreso_planilla = dateToPrismaDateOnly(fechaExcel);
      }
    }
  }

  if (empleadoExcel.fecha_ceses) {
    const fechaExcel = parsearFechaIngresoFormato(empleadoExcel.fecha_ceses);
    if (fechaExcel) {
      const fechaBD = empleadoBD.informacion_laboral.fecha_ceses
        ? new Date(empleadoBD.informacion_laboral.fecha_ceses)
        : null;
      if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
        cambios.push({
          campo: 'fecha_ceses',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'informacion_laboral',
        });
        actualizaciones.fecha_ceses = dateToPrismaDateOnly(fechaExcel);
      }
    }
  }

  if (Object.keys(actualizaciones).length > 0) {
    await prisma.informacionLaboral.update({
      where: { id: empleadoBD.informacion_laboral.id },
      data: actualizaciones,
    });
  }
};

const detectarYAplicarCambiosContacto = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  if (!empleadoBD.contacto) return;

  const actualizaciones: any = {};

  const camposContacto = ['direccion', 'movil'];

  camposContacto.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];
    const campoBD = campo === 'movil' ? 'telefono_movil' : campo;
    const valorBD = (empleadoBD.contacto as any)[campoBD];

    if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
      cambios.push({
        campo: campoBD,
        valorAnterior: valorBD,
        valorNuevo: valorExcel,
        tabla: 'contacto',
      });
      actualizaciones[campoBD] = valorExcel;
    }
  });

  if (Object.keys(actualizaciones).length > 0) {
    await prisma.contacto.update({
      where: { id: empleadoBD.contacto.id },
      data: actualizaciones,
    });
  }
};

const detectarYAplicarCambiosDocumentacion = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  if (!empleadoBD.documentacion) return;

  const actualizaciones: any = {};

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

  camposDocumentacion.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];
    const campoBD = campo === 'f_16_ficha_registral' ? 'f16_ficha_registral' : campo;
    const valorBD = (empleadoBD.documentacion as any)[campoBD];

    if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
      cambios.push({
        campo: campoBD,
        valorAnterior: valorBD,
        valorNuevo: valorExcel,
        tabla: 'documentacion',
      });
      actualizaciones[campoBD] = valorExcel;
    }
  });

  if (empleadoExcel.fecha_vencimiento_brevete) {
    const fechaExcel = parsearFechaIngresoFormato(
      empleadoExcel.fecha_vencimiento_brevete
    );
    if (fechaExcel) {
      const fechaBD = empleadoBD.documentacion.fecha_vencimiento_brevete
        ? new Date(empleadoBD.documentacion.fecha_vencimiento_brevete)
        : null;
      if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
        cambios.push({
          campo: 'fecha_vencimiento_brevete',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'documentacion',
        });
        actualizaciones.fecha_vencimiento_brevete = fechaExcel;
      }
    }
  }

  const camposFechas = [
    'ante_policiales_fecha_emision',
    'ante_penales_fecha_emision',
    'ante_judiciales_fecha_emision',
  ];

  camposFechas.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];
    if (valorExcel) {
      const fechaExcel = parsearFecha(valorExcel);
      if (fechaExcel) {
        const fechaBD = (empleadoBD.documentacion as any)[campo]
          ? new Date((empleadoBD.documentacion as any)[campo])
          : null;
        const fechaExcelNormalizada = normalizarFechaSinHora(fechaExcel);
        const fechaBDNormalizada = normalizarFechaSinHora(fechaBD);

        if (!fechaBDNormalizada || !sonFechasMismoDia(fechaExcelNormalizada, fechaBDNormalizada)) {
          cambios.push({
            campo,
            valorAnterior: fechaBDNormalizada,
            valorNuevo: fechaExcelNormalizada,
            tabla: 'documentacion',
          });
          actualizaciones[campo] = fechaExcelNormalizada;
        }
      }
    }
  });

  if (Object.keys(actualizaciones).length > 0) {
    await prisma.documentacion.update({
      where: { id: empleadoBD.documentacion.id },
      data: actualizaciones,
    });
  }
};

const detectarYAplicarCambiosContratos = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  for (let i = 1; i <= 17; i++) {
    const campoContrato = `contrato_${i}`;
    const valorExcel = (empleadoExcel as any)[campoContrato];

    if (valorExcel !== undefined && valorExcel !== null) {
      if (esValorContratoVacio(valorExcel)) {
        continue;
      }

      const contratoBD = empleadoBD.contratos.find((c: any) => c.numero_contrato === i);

      if (valorExcel === 'INDETERMINADO') {
        if (!contratoBD) {
          await prisma.contrato.create({
            data: {
              empleado_id: empleadoBD.id,
              numero_contrato: i,
              tipo_contrato: 'INDETERMINADO',
              fecha_inicio: new Date(),
              estado: 'VIGENTE',
            },
          });
          cambios.push({
            campo: campoContrato,
            valorAnterior: null,
            valorNuevo: 'INDETERMINADO',
            tabla: 'contratos',
          });
        } else if (contratoBD.tipo_contrato !== 'INDETERMINADO') {
          await prisma.contrato.update({
            where: { id: contratoBD.id },
            data: { tipo_contrato: 'INDETERMINADO', fecha_vencimiento: null },
          });
          cambios.push({
            campo: campoContrato,
            valorAnterior: contratoBD.tipo_contrato,
            valorNuevo: 'INDETERMINADO',
            tabla: 'contratos',
          });
        }
      } else {
        const fechaExcel = parsearFechaIngresoFormato(valorExcel);
        if (fechaExcel) {
          if (!contratoBD) {
            await prisma.contrato.create({
              data: {
                empleado_id: empleadoBD.id,
                numero_contrato: i,
                tipo_contrato: 'PLAZO FIJO',
                fecha_inicio: fechaExcel,
                estado: 'VIGENTE',
              },
            });
            cambios.push({
              campo: campoContrato,
              valorAnterior: null,
              valorNuevo: fechaExcel,
              tabla: 'contratos',
            });
          } else {
            const fechaBD = contratoBD.fecha_inicio
              ? new Date(contratoBD.fecha_inicio)
              : null;
          if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
              await prisma.contrato.update({
                where: { id: contratoBD.id },
                data: { fecha_inicio: fechaExcel },
              });
              cambios.push({
                campo: campoContrato,
                valorAnterior: fechaBD,
                valorNuevo: fechaExcel,
                tabla: 'contratos',
              });
            }
          }
        }
      }
    }
  }
};

const detectarYAplicarCambiosHijos = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  const rangos = ['0_3', '3_6', '6_9', '9_12'];
  const actualizaciones: any = {};

  for (const rango of rangos) {
    const valorExcel = (empleadoExcel as any)[rango];
    if (valorExcel !== null && valorExcel !== undefined) {
      const campoBD = `rango_${rango}`;
      const valorBD = empleadoBD.informacion_hijos
        ? (empleadoBD.informacion_hijos as any)[campoBD]
        : 0;

      if (valorExcel !== valorBD) {
        cambios.push({
          campo: campoBD,
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_hijos',
        });
        actualizaciones[campoBD] = valorExcel;
      }
    }
  }

  if (Object.keys(actualizaciones).length > 0) {
    const totalHijos =
      (actualizaciones.rango_0_3 || 0) +
      (actualizaciones.rango_3_6 || 0) +
      (actualizaciones.rango_6_9 || 0) +
      (actualizaciones.rango_9_12 || 0);

    actualizaciones.total_hijos = totalHijos;
    actualizaciones.fecha_actualizacion = new Date();

    if (empleadoBD.informacion_hijos) {
      await prisma.informacionHijos.update({
        where: { id: empleadoBD.informacion_hijos.id },
        data: actualizaciones,
      });
    } else {
      await prisma.informacionHijos.create({
        data: {
          empleado_id: empleadoBD.id,
          ...actualizaciones,
        },
      });
    }
  }
};

const detectarYAplicarCambiosFechaCeses = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  if (!empleadoBD.informacion_laboral) return;

  if (empleadoExcel.fecha_ceses) {
    const fechaExcel = parsearFechaIngresoFormato(empleadoExcel.fecha_ceses);
    if (fechaExcel) {
      const fechaBD = empleadoBD.informacion_laboral.fecha_ceses
        ? new Date(empleadoBD.informacion_laboral.fecha_ceses)
        : null;
      if (!fechaBD || !sonFechasMismoDia(fechaExcel, fechaBD)) {
        cambios.push({
          campo: 'fecha_ceses',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'informacion_laboral',
        });
        await prisma.informacionLaboral.update({
          where: { id: empleadoBD.informacion_laboral.id },
          data: { fecha_ceses: fechaExcel },
        });
      }
    }
  }
};

const detectarYAplicarCambiosSalarios = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  const salarioActual =
    empleadoBD.salarios && empleadoBD.salarios.length > 0
      ? empleadoBD.salarios[0]
      : null;

  const actualizaciones: any = {};

  if (empleadoExcel.remuneracion_basico) {
    const valorExcel = parsearDecimal(empleadoExcel.remuneracion_basico);
    if (valorExcel !== null) {
      const valorBD = salarioActual?.sueldo_basico
        ? Number(salarioActual.sueldo_basico)
        : null;

      if (valorBD === null || Math.abs(valorExcel - valorBD) > 0.01) {
        cambios.push({
          campo: 'sueldo_basico',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'salarios',
        });
        actualizaciones.sueldo_basico = valorExcel;
      }
    }
  }

  const rangosHijosEfectivos = [
    (empleadoExcel as any)['0_3'] ?? empleadoBD.informacion_hijos?.rango_0_3 ?? 0,
    (empleadoExcel as any)['3_6'] ?? empleadoBD.informacion_hijos?.rango_3_6 ?? 0,
    (empleadoExcel as any)['6_9'] ?? empleadoBD.informacion_hijos?.rango_6_9 ?? 0,
    (empleadoExcel as any)['9_12'] ?? empleadoBD.informacion_hijos?.rango_9_12 ?? 0,
  ];
  const valorBDAsignacion = salarioActual?.asignacion_familiar
    ? Number(salarioActual.asignacion_familiar)
    : null;

  const asignacionObjetivo = resolverAsignacionFamiliarObjetivo(
    rangosHijosEfectivos,
    empleadoExcel.asignacion_familiar,
    valorBDAsignacion
  );

  if (
    asignacionObjetivo !== null &&
    (valorBDAsignacion === null || Math.abs(asignacionObjetivo - valorBDAsignacion) > 0.01)
  ) {
    cambios.push({
      campo: 'asignacion_familiar',
      valorAnterior: valorBDAsignacion,
      valorNuevo: asignacionObjetivo,
      tabla: 'salarios',
    });
    actualizaciones.asignacion_familiar = asignacionObjetivo;
  }

  if (Object.keys(actualizaciones).length > 0) {
    if (salarioActual) {
      await prisma.salario.update({
        where: { id: salarioActual.id },
        data: actualizaciones,
      });
    } else {
      await prisma.salario.create({
        data: {
          empleado_id: empleadoBD.id,
          sueldo_basico: actualizaciones.sueldo_basico || 0,
          asignacion_familiar: actualizaciones.asignacion_familiar || 0,
          fecha_vigencia_desde: new Date(),
          estado: 'VIGENTE',
        },
      });
    }
  }
};

const detectarYAplicarCambiosFondosPension = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  const fondoPension = empleadoBD.fondos_pension;
  const actualizaciones: any = {};

  const camposFondos = ['afp', 'scui_spp', 'comision', 'fi_spp'];

  camposFondos.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];
    if (valorExcel !== null && valorExcel !== undefined) {
      if (campo === 'afp') {
        const valorBD = fondoPension?.afp_nombre || null;
        if (String(valorExcel).trim() !== valorBD) {
          cambios.push({
            campo: 'afp_nombre',
            valorAnterior: valorBD,
            valorNuevo: String(valorExcel).trim(),
            tabla: 'fondos_pension',
          });
          actualizaciones.afp_nombre = String(valorExcel).trim();
        }
      } else if (campo === 'scui_spp') {
        const valorBD = fondoPension?.numero_cuspp || null;
        if (String(valorExcel).trim() !== valorBD) {
          cambios.push({
            campo: 'numero_cuspp',
            valorAnterior: valorBD,
            valorNuevo: String(valorExcel).trim(),
            tabla: 'fondos_pension',
          });
          actualizaciones.numero_cuspp = String(valorExcel).trim();
        }
      } else if (campo === 'comision') {
        const comisionRaw = String(valorExcel).trim().toUpperCase();
        const valorDecimal = parsearDecimal(comisionRaw);
        if (valorDecimal !== null) {
          const valorBD = fondoPension?.comision_porcentaje
            ? Number(fondoPension.comision_porcentaje)
            : null;
          if (valorBD === null || Math.abs(valorDecimal - valorBD) > 0.0001) {
            cambios.push({
              campo: 'comision_porcentaje',
              valorAnterior: valorBD,
              valorNuevo: valorDecimal,
              tabla: 'fondos_pension',
            });
            actualizaciones.comision_porcentaje = valorDecimal;
          }
        } else if (comisionRaw) {
          const valorBD = fondoPension?.fondo_tipo || null;
          if (comisionRaw !== valorBD) {
            cambios.push({
              campo: 'fondo_tipo',
              valorAnterior: valorBD,
              valorNuevo: comisionRaw,
              tabla: 'fondos_pension',
            });
            actualizaciones.fondo_tipo = comisionRaw;
          }
        }
      } else if (campo === 'fi_spp') {
        const valorBD = fondoPension?.fondo_inversion_spp || null;
        if (String(valorExcel).trim() !== valorBD) {
          cambios.push({
            campo: 'fondo_inversion_spp',
            valorAnterior: valorBD,
            valorNuevo: String(valorExcel).trim(),
            tabla: 'fondos_pension',
          });
          actualizaciones.fondo_inversion_spp = String(valorExcel).trim();
        }
      }
    }
  });

  if (Object.keys(actualizaciones).length > 0) {
    if (fondoPension) {
      await prisma.fondosPension.update({
        where: { id: fondoPension.id },
        data: actualizaciones,
      });
    } else {
      const tipoPension = actualizaciones.afp_nombre ? 'SPP' : 'SNP';
      await prisma.fondosPension.create({
        data: {
          empleado_id: empleadoBD.id,
          tipo_pension: tipoPension,
          afp_nombre: actualizaciones.afp_nombre || null,
          numero_cuspp: actualizaciones.numero_cuspp || null,
          comision_porcentaje: actualizaciones.comision_porcentaje || null,
          fondo_inversion_spp: actualizaciones.fondo_inversion_spp || null,
          estado: 'ACTIVO',
        },
      });
    }
  }
};

const detectarYAplicarCambiosInformacionBancaria = async (
  empleadoBD: any,
  empleadoExcel: EmpleadoActualizacion,
  cambios: CambioDetectado[]
): Promise<void> => {
  const infoBancaria = empleadoBD.informacion_bancaria;
  const actualizaciones: any = {};

  const camposBancarios = [
    'banco_cuenta_haberes',
    'cuenta_haberes',
    'cci_cuenta_haberes',
    'banco_cts',
    'cuenta_cts',
    'cci_cts',
  ];

  camposBancarios.forEach(campo => {
    const valorExcel = (empleadoExcel as any)[campo];

    if (valorExcel !== null && valorExcel !== undefined) {
      let campoBD: string;

      if (campo === 'banco_cuenta_haberes') campoBD = 'banco';
      else if (campo === 'cuenta_haberes') campoBD = 'numero_cuenta';
      else if (campo === 'cci_cuenta_haberes') campoBD = 'cci';
      else campoBD = campo.replace('_cts', '_cts');

      const valorBD = infoBancaria ? (infoBancaria as any)[campoBD] : null;

      if (String(valorExcel).trim() !== valorBD) {
        cambios.push({
          campo: campoBD,
          valorAnterior: valorBD,
          valorNuevo: String(valorExcel).trim(),
          tabla: 'informacion_bancaria',
        });
        actualizaciones[campoBD] = String(valorExcel).trim();
      }
    }
  });

  if (Object.keys(actualizaciones).length > 0) {
    if (infoBancaria) {
      await prisma.informacionBancaria.update({
        where: { id: infoBancaria.id },
        data: actualizaciones,
      });
    } else {
      if (
        actualizaciones.banco &&
        actualizaciones.numero_cuenta &&
        actualizaciones.cci
      ) {
        await prisma.informacionBancaria.create({
          data: {
            empleado_id: empleadoBD.id,
            banco: actualizaciones.banco,
            numero_cuenta: actualizaciones.numero_cuenta,
            cci: actualizaciones.cci,
            banco_cts: actualizaciones.banco_cts || null,
            cuenta_cts: actualizaciones.cuenta_cts || null,
            cci_cts: actualizaciones.cci_cts || null,
            estado: 'ACTIVO',
          },
        });
      }
    }
  }
};

export const actualizarEmpleadoPorDni = async (
  dni: string,
  datosActualizacion: ActualizacionEmpleadoIndividual
): Promise<ResultadoActualizacionIndividual> => {
  const cambios: CambioDetectado[] = [];
  const errores: string[] = [];

  try {
    if (!dni || !/^\d{7,8}$/.test(dni)) {
      return {
        dni: dni || '',
        nombre_completo: 'DNI invalido',
        actualizado: false,
        cambios: [],
        errores: ['DNI invalido o no proporcionado'],
      };
    }

    const empleadoBD = await prisma.empleado.findUnique({
      where: { dni },
      include: {
        informacion_laboral: true,
        contacto: true,
        documentacion: true,
        contratos: {
          where: { periodo_laboral_id: null },
          orderBy: { numero_contrato: 'asc' },
        },
        informacion_hijos: true,
        salarios: {
          where: {
            estado: 'VIGENTE',
          },
          orderBy: {
            fecha_vigencia_desde: 'desc',
          },
          take: 1,
        },
        fondos_pension: true,
        informacion_bancaria: true,
      },
    });

    if (!empleadoBD) {
      return {
        dni,
        nombre_completo: 'Empleado no encontrado',
        actualizado: false,
        cambios: [],
        errores: ['Empleado no encontrado en la base de datos'],
      };
    }

    const nombreCompleto = `${empleadoBD.apellido_paterno} ${empleadoBD.apellido_materno}, ${empleadoBD.nombres}`;

    const camposBasicos = [
      'apellido_paterno',
      'apellido_materno',
      'nombres',
      'nacionalidad',
      'sexo',
      'estado_civil',
      'fecha_nacimiento',
    ];
    const actualizacionesEmpleado: any = {};

    for (const campo of camposBasicos) {
      if (campo in datosActualizacion) {
        const valorNuevo = (datosActualizacion as any)[campo];
        const valorActual = (empleadoBD as any)[campo];

        if (campo === 'fecha_nacimiento' && valorNuevo) {
          const fechaNueva = parsearFecha(valorNuevo);
          if (fechaNueva) {
            const fechaActual = empleadoBD.fecha_nacimiento
              ? new Date(empleadoBD.fecha_nacimiento)
              : null;
            if (!fechaActual || !sonFechasMismoDia(fechaNueva, fechaActual)) {
              cambios.push({
                campo,
                valorAnterior: fechaActual,
                valorNuevo: fechaNueva,
                tabla: 'empleados',
              });
              actualizacionesEmpleado[campo] = fechaNueva;
            }
          }
        } else if (
          valorNuevo !== null &&
          valorNuevo !== undefined &&
          valorNuevo !== valorActual
        ) {
          cambios.push({
            campo,
            valorAnterior: valorActual,
            valorNuevo,
            tabla: 'empleados',
          });
          actualizacionesEmpleado[campo] = valorNuevo;
        }
      }
    }

    if (Object.keys(actualizacionesEmpleado).length > 0) {
      await prisma.empleado.update({
        where: { id: empleadoBD.id },
        data: actualizacionesEmpleado,
      });
    }

    if (empleadoBD.informacion_laboral) {
      const camposLaborales = [
        'cargo_ocupacion',
        'area',
        'ubicacion',
        'turno',
        'estado',
        'cargo_politica_salarial',
        'fecha_ingreso',
        'fecha_ingreso_planilla',
        'fecha_ceses',
      ];
      const actualizacionesLaboral: any = {};

      for (const campo of camposLaborales) {
        if (campo in datosActualizacion) {
          const valorNuevo = (datosActualizacion as any)[campo];
          const valorActual = (empleadoBD.informacion_laboral as any)[campo];

          if (
            (campo === 'fecha_ingreso' ||
              campo === 'fecha_ingreso_planilla' ||
              campo === 'fecha_ceses') &&
            valorNuevo
          ) {
            const fechaNueva =
              campo === 'fecha_ingreso'
                ? parsearFecha(valorNuevo)
                : parsearFechaIngresoFormato(valorNuevo);

            if (fechaNueva) {
              const fechaActual = valorActual ? new Date(valorActual) : null;
              if (!fechaActual || !sonFechasMismoDia(fechaNueva, fechaActual)) {
                cambios.push({
                  campo,
                  valorAnterior: fechaActual,
                  valorNuevo: fechaNueva,
                  tabla: 'informacion_laboral',
                });
                actualizacionesLaboral[campo] = fechaNueva;
              }
            }
          } else if (
            valorNuevo !== null &&
            valorNuevo !== undefined &&
            valorNuevo !== valorActual
          ) {
            cambios.push({
              campo,
              valorAnterior: valorActual,
              valorNuevo,
              tabla: 'informacion_laboral',
            });
            actualizacionesLaboral[campo] = valorNuevo;
          }
        }
      }

      if (Object.keys(actualizacionesLaboral).length > 0) {
        await prisma.informacionLaboral.update({
          where: { id: empleadoBD.informacion_laboral.id },
          data: actualizacionesLaboral,
        });
      }
    }

    if (empleadoBD.contacto) {
      const camposContacto = ['direccion', 'movil'];
      const actualizacionesContacto: any = {};

      for (const campo of camposContacto) {
        if (campo in datosActualizacion) {
          const valorNuevo = (datosActualizacion as any)[campo];
          const campoBD = campo === 'movil' ? 'telefono_movil' : campo;
          const valorActual = (empleadoBD.contacto as any)[campoBD];

          if (
            valorNuevo !== null &&
            valorNuevo !== undefined &&
            valorNuevo !== valorActual
          ) {
            cambios.push({
              campo: campoBD,
              valorAnterior: valorActual,
              valorNuevo,
              tabla: 'contacto',
            });
            actualizacionesContacto[campoBD] = valorNuevo;
          }
        }
      }

      if (Object.keys(actualizacionesContacto).length > 0) {
        await prisma.contacto.update({
          where: { id: empleadoBD.contacto.id },
          data: actualizacionesContacto,
        });
      }
    }

    if (empleadoBD.documentacion) {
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
        'fecha_vencimiento_brevete',
        'ante_policiales_fecha_emision',
        'ante_penales_fecha_emision',
        'ante_judiciales_fecha_emision',
      ];
      const actualizacionesDoc: any = {};

      for (const campo of camposDocumentacion) {
        if (campo in datosActualizacion) {
          const valorNuevo = (datosActualizacion as any)[campo];
          const campoBD =
            campo === 'f_16_ficha_registral' ? 'f16_ficha_registral' : campo;
          const valorActual = (empleadoBD.documentacion as any)[campoBD];

          if (campo === 'fecha_vencimiento_brevete' || campo.includes('fecha_emision')) {
            if (valorNuevo) {
              const fechaNueva =
                campo === 'fecha_vencimiento_brevete'
                  ? parsearFechaIngresoFormato(valorNuevo)
                  : parsearFecha(valorNuevo);

              if (fechaNueva) {
                const fechaActual = valorActual ? new Date(valorActual) : null;
                const fechaNuevaNormalizada = normalizarFechaSinHora(fechaNueva);
                const fechaActualNormalizada = normalizarFechaSinHora(fechaActual);

                if (!fechaActualNormalizada || !sonFechasMismoDia(fechaNuevaNormalizada, fechaActualNormalizada)) {
                  cambios.push({
                    campo: campoBD,
                    valorAnterior: fechaActualNormalizada,
                    valorNuevo: fechaNuevaNormalizada,
                    tabla: 'documentacion',
                  });
                  actualizacionesDoc[campoBD] = fechaNuevaNormalizada;
                }
              }
            }
          } else if (
            valorNuevo !== null &&
            valorNuevo !== undefined &&
            valorNuevo !== valorActual
          ) {
            cambios.push({
              campo: campoBD,
              valorAnterior: valorActual,
              valorNuevo,
              tabla: 'documentacion',
            });
            actualizacionesDoc[campoBD] = valorNuevo;
          }
        }
      }

      if (Object.keys(actualizacionesDoc).length > 0) {
        await prisma.documentacion.update({
          where: { id: empleadoBD.documentacion.id },
          data: actualizacionesDoc,
        });
      }
    }

    for (let i = 1; i <= 17; i++) {
      const campoContrato = `contrato_${i}`;
      if (campoContrato in datosActualizacion) {
        const valorNuevo = (datosActualizacion as any)[campoContrato];
        const contratoBD = empleadoBD.contratos.find(
          (c: any) => c.numero_contrato === i
        );

        if (valorNuevo === 'INDETERMINADO') {
          if (!contratoBD) {
            await prisma.contrato.create({
              data: {
                empleado_id: empleadoBD.id,
                numero_contrato: i,
                tipo_contrato: 'INDETERMINADO',
                fecha_inicio: new Date(),
                estado: 'VIGENTE',
              },
            });
            cambios.push({
              campo: campoContrato,
              valorAnterior: null,
              valorNuevo: 'INDETERMINADO',
              tabla: 'contratos',
            });
          } else if (contratoBD.tipo_contrato !== 'INDETERMINADO') {
            await prisma.contrato.update({
              where: { id: contratoBD.id },
              data: { tipo_contrato: 'INDETERMINADO', fecha_vencimiento: null },
            });
            cambios.push({
              campo: campoContrato,
              valorAnterior: contratoBD.tipo_contrato,
              valorNuevo: 'INDETERMINADO',
              tabla: 'contratos',
            });
          }
        } else if (valorNuevo) {
          const fechaNueva = parsearFechaIngresoFormato(valorNuevo);
          if (fechaNueva) {
            if (!contratoBD) {
              await prisma.contrato.create({
                data: {
                  empleado_id: empleadoBD.id,
                  numero_contrato: i,
                  tipo_contrato: 'PLAZO FIJO',
                  fecha_inicio: fechaNueva,
                  estado: 'VIGENTE',
                },
              });
              cambios.push({
                campo: campoContrato,
                valorAnterior: null,
                valorNuevo: fechaNueva,
                tabla: 'contratos',
              });
            } else {
              const fechaActual = contratoBD.fecha_inicio
                ? new Date(contratoBD.fecha_inicio)
                : null;
              if (!fechaActual || !sonFechasMismoDia(fechaNueva, fechaActual)) {
                await prisma.contrato.update({
                  where: { id: contratoBD.id },
                  data: { fecha_inicio: fechaNueva, tipo_contrato: 'PLAZO FIJO' },
                });
                cambios.push({
                  campo: campoContrato,
                  valorAnterior: fechaActual,
                  valorNuevo: fechaNueva,
                  tabla: 'contratos',
                });
              }
            }
          }
        }
      }
    }

    const rangosHijos = ['0_3', '3_6', '6_9', '9_12'];
    const actualizacionesHijos: any = {};
    let hayActualizacionHijos = false;

    for (const rango of rangosHijos) {
      if (rango in datosActualizacion) {
        const valorNuevo = (datosActualizacion as any)[rango];
        const campoRango = `rango_${rango}`;
        const valorActual = empleadoBD.informacion_hijos
          ? (empleadoBD.informacion_hijos as any)[campoRango]
          : 0;

        if (
          valorNuevo !== null &&
          valorNuevo !== undefined &&
          valorNuevo !== valorActual
        ) {
          cambios.push({
            campo: campoRango,
            valorAnterior: valorActual,
            valorNuevo,
            tabla: 'informacion_hijos',
          });
          actualizacionesHijos[campoRango] = valorNuevo;
          hayActualizacionHijos = true;
        }
      }
    }

    if (hayActualizacionHijos) {
      const rangosFinales = rangosHijos.map((rango) => {
        const campoRango = `rango_${rango}`;
        if (campoRango in actualizacionesHijos) {
          return actualizacionesHijos[campoRango];
        }
        return empleadoBD.informacion_hijos
          ? (empleadoBD.informacion_hijos as any)[campoRango] || 0
          : 0;
      });

      const totalHijos =
        (rangosFinales[0] || 0) +
        (rangosFinales[1] || 0) +
        (rangosFinales[2] || 0) +
        (rangosFinales[3] || 0);

      actualizacionesHijos.total_hijos = totalHijos;
      actualizacionesHijos.fecha_actualizacion = new Date();

      if (empleadoBD.informacion_hijos) {
        await prisma.informacionHijos.update({
          where: { id: empleadoBD.informacion_hijos.id },
          data: actualizacionesHijos,
        });
      } else {
        await prisma.informacionHijos.create({
          data: {
            empleado_id: empleadoBD.id,
            ...actualizacionesHijos,
          },
        });
      }
    }

    const salarioActual =
      empleadoBD.salarios && empleadoBD.salarios.length > 0
        ? empleadoBD.salarios[0]
        : null;
    const actualizacionesSalario: any = {};

    if ('remuneracion_basico' in datosActualizacion) {
      const valorNuevo = parsearDecimal(datosActualizacion.remuneracion_basico);
      if (valorNuevo !== null) {
        const valorActual = salarioActual?.sueldo_basico
          ? Number(salarioActual.sueldo_basico)
          : null;
        if (valorActual === null || Math.abs(valorNuevo - valorActual) > 0.01) {
          cambios.push({
            campo: 'sueldo_basico',
            valorAnterior: valorActual,
            valorNuevo,
            tabla: 'salarios',
          });
          actualizacionesSalario.sueldo_basico = valorNuevo;
        }
      }
    }

    if ('asignacion_familiar' in datosActualizacion) {
      // La asignacion familiar se rige por la presencia de hijos, no por el valor manual importado.
    }

    const rangosFinalesHijos = rangosHijos.map((rango) => {
      const campoRango = `rango_${rango}`;
      if (campoRango in actualizacionesHijos) {
        return actualizacionesHijos[campoRango];
      }
      return empleadoBD.informacion_hijos
        ? (empleadoBD.informacion_hijos as any)[campoRango] || 0
        : 0;
    });

    const valorActualAsignacion = salarioActual?.asignacion_familiar
      ? Number(salarioActual.asignacion_familiar)
      : null;

    const asignacionObjetivoIndividual = resolverAsignacionFamiliarObjetivo(
      rangosFinalesHijos,
      (datosActualizacion as any).asignacion_familiar,
      valorActualAsignacion
    );

    if (
      asignacionObjetivoIndividual !== null &&
      (valorActualAsignacion === null || Math.abs(asignacionObjetivoIndividual - valorActualAsignacion) > 0.01)
    ) {
      cambios.push({
        campo: 'asignacion_familiar',
        valorAnterior: valorActualAsignacion,
        valorNuevo: asignacionObjetivoIndividual,
        tabla: 'salarios',
      });
      actualizacionesSalario.asignacion_familiar = asignacionObjetivoIndividual;
    }

    if (Object.keys(actualizacionesSalario).length > 0) {
      if (salarioActual) {
        await prisma.salario.update({
          where: { id: salarioActual.id },
          data: actualizacionesSalario,
        });
      } else {
        await prisma.salario.create({
          data: {
            empleado_id: empleadoBD.id,
            sueldo_basico: actualizacionesSalario.sueldo_basico || 0,
            asignacion_familiar: actualizacionesSalario.asignacion_familiar || 0,
            fecha_vigencia_desde: new Date(),
            estado: 'VIGENTE',
          },
        });
      }
    }

    const fondoPension = empleadoBD.fondos_pension;
    const actualizacionesFondos: any = {};

    const camposFondos = ['afp', 'scui_spp', 'comision', 'fi_spp'];
    for (const campo of camposFondos) {
      if (campo in datosActualizacion) {
        const valorNuevo = (datosActualizacion as any)[campo];

        if (campo === 'afp') {
          const valorActual = fondoPension?.afp_nombre || null;
          if (valorNuevo && String(valorNuevo).trim() !== valorActual) {
            cambios.push({
              campo: 'afp_nombre',
              valorAnterior: valorActual,
              valorNuevo: String(valorNuevo).trim(),
              tabla: 'fondos_pension',
            });
            actualizacionesFondos.afp_nombre = String(valorNuevo).trim();
          }
        } else if (campo === 'scui_spp') {
          const valorActual = fondoPension?.numero_cuspp || null;
          if (valorNuevo && String(valorNuevo).trim() !== valorActual) {
            cambios.push({
              campo: 'numero_cuspp',
              valorAnterior: valorActual,
              valorNuevo: String(valorNuevo).trim(),
              tabla: 'fondos_pension',
            });
            actualizacionesFondos.numero_cuspp = String(valorNuevo).trim();
          }
        } else if (campo === 'comision') {
          const comisionRaw = String(valorNuevo).trim().toUpperCase();
          const valorDecimal = parsearDecimal(comisionRaw);
          if (valorDecimal !== null) {
            const valorActual = fondoPension?.comision_porcentaje
              ? Number(fondoPension.comision_porcentaje)
              : null;
            if (valorActual === null || Math.abs(valorDecimal - valorActual) > 0.0001) {
              cambios.push({
                campo: 'comision_porcentaje',
                valorAnterior: valorActual,
                valorNuevo: valorDecimal,
                tabla: 'fondos_pension',
              });
              actualizacionesFondos.comision_porcentaje = valorDecimal;
            }
          } else if (comisionRaw) {
            const valorActual = fondoPension?.fondo_tipo || null;
            if (comisionRaw !== valorActual) {
              cambios.push({
                campo: 'fondo_tipo',
                valorAnterior: valorActual,
                valorNuevo: comisionRaw,
                tabla: 'fondos_pension',
              });
              actualizacionesFondos.fondo_tipo = comisionRaw;
            }
          }
        } else if (campo === 'fi_spp') {
          const valorActual = fondoPension?.fondo_inversion_spp || null;
          if (valorNuevo && String(valorNuevo).trim() !== valorActual) {
            cambios.push({
              campo: 'fondo_inversion_spp',
              valorAnterior: valorActual,
              valorNuevo: String(valorNuevo).trim(),
              tabla: 'fondos_pension',
            });
            actualizacionesFondos.fondo_inversion_spp = String(valorNuevo).trim();
          }
        }
      }
    }

    if (Object.keys(actualizacionesFondos).length > 0) {
      if (fondoPension) {
        await prisma.fondosPension.update({
          where: { id: fondoPension.id },
          data: actualizacionesFondos,
        });
      } else {
        const tipoPension = 'afp_nombre' in actualizacionesFondos ? 'SPP' : 'SNP';
        await prisma.fondosPension.create({
          data: {
            empleado_id: empleadoBD.id,
            tipo_pension: tipoPension,
            afp_nombre: actualizacionesFondos.afp_nombre || null,
            numero_cuspp: actualizacionesFondos.numero_cuspp || null,
            comision_porcentaje: actualizacionesFondos.comision_porcentaje || null,
            fondo_inversion_spp: actualizacionesFondos.fondo_inversion_spp || null,
            estado: 'ACTIVO',
          },
        });
      }
    }

    const infoBancaria = empleadoBD.informacion_bancaria;
    const actualizacionesBancarias: any = {};

    const camposBancarios = [
      'banco_cuenta_haberes',
      'cuenta_haberes',
      'cci_cuenta_haberes',
      'banco_cts',
      'cuenta_cts',
      'cci_cts',
    ];

    for (const campo of camposBancarios) {
      if (campo in datosActualizacion) {
        const valorNuevo = (datosActualizacion as any)[campo];
        let campoBD: string;

        if (campo === 'banco_cuenta_haberes') campoBD = 'banco';
        else if (campo === 'cuenta_haberes') campoBD = 'numero_cuenta';
        else if (campo === 'cci_cuenta_haberes') campoBD = 'cci';
        else campoBD = campo.replace('_cts', '_cts');

        const valorActual = infoBancaria ? (infoBancaria as any)[campoBD] : null;

        if (valorNuevo && String(valorNuevo).trim() !== valorActual) {
          cambios.push({
            campo: campoBD,
            valorAnterior: valorActual,
            valorNuevo: String(valorNuevo).trim(),
            tabla: 'informacion_bancaria',
          });
          actualizacionesBancarias[campoBD] = String(valorNuevo).trim();
        }
      }
    }

    if (Object.keys(actualizacionesBancarias).length > 0) {
      if (infoBancaria) {
        await prisma.informacionBancaria.update({
          where: { id: infoBancaria.id },
          data: actualizacionesBancarias,
        });
      } else {
        if (
          actualizacionesBancarias.banco &&
          actualizacionesBancarias.numero_cuenta &&
          actualizacionesBancarias.cci
        ) {
          await prisma.informacionBancaria.create({
            data: {
              empleado_id: empleadoBD.id,
              banco: actualizacionesBancarias.banco,
              numero_cuenta: actualizacionesBancarias.numero_cuenta,
              cci: actualizacionesBancarias.cci,
              banco_cts: actualizacionesBancarias.banco_cts || null,
              cuenta_cts: actualizacionesBancarias.cuenta_cts || null,
              cci_cts: actualizacionesBancarias.cci_cts || null,
              estado: 'ACTIVO',
            },
          });
        }
      }
    }

    return {
      dni,
      nombre_completo: nombreCompleto,
      actualizado: true,
      cambios,
      errores,
    };
  } catch (error) {
    console.error(`Error al actualizar empleado ${dni}:`, error);

    return {
      dni,
      nombre_completo: 'Error al procesar',
      actualizado: false,
      cambios: [],
      errores: [error instanceof Error ? error.message : 'Error desconocido'],
    };
  }
};
