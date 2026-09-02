import { Router } from 'express';
import multer from 'multer';
import { PrestamoController } from '../controllers/prestamo.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// GET /api/rrhh/prestamos
router.get('/', PrestamoController.listarPrestamos);

// GET /api/rrhh/prestamos/excel
router.get('/excel', PrestamoController.descargarExcel);

// GET /api/rrhh/prestamos/excel/plantilla
router.get('/excel/plantilla', PrestamoController.descargarPlantillaExcel);

// POST /api/rrhh/prestamos/excel/import
router.post('/excel/import', upload.single('file'), PrestamoController.importarExcel);

// GET /api/rrhh/prestamos/empleado/:dni
router.get('/empleado/:dni', PrestamoController.buscarEmpleadoPorDni);

// POST /api/rrhh/prestamos
router.post('/', PrestamoController.crearPrestamo);

// PATCH /api/rrhh/prestamos/:id
router.patch('/:id', PrestamoController.actualizarPrestamo);

// DELETE /api/rrhh/prestamos/:id
router.delete('/:id', PrestamoController.eliminarPrestamo);

export default router;
