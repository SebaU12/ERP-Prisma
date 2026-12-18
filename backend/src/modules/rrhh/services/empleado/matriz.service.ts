import type {
  EmpleadoCompleto,
  EmpleadoMatrizPersonal,
  MatrizPersonalResponse,
} from '../../types/empleado.types';
import { prisma } from '../prisma';
import {
  convertirAString,
  formatearFecha,
  formatearFechaIngreso,
  formatearFechaNacimiento,
} from './helpers';

export const obtenerMatrizPersonal = async (
  tipoEmpleadoId?: number
): Promise<MatrizPersonalResponse> => {
  try {
    if (!prisma) {
      throw new Error('Cliente Prisma no inicializado');
    }

    const whereClause = tipoEmpleadoId
      ? {
          informacion_laboral: {
            tipo_empleado_id: tipoEmpleadoId,
          },
        }
      : {};

    const empleados = await prisma.empleado.findMany({
      where: whereClause,
      include: {
        informacion_laboral: {
          include: {
            tipo_empleado: true,
          },
        },
        contacto: true,
        documentacion: true,
        contratos: {
          where: { periodo_laboral_id: null },
          orderBy: {
            numero_contrato: 'asc',
          },
        },
        informacion_hijos: true,
        informacion_bancaria: true,
        fondos_pension: true,
        salarios: {
          where: {
            estado: 'VIGENTE',
          },
          orderBy: {
            fecha_vigencia_desde: 'desc',
          },
          take: 1,
        },
        periodos_laborales: {
          orderBy: { numero_periodo: 'desc' },
          take: 1,
        },
      },
    });

    const maxContratos = empleados.reduce((max, empleado) => {
      return Math.max(max, empleado.contratos.length);
    }, 0);

    const matrizPersonal: EmpleadoMatrizPersonal[] = empleados.map(empleado => {
      return formatearEmpleadoParaMatriz(empleado as any, maxContratos);
    });

    return {
      empleados: matrizPersonal,
      maxContratos,
      totalEmpleados: empleados.length,
    };
  } catch (error) {
    console.error('Error al obtener matriz personal:', error);

    if (error instanceof Error && error.message.includes('connect')) {
      throw new Error(
        'Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.'
      );
    }

    throw new Error(
      `Error interno del servidor al obtener matriz personal: ${
        error instanceof Error ? error.message : 'Error desconocido'
      }`
    );
  }
};

export const obtenerMatrizPersonalPorTipo = async (
  tipoNombre: string
): Promise<MatrizPersonalResponse> => {
  try {
    if (!prisma) {
      throw new Error('Cliente Prisma no inicializado');
    }

    const tipoEmpleado = await prisma.tipoEmpleado.findFirst({
      where: {
        nombre: {
          equals: tipoNombre.toUpperCase(),
          mode: 'insensitive',
        },
      },
    });

    if (!tipoEmpleado) {
      throw new Error(`Tipo de empleado "${tipoNombre}" no encontrado`);
    }

    return await obtenerMatrizPersonal(tipoEmpleado.id);
  } catch (error) {
    console.error('Error al obtener matriz personal por tipo:', error);
    throw error;
  }
};

export const formatearEmpleadoParaMatriz = (
  empleado: EmpleadoCompleto,
  maxContratos: number
): EmpleadoMatrizPersonal => {
  const contratoActual =
    empleado.contratos.find(c => c.estado === 'VIGENTE') ||
    empleado.contratos[empleado.contratos.length - 1];

  const salarioActual =
    empleado.salarios && empleado.salarios.length > 0
      ? empleado.salarios[0]
      : null;
  const fondoPension = empleado.fondos_pension;
  const infoBancaria = empleado.informacion_bancaria;

  const matriz: EmpleadoMatrizPersonal = {
    estado: empleado.informacion_laboral?.estado || 'ACTIVO',
    nacionalidad: empleado.nacionalidad || null,
    sexo: empleado.sexo || null,
    dni: empleado.dni || '',
    apellido_paterno: empleado.apellido_paterno || '',
    apellido_materno: empleado.apellido_materno || '',
    nombres: empleado.nombres || '',
    cargo_ocupacion: empleado.informacion_laboral?.cargo_ocupacion || '',
    fecha_nacimiento: formatearFechaNacimiento(empleado.fecha_nacimiento),
    estado_civil: empleado.estado_civil || null,
    area: empleado.informacion_laboral?.area || '',
    ubicacion: empleado.informacion_laboral?.ubicacion || '',
    turno: empleado.informacion_laboral?.turno || null,
    fecha_ingreso: formatearFechaIngreso(
      empleado.informacion_laboral?.fecha_ingreso
    ),
    fecha_ingreso_planilla: empleado.informacion_laboral?.fecha_ingreso_planilla
      ? formatearFechaIngreso(empleado.informacion_laboral.fecha_ingreso_planilla)
      : null,
    direccion: empleado.contacto?.direccion || '',
    movil: empleado.contacto?.telefono_movil || null,

    f_16_ficha_registral: convertirAString(
      empleado.documentacion?.f16_ficha_registral
    ),
    decl_jurada_domicilio: convertirAString(
      empleado.documentacion?.decl_jurada_domicilio
    ),
    copia_dni: convertirAString(empleado.documentacion?.copia_dni),
    copia_brevete: convertirAString(empleado.documentacion?.copia_brevete),
    fecha_vencimiento_brevete: empleado.documentacion?.fecha_vencimiento_brevete
      ? formatearFechaIngreso(
          empleado.documentacion.fecha_vencimiento_brevete
        )
      : null,
    carnet_sanidad: convertirAString(empleado.documentacion?.carnet_sanidad),
    ante_policiales_fecha_emision: empleado.documentacion
      ?.ante_policiales_fecha_emision
      ? formatearFechaNacimiento(empleado.documentacion.ante_policiales_fecha_emision)
      : null,
    ante_penales_fecha_emision: empleado.documentacion
      ?.ante_penales_fecha_emision
      ? formatearFechaNacimiento(empleado.documentacion.ante_penales_fecha_emision)
      : null,
    ante_judiciales_fecha_emision: empleado.documentacion
      ?.ante_judiciales_fecha_emision
      ? formatearFechaNacimiento(empleado.documentacion.ante_judiciales_fecha_emision)
      : null,
    curriculum_vitae: convertirAString(empleado.documentacion?.curriculum_vitae),
    alta_sunat: convertirAString(empleado.documentacion?.alta_sunat),
    dni_hijos: convertirAString(empleado.documentacion?.dni_hijos),
    certificados: empleado.documentacion?.certificados || null,
    anexo_ii_contrato: convertirAString(
      empleado.documentacion?.anexo_ii_contrato
    ),

    cargo_politica_salarial:
      (empleado.informacion_laboral as any)?.cargo_politica_salarial ?? null,
    tipo_contrato: contratoActual?.tipo_contrato || null,
    vencimiento_contrato: contratoActual?.fecha_vencimiento
      ? formatearFechaIngreso(contratoActual.fecha_vencimiento)
      : 'INDETERMINADO',

    observacion: contratoActual?.observaciones || null,
    fecha_ceses: (empleado.informacion_laboral as any)?.fecha_ceses
      ? formatearFechaIngreso(
          (empleado.informacion_laboral as any).fecha_ceses
        )
      : null,

    periodo_inicio: empleado.periodos_laborales?.[0]?.fecha_inicio
      ? formatearFechaIngreso(empleado.periodos_laborales[0].fecha_inicio)
      : null,
    periodo_fin: empleado.periodos_laborales?.[0]?.fecha_fin
      ? formatearFechaIngreso(empleado.periodos_laborales[0].fecha_fin)
      : null,

    remuneracion_basico: salarioActual?.sueldo_basico
      ? salarioActual.sueldo_basico.toString()
      : null,
    asignacion_familiar: salarioActual?.asignacion_familiar
      ? salarioActual.asignacion_familiar.toString()
      : null,

    afp: fondoPension?.afp_nombre || null,
    scui_spp: fondoPension?.numero_cuspp || null,
    comision: fondoPension?.comision_porcentaje
      ? fondoPension.comision_porcentaje.toString()
      : (fondoPension?.fondo_tipo ?? null),
    fi_spp: fondoPension?.fondo_inversion_spp || null,

    banco_cuenta_haberes: infoBancaria?.banco || null,
    cuenta_haberes: infoBancaria?.numero_cuenta || null,
    cci_cuenta_haberes: infoBancaria?.cci || null,
    banco_cts: infoBancaria?.banco_cts || null,
    cuenta_cts: infoBancaria?.cuenta_cts || null,
    cci_cts: infoBancaria?.cci_cts || null,
  };

  if (empleado.informacion_hijos) {
    matriz['0_3'] = empleado.informacion_hijos.rango_0_3 || 0;
    matriz['3_6'] = empleado.informacion_hijos.rango_3_6 || 0;
    matriz['6_9'] = empleado.informacion_hijos.rango_6_9 || 0;
    matriz['9_12'] = empleado.informacion_hijos.rango_9_12 || 0;
  }

  for (let i = 1; i <= 17; i++) {
    const contrato = empleado.contratos.find(c => c.numero_contrato === i);
    if (contrato) {
      if (contrato.tipo_contrato === 'INDETERMINADO') {
        matriz[`contrato_${i}`] = 'INDETERMINADO';
      } else {
        matriz[`contrato_${i}`] = formatearFechaIngreso(contrato.fecha_inicio);
      }
    } else {
      matriz[`contrato_${i}`] = '';
    }
  }

  return matriz;
};
