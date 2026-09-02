import { Request, Response } from 'express';
import { PrestamoService } from '../services/prestamo.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type {
  PrestamoInput,
  ListarPrestamosResponse,
  EmpleadoInfoParaPrestamo,
  ImportarPrestamosResultado,
} from '../types/prestamo.types';

export class PrestamoController {
  static async buscarEmpleadoPorDni(req: Request, res: Response): Promise<void> {
    try {
      const { dni } = req.params;

      if (!dni || !/^\d{7,8}$/.test(dni)) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'DNI inválido. Debe tener 7 u 8 dígitos.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const empleado = await PrestamoService.buscarEmpleadoPorDni(dni);

      if (!empleado) {
        const err: ApiErrorResponse = {
          success: false,
          message: `No se encontró empleado con DNI ${dni}.`,
          timestamp: new Date().toISOString(),
        };
        res.status(404).json(err);
        return;
      }

      const response: ApiResponse<EmpleadoInfoParaPrestamo> = {
        success: true,
        message: 'Empleado encontrado.',
        data: empleado,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en buscarEmpleadoPorDni:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al buscar empleado.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async listarPrestamos(req: Request, res: Response): Promise<void> {
    try {
      const tipoPrestamo = typeof req.query.tipo_prestamo === 'string' ? req.query.tipo_prestamo : undefined;
      const data = await PrestamoService.listarPrestamos(tipoPrestamo);

      const response: ApiResponse<ListarPrestamosResponse> = {
        success: true,
        message: `${data.prestamos.length} préstamo(s) encontrado(s).`,
        data,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en listarPrestamos:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al listar préstamos.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async crearPrestamo(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body as Partial<PrestamoInput>;

      // Validaciones básicas
      const errores: string[] = [];
      if (!body.dni) errores.push('dni es requerido');
      if (!body.concepto_descuento) errores.push('concepto_descuento es requerido');
      if (!body.sub_concepto_descuento) errores.push('sub_concepto_descuento es requerido');
      if (!body.deuda_total || Number(body.deuda_total) <= 0) errores.push('deuda_total debe ser mayor a 0');
      if (!body.numero_cuotas || Number(body.numero_cuotas) < 1) errores.push('numero_cuotas debe ser al menos 1');
      if (!body.fecha_inicio) errores.push('fecha_inicio es requerido');

      if (errores.length > 0) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Datos inválidos: ' + errores.join(', '),
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const result = await PrestamoService.crearPrestamo(body as PrestamoInput);

      const response: ApiResponse<{ id: number }> = {
        success: true,
        message: 'Préstamo creado exitosamente.',
        data: result,
        timestamp: new Date().toISOString(),
      };
      res.status(201).json(response);
    } catch (error) {
      console.error('Error en crearPrestamo:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al crear préstamo.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async actualizarPrestamo(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id ?? '');
      if (isNaN(id)) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'ID de préstamo inválido.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      await PrestamoService.actualizarPrestamo(id, req.body);

      const response: ApiResponse<null> = {
        success: true,
        message: 'Préstamo actualizado exitosamente.',
        data: null,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en actualizarPrestamo:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al actualizar préstamo.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async eliminarPrestamo(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id ?? '');
      if (isNaN(id)) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'ID de préstamo inválido.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      await PrestamoService.eliminarPrestamo(id);

      const response: ApiResponse<null> = {
        success: true,
        message: 'Préstamo eliminado exitosamente.',
        data: null,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en eliminarPrestamo:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al eliminar préstamo.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async descargarExcel(req: Request, res: Response): Promise<void> {
    try {
      const buffer = await PrestamoService.generarExcelVista();
      const now = new Date();
      const filename = `Control_Prestamos_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}.xlsx`;

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarExcel:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al generar Excel.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async descargarPlantillaExcel(req: Request, res: Response): Promise<void> {
    try {
      const buffer = await PrestamoService.generarPlantillaImportacion();
      const now = new Date();
      const filename = `Plantilla_Prestamos_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}.xlsx`;

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarPlantillaExcel:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al generar plantilla de importación.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(err);
    }
  }

  static async importarExcel(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        const err: ApiErrorResponse = {
          success: false,
          message: 'Se requiere un archivo Excel (.xlsx) exportado desde préstamos.',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(err);
        return;
      }

      const resultado = await PrestamoService.importarExcel(req.file.buffer);

      const response: ApiResponse<ImportarPrestamosResultado> = {
        success: true,
        message: `Importación completada: ${resultado.creados} creados y ${resultado.actualizados} actualizados.`,
        data: resultado,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (error) {
      console.error('Error en importarExcel:', error);
      const err: ApiErrorResponse = {
        success: false,
        message: 'Error al importar Excel de préstamos.',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
      res.status(400).json(err);
    }
  }
}
