import { Router } from 'express';
import { EmpleadoController } from '../controllers/empleado.controller.js';

const router = Router();

// GET /api/empleados/matriz-personal - Obtener matriz completa de datos personales
router.get('/matriz-personal', EmpleadoController.obtenerMatrizPersonal);

// GET /api/empleados/matriz-personal/resumen - Obtener resumen estadístico
router.get('/matriz-personal/resumen', EmpleadoController.obtenerResumenMatrizPersonal);

// GET /api/empleados/activos - Obtener solo empleados activos
router.get('/activos', EmpleadoController.obtenerEmpleadosActivos);

// GET /api/empleados/por-area - Obtener empleados por área (query parameter: area)
router.get('/por-area', EmpleadoController.obtenerEmpleadosPorArea);

// GET /api/empleados/:id - Obtener empleado específico por ID
router.get('/:id', EmpleadoController.obtenerEmpleadoPorId);

export default router;
