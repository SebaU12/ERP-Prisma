import { Request, Response } from 'express';
import { ReintegrosService } from '../services/reintegros.service';
import type { ApiErrorResponse, ApiResponse } from '../types/api.types';

export class ReintegrosController {
  static async subirReintegros(req: Request, res: Response): Promise<void> {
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

      const { mes, anio, observaciones } = req.body as {
        mes?: string;
        anio?: string;
        observaciones?: string;
      };

      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        res.status(400).json({
          success: false,
          message: 'El campo mes es requerido y debe estar entre 1 y 12',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        res.status(400).json({
          success: false,
          message: 'El campo anio es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const resultado = await ReintegrosService.subirReintegros({
        buffer: req.file.buffer,
        mes: mesNumero,
        anio: anioNumero,
        ...(observaciones ? { observaciones } : {}),
      });

      const response: ApiResponse<typeof resultado> = {
        success: true,
        data: resultado,
        message: `${resultado.total_registros} reintegros cargados con ${resultado.total_vueltas} vuelta(s) a descontar.`,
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

  static async getByPeriodo(req: Request, res: Response): Promise<void> {
    try {
      const mes = Number(req.query.mes ?? new Date().getMonth() + 1);
      const anio = Number(req.query.anio ?? new Date().getFullYear());

      if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
        res.status(400).json({
          success: false,
          message: 'Parámetro mes inválido',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
        res.status(400).json({
          success: false,
          message: 'Parámetro anio inválido',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const data = await ReintegrosService.getByPeriodo(mes, anio);
      const response: ApiResponse<typeof data> = {
        success: true,
        data,
        message: data ? `Reintegros ${mes}/${anio} encontrados` : `Sin reintegros para ${mes}/${anio}`,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al obtener reintegros';
      const err: ApiErrorResponse = {
        success: false,
        message,
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }
}
