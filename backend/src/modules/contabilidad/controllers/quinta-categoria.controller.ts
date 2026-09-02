import { Request, Response } from 'express';
import { QuintaCategoriaService } from '../services/quinta-categoria.service';
import type { ApiResponse, ApiErrorResponse, QuintaCategoriaData, TramoImpuesto } from '../types/quinta-categoria.types';

export class QuintaCategoriaController {
  static async obtenerConfig(req: Request, res: Response): Promise<void> {
    try {
      const anioParam = req.query.anio;
      const anio = anioParam ? Number(anioParam) : new Date().getFullYear();

      if (isNaN(anio) || anio < 2000 || anio > 2100) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El parámetro "anio" debe estar entre 2000 y 2100',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const data = await QuintaCategoriaService.getConfig(anio);

      const response: ApiResponse<typeof data> = {
        success: true,
        message: `Parámetros de 5ta categoría para ${anio}`,
        data,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al obtener parámetros de 5ta categoría',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(errorResponse);
    }
  }

  static async actualizarConfig(req: Request, res: Response): Promise<void> {
    try {
      const { anio, valor_uit, tramos_quinta } = req.body;

      const anioNum = Number(anio);
      if (!Number.isInteger(anioNum) || anioNum < 2000 || anioNum > 2100) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "anio" debe ser un entero entre 2000 y 2100',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const uitNum = Number(valor_uit);
      if (isNaN(uitNum) || uitNum <= 0) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "valor_uit" debe ser un número positivo',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      if (!Array.isArray(tramos_quinta) || tramos_quinta.length === 0) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "tramos_quinta" debe ser un array con al menos un tramo',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const result = await QuintaCategoriaService.actualizarConfig({
        anio: anioNum,
        valor_uit: uitNum,
        tramos_quinta: tramos_quinta as TramoImpuesto[],
      });

      const response: ApiResponse<typeof result> = {
        success: true,
        message: result.mensaje,
        data: result,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al actualizar parámetros de 5ta categoría',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(errorResponse);
    }
  }

  static async calcular(req: Request, res: Response): Promise<void> {
    try {
      const {
        dni_empleado,
        mes_calculo,
        anio,
        sueldo_base_mensual,
        fecha_inicio_laboral,
        aplica_bono_hr,
        monto_bono_hr,
      } = req.body;

      const anioNum = anio !== undefined ? Number(anio) : new Date().getFullYear();
      if (!Number.isInteger(anioNum) || anioNum < 2000 || anioNum > 2100) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "anio" debe ser un entero entre 2000 y 2100',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      if (typeof dni_empleado !== 'string' || !/^\d{7,8}$/.test(dni_empleado)) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "dni_empleado" debe ser un DNI de 7 u 8 dígitos',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const mesNum = Number(mes_calculo);
      if (!Number.isInteger(mesNum) || mesNum < 1 || mesNum > 12) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "mes_calculo" debe ser un entero entre 1 y 12',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const sueldoNum = Number(sueldo_base_mensual);
      if (isNaN(sueldoNum) || sueldoNum <= 0) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "sueldo_base_mensual" debe ser un número positivo',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      if (typeof fecha_inicio_laboral !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha_inicio_laboral)) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "fecha_inicio_laboral" debe tener formato YYYY-MM-DD',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      if (typeof aplica_bono_hr !== 'boolean') {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "aplica_bono_hr" debe ser un booleano',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const bonusNum = aplica_bono_hr ? Number(monto_bono_hr) : 0;
      if (aplica_bono_hr && (isNaN(bonusNum) || bonusNum < 0)) {
        const error: ApiErrorResponse = {
          success: false,
          message: 'El campo "monto_bono_hr" debe ser un número mayor o igual a 0 cuando aplica_bono_hr es true',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(error);
        return;
      }

      const result = await QuintaCategoriaService.calcular({
        dni_empleado,
        mes_calculo: mesNum,
        anio: anioNum,
        sueldo_base_mensual: sueldoNum,
        fecha_inicio_laboral,
        aplica_bono_hr,
        monto_bono_hr: bonusNum,
      });

      const response: ApiResponse<QuintaCategoriaData> = {
        success: true,
        message: `Retención 5ta categoría calculada para DNI ${dni_empleado} — mes ${mesNum}/${result.anio}`,
        data: result,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al calcular la retención de 5ta categoría',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(errorResponse);
    }
  }

  static async simular(req: Request, res: Response): Promise<void> {
    try {
      const {
        anio,
        sueldo_basico,
        asignacion_familiar,
        fecha_inicio_laboral,
        aplica_bono_hr,
        monto_bono_hr,
        monto_utilidades,
        fecha_pago_utilidades,
      } = req.body;

      const anioNum = Number(anio);
      const sueldoNum = Number(sueldo_basico);
      const asigNum = Number(asignacion_familiar ?? 0);
      const bonoNum = Number(monto_bono_hr ?? 0);
      const utilidadesNum = Number(monto_utilidades ?? 0);

      if (!Number.isInteger(anioNum) || anioNum < 2000 || anioNum > 2100) {
        return void res.status(400).json({ success: false, message: 'El campo "anio" debe ser un entero entre 2000 y 2100', timestamp: new Date().toISOString() });
      }
      if (isNaN(sueldoNum) || sueldoNum <= 0) {
        return void res.status(400).json({ success: false, message: 'El campo "sueldo_basico" debe ser mayor a 0', timestamp: new Date().toISOString() });
      }
      if (isNaN(asigNum) || asigNum < 0) {
        return void res.status(400).json({ success: false, message: 'El campo "asignacion_familiar" debe ser mayor o igual a 0', timestamp: new Date().toISOString() });
      }
      if (typeof fecha_inicio_laboral !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha_inicio_laboral)) {
        return void res.status(400).json({ success: false, message: 'El campo "fecha_inicio_laboral" debe tener formato YYYY-MM-DD', timestamp: new Date().toISOString() });
      }
      if (typeof aplica_bono_hr !== 'boolean') {
        return void res.status(400).json({ success: false, message: 'El campo "aplica_bono_hr" debe ser booleano', timestamp: new Date().toISOString() });
      }
      if (isNaN(bonoNum) || bonoNum < 0) {
        return void res.status(400).json({ success: false, message: 'El campo "monto_bono_hr" debe ser mayor o igual a 0', timestamp: new Date().toISOString() });
      }
      if (isNaN(utilidadesNum) || utilidadesNum < 0) {
        return void res.status(400).json({ success: false, message: 'El campo "monto_utilidades" debe ser mayor o igual a 0', timestamp: new Date().toISOString() });
      }
      if (fecha_pago_utilidades && !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha_pago_utilidades))) {
        return void res.status(400).json({ success: false, message: 'El campo "fecha_pago_utilidades" debe tener formato YYYY-MM-DD', timestamp: new Date().toISOString() });
      }

      const result = await QuintaCategoriaService.simular({
        anio: anioNum,
        sueldo_basico: sueldoNum,
        asignacion_familiar: asigNum,
        fecha_inicio_laboral,
        aplica_bono_hr,
        monto_bono_hr: bonoNum,
        monto_utilidades: utilidadesNum,
        fecha_pago_utilidades,
      });

      return void res.status(200).json({
        success: true,
        message: `Simulación anual de 5ta categoría generada para ${anioNum}`,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      return void res.status(500).json({
        success: false,
        message: 'Error al simular 5ta categoría',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
