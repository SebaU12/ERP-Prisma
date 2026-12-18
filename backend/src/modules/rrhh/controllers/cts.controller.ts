import { Request, Response } from 'express';
import { CTSService } from '../services/cts.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';

export class CTSController {

  static async calcularCTS(req: Request, res: Response): Promise<void> {
    try {
      const { semestre, anio } = req.body;

      if (!semestre || (semestre !== 'MAYO' && semestre !== 'NOVIEMBRE')) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "semestre" es requerido y debe ser "MAYO" o "NOVIEMBRE"',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const anioNumero = Number(anio);
      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "anio" es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const resultado = await CTSService.calcularSemestre(semestre, anioNumero);

      const response: ApiResponse<typeof resultado> = {
        success: true,
        message: `CTS calculado para ${semestre} ${anioNumero}: ${resultado.totalEmpleados} empleados`,
        data: resultado,
        timestamp: new Date().toISOString(),
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error en calcularCTS:', error);

      const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno al calcular CTS',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString(),
      };

      res.status(statusCode).json(errorResponse);
    }
  }

  static async importarCTS(req: Request, res: Response): Promise<void> {
    try {
      const { semestre, anio } = req.body;

      if (!semestre || typeof semestre !== 'string' || semestre.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "semestre" es requerido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const anioNumero = Number(anio);
      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "anio" es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!req.file) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se proporcionó archivo Excel',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const resultado = await CTSService.importarDesdeExcel(
        req.file.buffer,
        semestre.trim().toUpperCase(),
        anioNumero
      );

      const response: ApiResponse<typeof resultado> = {
        success: true,
        message: `CTS importado para ${semestre.toUpperCase()} ${anioNumero}: ${resultado.totalEmpleados} empleados`,
        data: resultado,
        timestamp: new Date().toISOString(),
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error en importarCTS:', error);

      const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno al importar CTS',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString(),
      };

      res.status(statusCode).json(errorResponse);
    }
  }

  static async exportarExcel(req: Request, res: Response): Promise<void> {
    try {
      const periodoId = Number(req.params.id);

      if (!Number.isInteger(periodoId) || periodoId <= 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parámetro "id" debe ser un número entero positivo',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const buffer = await CTSService.exportarExcel(periodoId);

      const filename = `CTS_Periodo_${periodoId}.xlsx`;

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      res.send(buffer);
    } catch (error) {
      console.error('Error en exportarExcel CTS:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error al generar archivo Excel de CTS',
        timestamp: new Date().toISOString(),
      };

      res.status(500).json(errorResponse);
    }
  }

  static async getEmpleados(req: Request, res: Response): Promise<void> {
    try {
      const periodoId = Number(req.params.id);

      if (!Number.isInteger(periodoId) || periodoId <= 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parámetro "id" debe ser un número entero positivo',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const data = await CTSService.getEmpleadosByPeriodo(periodoId);

      const response: ApiResponse<typeof data> = {
        success: true,
        message: `Período CTS ${data.semestre} ${data.anio}: ${data.detalle.length} empleados`,
        data,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en getEmpleados CTS:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error al obtener empleados del período CTS',
        timestamp: new Date().toISOString(),
      };

      res.status(500).json(errorResponse);
    }
  }

  static async getPeriodos(req: Request, res: Response): Promise<void> {
    try {
      const data = await CTSService.getPeriodos();

      const response: ApiResponse<typeof data> = {
        success: true,
        message: `${data.length} períodos CTS encontrados`,
        data,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en getPeriodos CTS:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al obtener períodos CTS',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString(),
      };

      res.status(500).json(errorResponse);
    }
  }

  static async deletePeriodo(req: Request, res: Response): Promise<void> {
    try {
      const periodoId = Number(req.params.id);

      if (!Number.isInteger(periodoId) || periodoId <= 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parámetro "id" debe ser un número entero positivo',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const resultado = await CTSService.deletePeriodo(periodoId);

      const response: ApiResponse<typeof resultado> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en deletePeriodo CTS:', error);

      const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error al eliminar período CTS',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString(),
      };

      res.status(statusCode).json(errorResponse);
    }
  }
}
