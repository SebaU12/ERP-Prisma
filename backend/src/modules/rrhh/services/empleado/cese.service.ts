import type { CambioDetectado, ResultadoCeseEmpleado } from '../../types/empleado.types';
import { prisma } from '../prisma';
import { parsearFechaIngresoFormato } from './helpers';

export const cesarEmpleado = async (
  dni: string,
  fechaCesesStr: string,
  motivoCese?: string
): Promise<ResultadoCeseEmpleado> => {
  const cambios: CambioDetectado[] = [];
  const errores: string[] = [];

  try {
    if (!dni || !/^\d{7,8}$/.test(dni)) {
      return {
        success: false,
        dni: dni || '',
        nombre_completo: 'DNI invalido',
        fecha_ceses: new Date(),
        tipo_anterior: '',
        cambios: [],
        mensaje: 'DNI invalido o no proporcionado',
        errores: ['DNI invalido'],
      };
    }

    if (!fechaCesesStr || fechaCesesStr.trim() === '') {
      return {
        success: false,
        dni,
        nombre_completo: 'Fecha de cese no proporcionada',
        fecha_ceses: new Date(),
        tipo_anterior: '',
        cambios: [],
        mensaje: 'La fecha de cese es requerida',
        errores: ['Fecha de cese requerida'],
      };
    }

    const fechaCeses = parsearFechaIngresoFormato(fechaCesesStr);

    if (!fechaCeses) {
      return {
        success: false,
        dni,
        nombre_completo: 'Fecha invalida',
        fecha_ceses: new Date(),
        tipo_anterior: '',
        cambios: [],
        mensaje: 'Formato de fecha de cese invalido. Use DD/MM/YYYY',
        errores: ['Formato de fecha invalido'],
      };
    }

    const empleadoBD = await prisma.empleado.findUnique({
      where: { dni },
      include: {
        informacion_laboral: {
          include: {
            tipo_empleado: true,
          },
        },
      },
    });

    if (!empleadoBD) {
      return {
        success: false,
        dni,
        nombre_completo: 'Empleado no encontrado',
        fecha_ceses: fechaCeses,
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
        fecha_ceses: fechaCeses,
        tipo_anterior: '',
        cambios: [],
        mensaje: 'El empleado no tiene informacion laboral registrada',
        errores: ['Sin informacion laboral'],
      };
    }

    const tipoAnterior = empleadoBD.informacion_laboral.tipo_empleado.nombre;
    const estadoAnterior = empleadoBD.informacion_laboral.estado;
    const fechaCesesAnterior = empleadoBD.informacion_laboral.fecha_ceses;

    if (tipoAnterior === 'CESADO' && estadoAnterior === 'CESADO') {
      if (fechaCesesAnterior) {
        const fechaAnterior = new Date(fechaCesesAnterior);
        if (fechaAnterior.getTime() === fechaCeses.getTime()) {
          return {
            success: true,
            dni,
            nombre_completo: nombreCompleto,
            fecha_ceses: fechaCeses,
            tipo_anterior: tipoAnterior,
            cambios: [],
            mensaje: 'El empleado ya estaba cesado con la misma fecha',
          };
        }
      }
    }

    const tipoCesado = await prisma.tipoEmpleado.findFirst({
      where: { nombre: 'CESADO' },
    });

    if (!tipoCesado) {
      return {
        success: false,
        dni,
        nombre_completo: nombreCompleto,
        fecha_ceses: fechaCeses,
        tipo_anterior: tipoAnterior,
        cambios: [],
        mensaje: 'No se encontro el tipo de empleado CESADO en la base de datos',
        errores: ['Tipo CESADO no encontrado'],
      };
    }

    if (empleadoBD.informacion_laboral.tipo_empleado_id !== tipoCesado.id) {
      cambios.push({
        campo: 'tipo_empleado_id',
        valorAnterior: empleadoBD.informacion_laboral.tipo_empleado_id,
        valorNuevo: tipoCesado.id,
        tabla: 'informacion_laboral',
      });

      cambios.push({
        campo: 'tipo_empleado_nombre',
        valorAnterior: tipoAnterior,
        valorNuevo: 'CESADO',
        tabla: 'informacion_laboral',
      });
    }

    if (estadoAnterior !== 'CESADO') {
      cambios.push({
        campo: 'estado',
        valorAnterior: estadoAnterior,
        valorNuevo: 'CESADO',
        tabla: 'informacion_laboral',
      });
    }

    if (
      !fechaCesesAnterior ||
      new Date(fechaCesesAnterior).getTime() !== fechaCeses.getTime()
    ) {
      cambios.push({
        campo: 'fecha_ceses',
        valorAnterior: fechaCesesAnterior,
        valorNuevo: fechaCeses,
        tabla: 'informacion_laboral',
      });
    }

    await prisma.informacionLaboral.update({
      where: { id: empleadoBD.informacion_laboral.id },
      data: {
        tipo_empleado_id: tipoCesado.id,
        estado: 'CESADO',
        fecha_ceses: fechaCeses,
      },
    });

    const periodoActivo = await prisma.periodoLaboral.findFirst({
      where: { empleado_id: empleadoBD.id, fecha_fin: null },
    });

    if (periodoActivo) {
      await prisma.periodoLaboral.update({
        where: { id: periodoActivo.id },
        data: {
          fecha_fin: fechaCeses,
          ...(motivoCese ? { motivo_cese: motivoCese } : {}),
        },
      });
    } else {
      const ultimoPeriodo = await prisma.periodoLaboral.findFirst({
        where: { empleado_id: empleadoBD.id },
        orderBy: { numero_periodo: 'desc' },
      });
      await prisma.periodoLaboral.create({
        data: {
          empleado_id: empleadoBD.id,
          numero_periodo: (ultimoPeriodo?.numero_periodo ?? 0) + 1,
          tipo_periodo: 'INICIAL',
          tipo_empleado: tipoAnterior !== 'CESADO' ? tipoAnterior : null,
          fecha_inicio: empleadoBD.informacion_laboral.fecha_ingreso,
          fecha_fin: fechaCeses,
          ...(motivoCese ? { motivo_cese: motivoCese } : {}),
        },
      });
    }

    console.log(
      `Empleado ${dni} cesado exitosamente. Tipo anterior: ${tipoAnterior} -> CESADO`
    );

    return {
      success: true,
      dni,
      nombre_completo: nombreCompleto,
      fecha_ceses: fechaCeses,
      tipo_anterior: tipoAnterior,
      cambios,
      mensaje: `Empleado cesado exitosamente. Cambiado de ${tipoAnterior} a CESADO`,
    };
  } catch (error) {
    console.error(`Error al cesar empleado ${dni}:`, error);

    return {
      success: false,
      dni,
      nombre_completo: 'Error al procesar',
      fecha_ceses: new Date(),
      tipo_anterior: '',
      cambios: [],
      mensaje: 'Error interno al cesar empleado',
      errores: [error instanceof Error ? error.message : 'Error desconocido'],
    };
  }
};
