import { Request, Response } from 'express';
import { DescuentoJudicialService } from '../services/descuento-judicial.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type {
  DescuentoJudicialInput,
  DescuentoJudicialUpdateInput,
  ListarDescuentosResponse,
  EmpleadoInfoParaDescuento,
} from '../types/descuento-judicial.types';

export class DescuentoJudicialController {
  static async buscarEmpleadoPorDni(req: Request, res: Response): Promise<void> {
    try {
      const { dni } = req.params;
      const mes = parseInt(req.query.mes as string);
      const anio = parseInt(req.query.anio as string);

      if (!dni || !/^\d{7,8}$/.test(dni)) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'DNI inválido. Debe tener 7 u 8 dígitos.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const empleado = await DescuentoJudicialService.buscarEmpleadoPorDni(
        dni,
        isNaN(mes) ? new Date().getMonth() + 1 : mes,
        isNaN(anio) ? new Date().getFullYear() : anio
      );

      if (!empleado) {
        const err: ApiErrorResponse = {
          success: false,
          message: `No se encontró empleado con DNI ${dni}.`,
          timestamp: new Date().toISOString(),
        };
        res.status(404).json(err);
        return;
      }

      const response: ApiResponse<EmpleadoInfoParaDescuento> = {
        success: true,
        message: 'Empleado encontrado.',
        data: empleado,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en buscarEmpleadoPorDni (descuento judicial):', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al buscar empleado.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async listar(req: Request, res: Response): Promise<void> {
    try {
      const mes = parseInt(req.query.mes as string);
      const anio = parseInt(req.query.anio as string);

      if (isNaN(mes) || mes < 1 || mes > 12) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Parámetro mes inválido (1-12).',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }
      if (isNaN(anio) || anio < 2000) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Parámetro anio inválido.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const data = await DescuentoJudicialService.listar(mes, anio);

      const response: ApiResponse<ListarDescuentosResponse> = {
        success: true,
        message: `${data.total} descuento(s) judicial(es) encontrado(s).`,
        data,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en listar descuentos judiciales:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al listar descuentos judiciales.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async crear(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body as Partial<DescuentoJudicialInput>;

      const errores: string[] = [];
      if (!body.dni) errores.push('dni es requerido');
      if (!body.mes || body.mes < 1 || body.mes > 12) errores.push('mes inválido (1-12)');
      if (!body.anio || body.anio < 2000) errores.push('anio inválido');
      if (!body.demandante) errores.push('demandante es requerido');
      if (!body.motivo) errores.push('motivo es requerido');
      if (!body.tipo || !['FIJO', 'PORCENTAJE'].includes(body.tipo)) errores.push('tipo debe ser FIJO o PORCENTAJE');
      if (body.tipo === 'FIJO' && (body.monto == null || Number(body.monto) <= 0)) errores.push('monto debe ser mayor a 0 para tipo FIJO');
      if (body.tipo === 'PORCENTAJE' && (body.porcentaje == null || Number(body.porcentaje) <= 0 || Number(body.porcentaje) > 100)) errores.push('porcentaje debe estar entre 0 y 100 para tipo PORCENTAJE');

      if (errores.length > 0) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Datos inválidos: ' + errores.join(', '),
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const result = await DescuentoJudicialService.crear(body as DescuentoJudicialInput);

      const response: ApiResponse<{ id: number }> = {
        success: true,
        message: 'Descuento judicial creado exitosamente.',
        data: result,
        timestamp: new Date().toISOString(),
      };
      res.status(201).json(response);
    } catch (error) {
      console.error('Error en crear descuento judicial:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al crear descuento judicial.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async actualizar(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id ?? '');
      if (isNaN(id)) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'ID inválido.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      await DescuentoJudicialService.actualizar(id, req.body as DescuentoJudicialUpdateInput);

      const response: ApiResponse<null> = {
        success: true,
        message: 'Descuento judicial actualizado exitosamente.',
        data: null,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en actualizar descuento judicial:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al actualizar descuento judicial.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async eliminar(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id ?? '');
      if (isNaN(id)) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'ID inválido.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      await DescuentoJudicialService.eliminar(id);

      const response: ApiResponse<null> = {
        success: true,
        message: 'Descuento judicial eliminado exitosamente.',
        data: null,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en eliminar descuento judicial:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al eliminar descuento judicial.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }
}
