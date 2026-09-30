import { Router } from 'express';
import { DescuentoJudicialController } from '../controllers/descuento-judicial.controller';

const router = Router();

// GET /api/rrhh/descuentos-judiciales?mes=1&anio=2025
router.get('/', DescuentoJudicialController.listar);

// GET /api/rrhh/descuentos-judiciales/empleado/:dni?mes=1&anio=2025
router.get('/empleado/:dni', DescuentoJudicialController.buscarEmpleadoPorDni);

// POST /api/rrhh/descuentos-judiciales
router.post('/', DescuentoJudicialController.crear);

// PATCH /api/rrhh/descuentos-judiciales/:id
router.patch('/:id', DescuentoJudicialController.actualizar);

// DELETE /api/rrhh/descuentos-judiciales/:id
router.delete('/:id', DescuentoJudicialController.eliminar);

export default router;
