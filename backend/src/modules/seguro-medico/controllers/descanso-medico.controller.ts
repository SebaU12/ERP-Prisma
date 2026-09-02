import { Request, Response } from 'express';
import { DescansoMedicoService } from '../services/descanso-medico.service';
import type { ApiResponse, ApiErrorResponse } from '../types/descanso-medico.types';

export class DescansoMedicoController {
  static async subirDescansosMedicos(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Se requiere un archivo Excel (.xlsx, .xls) o CSV',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const { mes, anio } = req.body as { mes?: string; anio?: string };
      const mesNum = Number(mes);
      const anioNum = Number(anio);

      if (!mes || isNaN(mesNum) || mesNum < 1 || mesNum > 12) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'El mes es requerido y debe estar entre 1 y 12',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      if (!anio || isNaN(anioNum) || anioNum < 2000 || anioNum > 2100) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'El año es requerido y debe ser válido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const resultado = await DescansoMedicoService.subirDescansosMedicos({
        buffer: req.file.buffer,
        mes: mesNum,
        anio: anioNum,
        nombre_archivo: req.file.originalname,
      });

      const response: ApiResponse<typeof resultado> = {
        success: true,
        data: resultado,
        message: `${resultado.total_registros} registros de descansos médicos cargados correctamente.`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al procesar el archivo';
      const err: ApiErrorResponse = { success: false, message, timestamp: new Date().toISOString() };
      res.status(400).json(err);
    }
  }

  static async getCargaActual(req: Request, res: Response): Promise<void> {
    try {
      const mes = Number(req.query.mes ?? new Date().getMonth() + 1);
      const anio = Number(req.query.anio ?? new Date().getFullYear());

      if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Parámetro mes inválido (1-12)',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const data = await DescansoMedicoService.getCargaActual(mes, anio);

      const response: ApiResponse<typeof data> = {
        success: true,
        data,
        message: data
          ? `${data.total_registros} registros encontrados`
          : 'Sin datos para el período seleccionado',
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al obtener datos';
      const err: ApiErrorResponse = { success: false, message, timestamp: new Date().toISOString() };
      res.status(500).json(err);
    }
  }

  static async getHistorialCargas(req: Request, res: Response): Promise<void> {
    try {
      const mes = Number(req.query.mes ?? new Date().getMonth() + 1);
      const anio = Number(req.query.anio ?? new Date().getFullYear());

      const data = await DescansoMedicoService.getHistorialCargas(mes, anio);

      const response: ApiResponse<typeof data> = {
        success: true,
        data,
        message: `${data.length} cargas encontradas para el período`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al obtener historial';
      const err: ApiErrorResponse = { success: false, message, timestamp: new Date().toISOString() };
      res.status(500).json(err);
    }
  }

  static async eliminarCarga(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        const err: ApiErrorResponse = { success: false, message: 'ID inválido', timestamp: new Date().toISOString() };
        res.status(400).json(err);
        return;
      }

      const resultado = await DescansoMedicoService.eliminarCarga(id);

      const response: ApiResponse<typeof resultado> = {
        success: true,
        data: resultado,
        message: `Carga "${resultado.nombre_archivo}" eliminada correctamente.`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al eliminar la carga';
      const err: ApiErrorResponse = { success: false, message, timestamp: new Date().toISOString() };
      res.status(400).json(err);
    }
  }
}
