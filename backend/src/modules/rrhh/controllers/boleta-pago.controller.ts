import type { Request, Response } from 'express';
import { BoletaPagoService } from '../services/boleta-pago.service';

export class BoletaPagoController {

  /**
   * GET /api/boletas-pago/:dni/:mes/:anio
   * Genera y retorna la boleta de pago para un empleado específico
   */
  static async obtenerBoleta(req: Request, res: Response): Promise<void> {
    try {
      const { dni, mes, anio } = req.params;

      // Validar parámetros
      if (!dni || !mes || !anio) {
        res.status(400).json({
          success: false,
          error: 'Parámetros incompletos. Se requiere: dni, mes y año'
        });
        return;
      }

      const mesNum = parseInt(mes, 10);
      const anioNum = parseInt(anio, 10);

      if (isNaN(mesNum) || isNaN(anioNum)) {
        res.status(400).json({
          success: false,
          error: 'Mes y año deben ser números válidos'
        });
        return;
      }

      // Generar boleta
      const resultado = await BoletaPagoService.generarBoleta({
        dni,
        mes: mesNum,
        anio: anioNum
      });

      if (!resultado.success) {
        res.status(404).json(resultado);
        return;
      }

      res.status(200).json(resultado);

    } catch (error) {
      console.error('Error en BoletaPagoController.obtenerBoleta:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor al generar boleta'
      });
    }
  }

  /**
   * GET /api/boletas-pago/masivo/:mes/:anio
   * Genera boletas para todos los empleados del mes/año
   */
  static async obtenerBoletasMasivas(req: Request, res: Response): Promise<void> {
    try {
      const { mes, anio } = req.params;

      // Validar parámetros
      if (!mes || !anio) {
        res.status(400).json({
          success: false,
          error: 'Parámetros incompletos. Se requiere: mes y año'
        });
        return;
      }

      const mesNum = parseInt(mes, 10);
      const anioNum = parseInt(anio, 10);

      if (isNaN(mesNum) || isNaN(anioNum)) {
        res.status(400).json({
          success: false,
          error: 'Mes y año deben ser números válidos'
        });
        return;
      }

      // Generar boletas masivas
      const resultado = await BoletaPagoService.generarBoletasMasivas(mesNum, anioNum);

      if (!resultado.success) {
        res.status(404).json(resultado);
        return;
      }

      res.status(200).json(resultado);

    } catch (error) {
      console.error('Error en BoletaPagoController.obtenerBoletasMasivas:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor al generar boletas masivas'
      });
    }
  }

  /**
   * POST /api/boletas-pago/generar
   * Genera boleta mediante body (alternativa a params en URL)
   */
  static async generarBoletaPost(req: Request, res: Response): Promise<void> {
    try {
      const { dni, mes, anio } = req.body;

      // Validar parámetros
      if (!dni || !mes || !anio) {
        res.status(400).json({
          success: false,
          error: 'Parámetros incompletos. Se requiere: dni, mes y anio en el body'
        });
        return;
      }

      // Generar boleta
      const resultado = await BoletaPagoService.generarBoleta({
        dni,
        mes,
        anio
      });

      if (!resultado.success) {
        res.status(404).json(resultado);
        return;
      }

      res.status(200).json(resultado);

    } catch (error) {
      console.error('Error en BoletaPagoController.generarBoletaPost:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor al generar boleta'
      });
    }
  }
}
