import { Request, Response } from 'express';
import { PagosService } from '../services/pagos.service';
import { PagosExcelService } from '../services/pagos-excel.service';
import { PagosExcelProcessorService } from '../services/pagos-excel-processor.service';
import { PagosUpdateService } from '../services/pagos-update.service';
import { QuintaImportService } from '../services/quinta-import.service';
import { AfpTasasService } from '../services/afp-tasas.service';
import { PayrollConfigService } from '../services/payroll-config.service';
import { BancoFormatosService } from '../services/banco-formatos.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type { PagosGenerarParams, PagosGenerarResultado, ResultadoActualizacionPlanilla, AfpTasaResponse, AfpTasaActualizar, ResultadoActualizacionAfpTasas, QuintaImportRow, ResultadoImportacionQuinta } from '../types/pagos.types';
import type { TasasLegales } from '../services/payroll-config.service';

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

      const resultado = await PagosService.generarConCascadaAnual(params);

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

  static async importarQuintaCategoria(req: Request, res: Response): Promise<void> {
    try {
      const registros = req.body;

      if (!Array.isArray(registros)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El body debe ser un arreglo de registros de quinta categoria',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const resultado = await QuintaImportService.importarRegistros(registros as QuintaImportRow[]);

      const statusCode = resultado.success ? 200 : 400;
      const response: ApiResponse<ResultadoImportacionQuinta> = {
        success: resultado.success,
        message: `Importacion quinta categoria: ${resultado.actualizados}/${resultado.total_filas} registros actualizados`,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(statusCode).json(response);
    } catch (error) {
      console.error('Error en importacion de quinta categoria:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al importar quinta categoria',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerAfpTasas(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio } = req.query;

      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parámetro "mes" es requerido y debe estar entre 1 y 12',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parámetro "anio" es requerido y debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const tasas = await AfpTasasService.obtenerTasasPorMes(mesNumero, anioNumero);

      const response: ApiResponse<AfpTasaResponse[]> = {
        success: true,
        message: `Tasas AFP vigentes para ${mesNumero}/${anioNumero}`,
        data: tasas,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error al obtener tasas AFP:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener tasas AFP',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async actualizarAfpTasas(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio, tasas } = req.body;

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

      if (!Array.isArray(tasas) || tasas.length === 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "tasas" debe ser un arreglo con al menos una tasa AFP',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const camposRequeridos = ['afp_nombre', 'fp', 'seguro', 'comision_ra', 'comision_mixta'];
      for (const tasa of tasas as AfpTasaActualizar[]) {
        for (const campo of camposRequeridos) {
          if (tasa[campo as keyof AfpTasaActualizar] === undefined || tasa[campo as keyof AfpTasaActualizar] === null) {
            const errorResponse: ApiErrorResponse = {
              success: false,
              message: `Falta el campo "${campo}" en una de las tasas`,
              timestamp: new Date().toISOString()
            };
            res.status(400).json(errorResponse);
            return;
          }
        }
      }

      const resultado = await AfpTasasService.actualizarTasasPorMes(mesNumero, anioNumero, tasas as AfpTasaActualizar[]);

      const response: ApiResponse<ResultadoActualizacionAfpTasas> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error al actualizar tasas AFP:', error);

      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al actualizar tasas AFP',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerPayrollConfig(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio } = req.query;
      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        res.status(400).json({ success: false, message: 'El parámetro "mes" debe estar entre 1 y 12', timestamp: new Date().toISOString() });
        return;
      }
      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        res.status(400).json({ success: false, message: 'El parámetro "anio" debe estar entre 2000 y 2100', timestamp: new Date().toISOString() });
        return;
      }

      const tasas = await PayrollConfigService.obtenerPorMes(mesNumero, anioNumero);
      const response: ApiResponse<TasasLegales> = {
        success: true,
        message: `Tasas legales vigentes para ${mesNumero}/${anioNumero}`,
        data: tasas,
        timestamp: new Date().toISOString()
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error al obtener payroll config:', error);
      res.status(500).json({ success: false, message: 'Error interno al obtener tasas legales', timestamp: new Date().toISOString() });
    }
  }

  static async actualizarPayrollConfig(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio, snp_onp, essalud, bonificacion_gratificacion } = req.body;
      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        res.status(400).json({ success: false, message: 'El campo "mes" debe estar entre 1 y 12', timestamp: new Date().toISOString() });
        return;
      }
      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        res.status(400).json({ success: false, message: 'El campo "anio" debe estar entre 2000 y 2100', timestamp: new Date().toISOString() });
        return;
      }

      const tasas: Partial<TasasLegales> = {};
      if (snp_onp !== undefined) tasas.snp_onp = Number(snp_onp);
      if (essalud !== undefined) tasas.essalud = Number(essalud);
      if (bonificacion_gratificacion !== undefined) tasas.bonificacion_gratificacion = Number(bonificacion_gratificacion);

      const resultado = await PayrollConfigService.actualizarPorMes(mesNumero, anioNumero, tasas);
      const response: ApiResponse<{ mensaje: string }> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error al actualizar payroll config:', error);
      res.status(500).json({ success: false, message: 'Error interno al actualizar tasas legales', timestamp: new Date().toISOString() });
    }
  }

  static async descargarFormatosBancos(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio } = req.query;
      const mesNumero = Number(mes);
      const anioNumero = Number(anio);

      if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
        res.status(400).json({ success: false, message: 'El parámetro "mes" debe estar entre 1 y 12', timestamp: new Date().toISOString() });
        return;
      }
      if (!Number.isInteger(anioNumero) || anioNumero < 2000 || anioNumero > 2100) {
        res.status(400).json({ success: false, message: 'El parámetro "anio" debe estar entre 2000 y 2100', timestamp: new Date().toISOString() });
        return;
      }

      const resultado = await BancoFormatosService.generarFormatos(mesNumero, anioNumero);

      const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
      const filename = `Formatos_Bancos_${MESES[mesNumero - 1]}_${anioNumero}.zip`;

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', resultado.zipBuffer.length);
      res.send(resultado.zipBuffer);
    } catch (error) {
      console.error('Error al generar formatos bancos:', error);
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error al generar formatos de bancos',
        timestamp: new Date().toISOString()
      };
      res.status(500).json(errorResponse);
    }
  }
}
