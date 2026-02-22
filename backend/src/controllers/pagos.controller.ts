import { Request, Response } from 'express';
import { PagosService } from '../services/pagos.service';
import { PagosExcelService } from '../services/pagos-excel.service';
import { PagosExcelProcessorService } from '../services/pagos-excel-processor.service';
import { PagosUpdateService } from '../services/pagos-update.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type { PagosGenerarParams, PagosGenerarResultado, ResultadoActualizacionPlanilla } from '../types/pagos.types';

export class PagosController {
  static async generarRemuneracionMensual(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio, empleado_id } = req.body;

      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "mes" es requerido y debe estar entre 1 y 12',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "anio" es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      let empleadoIdNumero: number | undefined;
      if (empleado_id !== undefined && empleado_id !== null && empleado_id !== '') {
        const parsed = Number(empleado_id);
        if (!Number.isInteger(parsed) || parsed <= 0) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: 'El campo "empleado_id" debe ser un numero entero positivo',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        empleadoIdNumero = parsed;
      }

      const params: PagosGenerarParams = {
        mes: mesNumero,
        anio: anioNumero,
        ...(empleadoIdNumero ? { empleado_id: empleadoIdNumero } : {})
      };

      const resultado = await PagosService.generarRemuneracionMensual(params);

      const response: ApiResponse<PagosGenerarResultado> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en generarRemuneracionMensual:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al generar remuneracion mensual',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }
  static async descargarPlanillaExcel(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio } = req.query;

      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "mes" es requerido y debe estar entre 1 y 12',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "anio" es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const buffer = await PagosExcelService.generarPlanillaExcel(mesNumero, anioNumero);

      const mesNombre = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ][mesNumero - 1];

      const filename = `Planilla_${mesNombre}_${anioNumero}.xlsx`;

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      res.send(buffer);
    } catch (error) {
      console.error('Error al descargar planilla Excel:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error al generar archivo Excel',
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async actualizarPlanillaDesdeExcel(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio } = req.body;

      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "mes" es requerido y debe estar entre 1 y 12',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "anio" es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!req.file) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se proporciono archivo Excel',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const resultado = await PagosExcelProcessorService.procesarExcelPlanilla(
        req.file.buffer,
        mesNumero,
        anioNumero
      );

      if (!resultado.success) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Error al procesar archivo Excel',
          error: {
            errores: resultado.errores,
            advertencias: resultado.advertencias
          },
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const actualizacion = await PagosUpdateService.actualizarDesdePlanilla(resultado.registros);

      const response: ApiResponse<ResultadoActualizacionPlanilla> = {
        success: true,
        message: `Planilla actualizada: ${actualizacion.actualizados}/${actualizacion.total_filas} registros`,
        data: actualizacion,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en actualizacion de planilla desde Excel:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al actualizar planilla',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }
}
