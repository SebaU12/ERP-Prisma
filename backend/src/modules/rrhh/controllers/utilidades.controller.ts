import { Request, Response } from 'express';
import { UtilidadesService } from '../services/utilidades.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';

export class UtilidadesController {
  /** POST /api/rrhh/utilidades/upload — multipart: file + fecha_pago */
  static async subirUtilidades(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Se requiere un archivo Excel (.xlsx)',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const { fecha_pago, observaciones } = req.body as {
        fecha_pago?: string;
        observaciones?: string;
      };

      if (!fecha_pago) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'El campo fecha_pago es requerido (formato YYYY-MM-DD)',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const fecha = new Date(`${fecha_pago}T12:00:00`);
      if (isNaN(fecha.getTime())) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Fecha de pago inválida. Use formato YYYY-MM-DD',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const resultado = await UtilidadesService.subirUtilidades({
        buffer: req.file.buffer,
        fecha_pago: fecha,
        ...(observaciones ? { observaciones } : {}),
      });

      const response: ApiResponse<typeof resultado> = {
        success: true,
        data: resultado,
        message: `${resultado.total_empleados} empleados cargados correctamente. Revise los datos y confirme para bloquearlos.`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al procesar el archivo';
      const err: ApiErrorResponse = {
        success: false,
        message,
        timestamp: new Date().toISOString(),
      };
      res.status(400).json(err);
    }
  }

  /** POST /api/rrhh/utilidades/:id/confirmar — body: { confirmacion: 'confirmar' } */
  static async confirmarUtilidades(req: Request, res: Response): Promise<void> {
    try {
      const periodo_id = Number(req.params.id);
      if (!Number.isInteger(periodo_id) || periodo_id <= 0) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'ID de período inválido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const { confirmacion } = req.body as { confirmacion?: string };
      if (confirmacion !== 'confirmar') {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Debe escribir "confirmar" para validar la operación',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const resultado = await UtilidadesService.confirmarUtilidades(periodo_id);

      const response: ApiResponse<typeof resultado> = {
        success: true,
        data: resultado,
        message: resultado.mensaje,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al confirmar utilidades';
      const err: ApiErrorResponse = {
        success: false,
        message,
        timestamp: new Date().toISOString(),
      };
      res.status(400).json(err);
    }
  }

  /** POST /api/rrhh/utilidades/:id/cancelar */
  static async cancelarUtilidadesPendientes(req: Request, res: Response): Promise<void> {
    try {
      const periodo_id = Number(req.params.id);
      if (!Number.isInteger(periodo_id) || periodo_id <= 0) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'ID de período inválido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const resultado = await UtilidadesService.cancelarUtilidadesPendientes(periodo_id);

      const response: ApiResponse<typeof resultado> = {
        success: true,
        data: resultado,
        message: resultado.mensaje,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al cancelar utilidades pendientes';
      const err: ApiErrorResponse = {
        success: false,
        message,
        timestamp: new Date().toISOString(),
      };
      res.status(400).json(err);
    }
  }

  /** GET /api/rrhh/utilidades?anio=2025 */
  static async getByAnio(req: Request, res: Response): Promise<void> {
    try {
      const anio = Number(req.query.anio ?? new Date().getFullYear());
      if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Parámetro anio inválido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const data = await UtilidadesService.getByAnio(anio);

      const response: ApiResponse<typeof data> = {
        success: true,
        data,
        message: data ? `Utilidades ${anio} encontradas` : `Sin datos para ${anio}`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al obtener utilidades';
      const err: ApiErrorResponse = {
        success: false,
        message,
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  /** GET /api/rrhh/utilidades/anios */
  static async getAniosDisponibles(req: Request, res: Response): Promise<void> {
    try {
      const anios = await UtilidadesService.getAniosDisponibles();
      const response: ApiResponse<number[]> = {
        success: true,
        data: anios,
        message: `${anios.length} años con utilidades registradas`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al obtener años';
      const err: ApiErrorResponse = {
        success: false,
        message,
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }
}
