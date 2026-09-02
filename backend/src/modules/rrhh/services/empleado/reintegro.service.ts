import type {
  CambioDetectado,
  HistorialLaboralResponse,
  PeriodoLaboral,
  ResultadoReintegroEmpleado,
} from '../../types/empleado.types';
import { prisma } from '../prisma';
import { parsearFechaIngresoFormato } from './helpers';

export const reintegrarEmpleado = async (
  dni: string,
  fechaReingresoStr: string,
  tipoEmpleado: 'OPERATIVO' | 'ADMINISTRATIVO',
  nuevoSalario?: number,
  motivoCeseAnterior?: string,
  observaciones?: string
): Promise<ResultadoReintegroEmpleado> => {
  const cambios: CambioDetectado[] = [];

  try {
    if (!dni || !/^\d{7,8}$/.test(dni)) {
      return {
        success: false,
        dni: dni || '',
        nombre_completo: 'DNI invalido',
        fecha_reingreso: new Date(),
        numero_periodo: 0,
        tipo_anterior: '',
        cambios: [],
        mensaje: 'DNI invalido o no proporcionado',
        errores: ['DNI invalido'],
      };
    }

    if (!fechaReingresoStr || fechaReingresoStr.trim() === '') {
      return {
        success: false,
        dni,
        nombre_completo: 'Fecha de reingreso no proporcionada',
        fecha_reingreso: new Date(),
        numero_periodo: 0,
        tipo_anterior: '',
        cambios: [],
        mensaje: 'La fecha de reingreso es requerida',
        errores: ['Fecha de reingreso requerida'],
      };
    }

    const fechaReingreso = parsearFechaIngresoFormato(fechaReingresoStr);

    if (!fechaReingreso) {
      return {
        success: false,
        dni,
        nombre_completo: 'Fecha invalida',
        fecha_reingreso: new Date(),
        numero_periodo: 0,
        tipo_anterior: '',
        cambios: [],
        mensaje: 'Formato de fecha de reingreso invalido. Use DD/MM/YYYY',
        errores: ['Formato de fecha invalido'],
      };
    }

    const empleadoBD = await prisma.empleado.findUnique({
      where: { dni },
      include: {
        informacion_laboral: {
          include: { tipo_empleado: true },
        },
        salarios: {
          where: { estado: 'VIGENTE' },
          orderBy: { fecha_vigencia_desde: 'desc' },
          take: 1,
        },
        periodos_laborales: {
          orderBy: { numero_periodo: 'desc' },
          take: 1,
        },
      },
    });

    if (!empleadoBD) {
      return {
        success: false,
        dni,
        nombre_completo: 'Empleado no encontrado',
        fecha_reingreso: fechaReingreso,
        numero_periodo: 0,
        tipo_anterior: '',
        cambios: [],
        mensaje: 'Empleado no encontrado en la base de datos',
        errores: ['Empleado no encontrado'],
      };
    }

    const nombreCompleto = `${empleadoBD.apellido_paterno} ${empleadoBD.apellido_materno}, ${empleadoBD.nombres}`;

    if (!empleadoBD.informacion_laboral) {
      return {
        success: false,
        dni,
        nombre_completo: nombreCompleto,
        fecha_reingreso: fechaReingreso,
        numero_periodo: 0,
        tipo_anterior: '',
        cambios: [],
        mensaje: 'El empleado no tiene informacion laboral registrada',
        errores: ['Sin informacion laboral'],
      };
    }

    const tipoActual = empleadoBD.informacion_laboral.tipo_empleado.nombre;

    if (tipoActual !== 'CESADO') {
      return {
        success: false,
        dni,
        nombre_completo: nombreCompleto,
        fecha_reingreso: fechaReingreso,
        numero_periodo: 0,
        tipo_anterior: tipoActual,
        cambios: [],
        mensaje: `El empleado no esta cesado. Estado actual: ${tipoActual}`,
        errores: ['El empleado debe estar CESADO para ser reintegrado'],
      };
    }

    const tipoNuevo = await prisma.tipoEmpleado.findFirst({
      where: { nombre: tipoEmpleado },
    });

    if (!tipoNuevo) {
      return {
        success: false,
        dni,
        nombre_completo: nombreCompleto,
        fecha_reingreso: fechaReingreso,
        numero_periodo: 0,
        tipo_anterior: tipoActual,
        cambios: [],
        mensaje: `No se encontro el tipo de empleado ${tipoEmpleado} en la base de datos`,
        errores: [`Tipo ${tipoEmpleado} no encontrado`],
      };
    }

    const ultimoPeriodo = empleadoBD.periodos_laborales[0];
    const numeroPeriodoNuevo = (ultimoPeriodo?.numero_periodo ?? 0) + 1;

    await prisma.$transaction(async (tx) => {
      const periodoAbierto = await tx.periodoLaboral.findFirst({
        where: { empleado_id: empleadoBD.id, fecha_fin: null },
      });

      let periodoCerradoId: number | null = null;

      if (periodoAbierto) {
        await tx.periodoLaboral.update({
          where: { id: periodoAbierto.id },
          data: {
            fecha_fin: empleadoBD.informacion_laboral!.fecha_ceses ?? fechaReingreso,
            ...(motivoCeseAnterior ? { motivo_cese: motivoCeseAnterior } : {}),
          },
        });
        periodoCerradoId = periodoAbierto.id;
      } else {
        // No había período abierto: usar el último período cerrado disponible
        const ultimoPeriodoCerrado = await tx.periodoLaboral.findFirst({
          where: { empleado_id: empleadoBD.id, fecha_fin: { not: null } },
          orderBy: { numero_periodo: 'desc' },
        });
        periodoCerradoId = ultimoPeriodoCerrado?.id ?? null;
      }

      // Archivar contratos del período que cierra: asignarles el período y marcarlos VENCIDO
      if (periodoCerradoId !== null) {
        await tx.contrato.updateMany({
          where: { empleado_id: empleadoBD.id, periodo_laboral_id: null },
          data: { periodo_laboral_id: periodoCerradoId, estado: 'VENCIDO' },
        });
      }

      await tx.periodoLaboral.create({
        data: {
          empleado_id: empleadoBD.id,
          numero_periodo: numeroPeriodoNuevo,
          tipo_periodo: 'REINGRESO',
          tipo_empleado: tipoEmpleado,
          fecha_inicio: fechaReingreso,
          fecha_fin: null,
          ...(observaciones ? { observaciones } : {}),
        },
      });

      await tx.informacionLaboral.update({
        where: { id: empleadoBD.informacion_laboral!.id },
        data: {
          tipo_empleado_id: tipoNuevo.id,
          estado: 'ACTIVO',
          fecha_ceses: null,
        },
      });

      if (nuevoSalario !== undefined) {
        const salarioActual = empleadoBD.salarios[0];
        if (salarioActual) {
          await tx.salario.update({
            where: { id: salarioActual.id },
            data: {
              estado: 'HISTORICO',
              fecha_vigencia_hasta: new Date(fechaReingreso.getTime() - 86400000),
            },
          });
        }

        await tx.salario.create({
          data: {
            empleado_id: empleadoBD.id,
            sueldo_basico: nuevoSalario,
            fecha_vigencia_desde: fechaReingreso,
            estado: 'VIGENTE',
          },
        });
      }
    });

    cambios.push({
      campo: 'tipo_empleado',
      valorAnterior: 'CESADO',
      valorNuevo: tipoEmpleado,
      tabla: 'informacion_laboral',
    });
    cambios.push({
      campo: 'estado',
      valorAnterior: 'CESADO',
      valorNuevo: 'ACTIVO',
      tabla: 'informacion_laboral',
    });
    cambios.push({
      campo: 'fecha_ceses',
      valorAnterior: empleadoBD.informacion_laboral.fecha_ceses,
      valorNuevo: null,
      tabla: 'informacion_laboral',
    });
    cambios.push({
      campo: 'numero_periodo',
      valorAnterior: ultimoPeriodo?.numero_periodo ?? 0,
      valorNuevo: numeroPeriodoNuevo,
      tabla: 'periodos_laborales',
    });

    if (nuevoSalario !== undefined) {
      cambios.push({
        campo: 'sueldo_basico',
        valorAnterior: empleadoBD.salarios[0]?.sueldo_basico ?? null,
        valorNuevo: nuevoSalario,
        tabla: 'salarios',
      });
    }

    console.log(`Empleado ${dni} reintegrado exitosamente como ${tipoEmpleado}. Periodo #${numeroPeriodoNuevo}`);

    return {
      success: true,
      dni,
      nombre_completo: nombreCompleto,
      fecha_reingreso: fechaReingreso,
      numero_periodo: numeroPeriodoNuevo,
      tipo_anterior: tipoActual,
      cambios,
      mensaje: `Empleado reintegrado exitosamente como ${tipoEmpleado}. Periodo laboral #${numeroPeriodoNuevo}`,
    };
  } catch (error) {
    console.error(`Error al reintegrar empleado ${dni}:`, error);

    return {
      success: false,
      dni,
      nombre_completo: 'Error al procesar',
      fecha_reingreso: new Date(),
      numero_periodo: 0,
      tipo_anterior: '',
      cambios: [],
      mensaje: 'Error interno al reintegrar empleado',
      errores: [error instanceof Error ? error.message : 'Error desconocido'],
    };
  }
};

export const obtenerHistorialLaboral = async (
  empleadoId: number
): Promise<HistorialLaboralResponse | null> => {
  const empleado = await prisma.empleado.findUnique({
    where: { id: empleadoId },
    include: {
      periodos_laborales: {
        orderBy: { numero_periodo: 'asc' },
      },
    },
  });

  if (!empleado) return null;

  const formatearFecha = (fecha: Date | null): string | null => {
    if (!fecha) return null;
    return fecha.toISOString().split('T')[0] ?? null;
  };

  const periodos: PeriodoLaboral[] = empleado.periodos_laborales.map((p) => ({
    id: p.id,
    numero_periodo: p.numero_periodo,
    tipo_periodo: p.tipo_periodo,
    tipo_empleado: p.tipo_empleado,
    fecha_inicio: formatearFecha(p.fecha_inicio)!,
    fecha_fin: formatearFecha(p.fecha_fin),
    motivo_cese: p.motivo_cese,
    observaciones: p.observaciones,
  }));

  const periodoActivo = periodos.find((p) => p.fecha_fin === null) ?? null;

  return {
    empleado_id: empleado.id,
    dni: empleado.dni,
    nombre_completo: `${empleado.apellido_paterno} ${empleado.apellido_materno}, ${empleado.nombres}`,
    total_periodos: periodos.length,
    periodo_activo: periodoActivo,
    periodos,
  };
};
