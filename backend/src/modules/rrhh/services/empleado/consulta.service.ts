import type {
  EmpleadoMatrizPersonal,
  MatrizPersonalResponse,
} from '../../types/empleado.types';
import { prisma } from '../prisma';
import { formatearEmpleadoParaMatriz } from './matriz.service';

export const obtenerEmpleadoPorId = async (
  id: number
): Promise<EmpleadoMatrizPersonal | null> => {
  try {
    if (!prisma) {
      throw new Error('Cliente Prisma no inicializado');
    }

    const empleado = await prisma.empleado.findUnique({
      where: { id },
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
      },
    });

    if (!empleado) {
      return null;
    }

    return formatearEmpleadoParaMatriz(
      empleado as any,
      empleado.contratos.length
    );
  } catch (error) {
    console.error('Error al obtener empleado por ID:', error);

    if (error instanceof Error && error.message.includes('connect')) {
      throw new Error(
        'Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.'
      );
    }

    throw new Error(
      `Error interno del servidor al obtener empleado: ${
        error instanceof Error ? error.message : 'Error desconocido'
      }`
    );
  }
};

export const obtenerEmpleadosActivos = async (): Promise<MatrizPersonalResponse> => {
  try {
    if (!prisma) {
      throw new Error('Cliente Prisma no inicializado');
    }

    const empleados = await prisma.empleado.findMany({
      where: {
        informacion_laboral: {
          estado: 'ACTIVO',
        },
      },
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
    console.error('Error al obtener empleados activos:', error);

    if (error instanceof Error && error.message.includes('connect')) {
      throw new Error(
        'Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.'
      );
    }

    throw new Error(
      `Error interno del servidor al obtener empleados activos: ${
        error instanceof Error ? error.message : 'Error desconocido'
      }`
    );
  }
};

export const obtenerEmpleadosPorArea = async (
  area: string
): Promise<MatrizPersonalResponse> => {
  try {
    if (!prisma) {
      throw new Error('Cliente Prisma no inicializado');
    }

    const empleados = await prisma.empleado.findMany({
      where: {
        informacion_laboral: {
          area: {
            contains: area,
            mode: 'insensitive',
          },
        },
      },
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
    console.error('Error al obtener empleados por area:', error);

    if (error instanceof Error && error.message.includes('connect')) {
      throw new Error(
        'Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.'
      );
    }

    throw new Error(
      `Error interno del servidor al obtener empleados por area: ${
        error instanceof Error ? error.message : 'Error desconocido'
      }`
    );
  }
};
