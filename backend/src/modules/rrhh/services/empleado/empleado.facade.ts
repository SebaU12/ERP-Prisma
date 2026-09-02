import type {
  ActualizacionEmpleadoIndividual,
  CreacionEmpleadoRequest,
  EmpleadoCreacionMasiva,
  EmpleadoMatrizPersonal,
  HistorialLaboralResponse,
  MatrizPersonalResponse,
  ResultadoActualizacionIndividual,
  ResultadoCreacionEmpleado,
  ResultadoCeseEmpleado,
  ResultadoReintegroEmpleado,
  ResumenActualizacionMasiva,
  ResumenCreacionMasiva
} from '../../types/empleado.types';
import type { EmpleadoActualizacion } from '../excelUpdateProcessor.service';
import * as actualizacionService from './actualizacion.service';
import * as ceseService from './cese.service';
import * as consultaService from './consulta.service';
import * as creacionService from './creacion.service';
import * as matrizService from './matriz.service';
import * as reintegroService from './reintegro.service';
import { prisma } from '../prisma';

export class EmpleadoFacade {
  static async obtenerMatrizPersonal(tipoEmpleadoId?: number): Promise<MatrizPersonalResponse> {
    return matrizService.obtenerMatrizPersonal(tipoEmpleadoId);
  }

  static async obtenerMatrizPersonalPorTipo(tipoNombre: string): Promise<MatrizPersonalResponse> {
    return matrizService.obtenerMatrizPersonalPorTipo(tipoNombre);
  }

  static async obtenerEmpleadoPorId(id: number): Promise<EmpleadoMatrizPersonal | null> {
    return consultaService.obtenerEmpleadoPorId(id);
  }

  static async obtenerEmpleadosActivos(): Promise<MatrizPersonalResponse> {
    return consultaService.obtenerEmpleadosActivos();
  }

  static async obtenerEmpleadosPorArea(area: string): Promise<MatrizPersonalResponse> {
    return consultaService.obtenerEmpleadosPorArea(area);
  }

  static async obtenerTiposEmpleado(): Promise<Array<{ id: number; nombre: string; descripcion: string | null }>> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const tipos = await prisma.tipoEmpleado.findMany({
        where: {
          activo: true
        },
        select: {
          id: true,
          nombre: true,
          descripcion: true
        },
        orderBy: {
          id: 'asc'
        }
      });

      return tipos;
    } catch (error) {
      console.error('Error al obtener tipos de empleado:', error);
      throw new Error(
        `Error interno del servidor al obtener tipos de empleado: ${error instanceof Error ? error.message : 'Error desconocido'}`
      );
    }
  }

  static async actualizarEmpleadosDesdeExcel(
    empleadosExcel: EmpleadoActualizacion[],
    tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
  ): Promise<ResumenActualizacionMasiva> {
    return actualizacionService.actualizarEmpleadosDesdeExcel(empleadosExcel, tipoMatriz);
  }

  static async actualizarEmpleadoPorDni(
    dni: string,
    datosActualizacion: ActualizacionEmpleadoIndividual
  ): Promise<ResultadoActualizacionIndividual> {
    return actualizacionService.actualizarEmpleadoPorDni(dni, datosActualizacion);
  }

  static async crearEmpleado(datosEmpleado: CreacionEmpleadoRequest): Promise<ResultadoCreacionEmpleado> {
    return creacionService.crearEmpleado(datosEmpleado);
  }

  static async crearEmpleadosMasivamente(empleados: EmpleadoCreacionMasiva[]): Promise<ResumenCreacionMasiva> {
    return creacionService.crearEmpleadosMasivamente(empleados);
  }

  static async cesarEmpleado(dni: string, fechaCesesStr: string, motivoCese?: string): Promise<ResultadoCeseEmpleado> {
    return ceseService.cesarEmpleado(dni, fechaCesesStr, motivoCese);
  }

  static async reintegrarEmpleado(
    dni: string,
    fechaReingresoStr: string,
    tipoEmpleado: 'OPERATIVO' | 'ADMINISTRATIVO',
    nuevoSalario?: number,
    motivoCeseAnterior?: string,
    observaciones?: string
  ): Promise<ResultadoReintegroEmpleado> {
    return reintegroService.reintegrarEmpleado(dni, fechaReingresoStr, tipoEmpleado, nuevoSalario, motivoCeseAnterior, observaciones);
  }

  static async obtenerHistorialLaboral(empleadoId: number): Promise<HistorialLaboralResponse | null> {
    return reintegroService.obtenerHistorialLaboral(empleadoId);
  }

  static async disconnect(): Promise<void> {
    await prisma.$disconnect();
  }

  static async verificarConexion(): Promise<boolean> {
    try {
      await prisma.$connect();
      return true;
    } catch (error) {
      console.error('Error de conexion a BD:', error);
      return false;
    }
  }
}
