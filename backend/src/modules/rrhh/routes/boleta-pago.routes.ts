import { Router } from 'express';
import { BoletaPagoController } from '../controllers/boleta-pago.controller';

const router = Router();

/**
 * IMPORTANTE: Las rutas específicas deben ir ANTES de las rutas con parámetros genéricos
 * para que Express las evalúe en el orden correcto
 */

/**
 * POST /api/boletas-pago/generar
 * Genera boleta mediante body JSON
 *
 * @body dni - DNI del empleado
 * @body mes - Mes (1-12)
 * @body anio - Año (YYYY)
 *
 * @example POST /api/boletas-pago/generar
 * Body: { "dni": "12345678", "mes": 1, "anio": 2026 }
 */
router.post('/generar', BoletaPagoController.generarBoletaPost);

/**
 * GET /api/boletas-pago/masivo/:mes/:anio
 * Obtiene boletas de todos los empleados para un mes/año
 *
 * @param mes - Mes (1-12)
 * @param anio - Año (YYYY)
 *
 * @example GET /api/boletas-pago/masivo/1/2026
 */
router.get('/masivo/:mes/:anio', BoletaPagoController.obtenerBoletasMasivas);

/**
 * GET /api/boletas-pago/:dni/:mes/:anio
 * Obtiene la boleta de pago de un empleado específico para un mes/año
 *
 * @param dni - DNI del empleado (7-8 dígitos)
 * @param mes - Mes (1-12)
 * @param anio - Año (YYYY)
 *
 * @example GET /api/boletas-pago/12345678/1/2026
 */
router.get('/:dni/:mes/:anio', BoletaPagoController.obtenerBoleta);

export default router;
