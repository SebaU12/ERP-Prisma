import { Request, Response } from 'express';
import { EmpleadoService } from '../services/empleado.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type { MatrizPersonalResponse, EmpleadoMatrizPersonal } from '../types/empleado.types';

export class EmpleadoController {
  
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

  static async obtenerEmpleadoPorId(req: Request, res: Response): Promise<void> {
    try {
      const idParam = req.params.id;
      
      if (!idParam) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de empleado es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const empleadoId = parseInt(idParam, 10);

      if (isNaN(empleadoId)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de empleado invalido. Debe ser un numero.',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const empleado = await EmpleadoService.obtenerEmpleadoPorId(empleadoId);

      if (!empleado) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `No se encontro empleado con ID ${empleadoId}`,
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

  static async obtenerEmpleadosPorArea(req: Request, res: Response): Promise<void> {
    try {
      const areaParam = req.query.area;

      if (!areaParam || typeof areaParam !== 'string') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Parametro "area" es requerido y debe ser una cadena de texto',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const matrizData = await EmpleadoService.obtenerEmpleadosPorArea(areaParam);
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Empleados del area "${areaParam}" obtenidos exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadosPorArea:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados por area',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerResumenMatrizPersonal(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonal();
      
      const empleados = matrizData.empleados;
      const totalEmpleados = empleados.length;
      
      const porArea: Record<string, number> = {};
      const porSexo: Record<string, number> = {};
      const porEstadoCivil: Record<string, number> = {};

      empleados.forEach(emp => {
        const area = emp.area || 'Sin area';
        porArea[area] = (porArea[area] || 0) + 1;
        
        const sexo = emp.sexo === 'M' ? 'Masculino' : emp.sexo === 'F' ? 'Femenino' : 'No especificado';
        porSexo[sexo] = (porSexo[sexo] || 0) + 1;
        
        const estado = emp.estado_civil || 'No especificado';
        porEstadoCivil[estado] = (porEstadoCivil[estado] || 0) + 1;
      });

      const conHijos = empleados.filter(emp => {
        const hijos_0_3 = typeof emp['0_3'] === 'number' ? emp['0_3'] : 0;
        const hijos_3_6 = typeof emp['3_6'] === 'number' ? emp['3_6'] : 0;
        const hijos_6_9 = typeof emp['6_9'] === 'number' ? emp['6_9'] : 0;
        const hijos_9_12 = typeof emp['9_12'] === 'number' ? emp['9_12'] : 0;
        return (hijos_0_3 + hijos_3_6 + hijos_6_9 + hijos_9_12) > 0;
      }).length;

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
              const contratos = Object.keys(emp).filter(key => key.includes('contrato_') && emp[key] !== null && emp[key] !== '');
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