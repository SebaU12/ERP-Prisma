import { Request, Response } from 'express';
import { EmpleadoService } from '../services/empleado.service.js';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types.js';
import type { MatrizPersonalResponse, EmpleadoMatrizPersonal } from '../types/empleado.types.js';

export class EmpleadoController {
  
  // Obtener matriz de datos personales de todos los empleados
  static async obtenerMatrizPersonal(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonal();
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Matriz personal obtenida exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerMatrizPersonal:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener matriz personal',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  // Obtener datos personales de un empleado específico
  static async obtenerEmpleadoPorId(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const empleadoId = parseInt(id, 10);

      if (isNaN(empleadoId)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de empleado inválido. Debe ser un número.',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const empleado = await EmpleadoService.obtenerEmpleadoPorId(empleadoId);

      if (!empleado) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `No se encontró empleado con ID ${empleadoId}`,
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<EmpleadoMatrizPersonal> = {
        success: true,
        message: 'Datos del empleado obtenidos exitosamente',
        data: empleado,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadoPorId:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  // Obtener solo empleados activos
  static async obtenerEmpleadosActivos(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerEmpleadosActivos();
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Empleados activos obtenidos exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadosActivos:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados activos',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  // Obtener empleados por área
  static async obtenerEmpleadosPorArea(req: Request, res: Response): Promise<void> {
    try {
      const { area } = req.query;

      if (!area || typeof area !== 'string') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Parámetro "area" es requerido y debe ser una cadena de texto',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const matrizData = await EmpleadoService.obtenerEmpleadosPorArea(area);
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Empleados del área "${area}" obtenidos exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadosPorArea:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados por área',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  // Obtener resumen estadístico de la matriz personal
  static async obtenerResumenMatrizPersonal(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonal();
      
      // Calcular estadísticas
      const empleados = matrizData.empleados;
      const totalEmpleados = empleados.length;
      
      // Contar por área
      const porArea = empleados.reduce((acc, emp) => {
        const area = emp.AREA || 'Sin área';
        acc[area] = (acc[area] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Contar por sexo
      const porSexo = empleados.reduce((acc, emp) => {
        const sexo = emp.SEXO === 'M' ? 'Masculino' : emp.SEXO === 'F' ? 'Femenino' : 'No especificado';
        acc[sexo] = (acc[sexo] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Contar empleados con hijos
      const conHijos = empleados.filter(emp => 
        (emp["0-3"] + emp["3-6"] + emp["6-9"] + emp["9-12"]) > 0
      ).length;

      // Contar por estado civil
      const porEstadoCivil = empleados.reduce((acc, emp) => {
        const estado = emp.ESTADO_CIVIL || 'No especificado';
        acc[estado] = (acc[estado] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const resumen = {
        totalEmpleados,
        maxContratos: matrizData.maxContratos,
        distribuciones: {
          porArea,
          porSexo,
          porEstadoCivil
        },
        estadisticas: {
          empleadosConHijos: conHijos,
          porcentajeConHijos: totalEmpleados > 0 ? Math.round((conHijos / totalEmpleados) * 100) : 0,
          promedioContratosActivosPorEmpleado: totalEmpleados > 0 ? 
            Math.round((empleados.reduce((sum, emp) => {
              const contratos = Object.keys(emp).filter(key => key.includes('_CONTRATO') && emp[key] !== null);
              return sum + contratos.length;
            }, 0) / totalEmpleados) * 100) / 100 : 0
        }
      };

      const response: ApiResponse<typeof resumen> = {
        success: true,
        message: 'Resumen de matriz personal obtenido exitosamente',
        data: resumen,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerResumenMatrizPersonal:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener resumen de matriz personal',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }
}
