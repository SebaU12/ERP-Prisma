import { Router } from 'express';
import { EmpleadoController } from '../controllers/empleado.controller';

const router = Router();

router.get('/matriz-personal', EmpleadoController.obtenerMatrizPersonal);

router.get('/matriz-personal/operativos', EmpleadoController.obtenerMatrizPersonalOperativos);

router.get('/matriz-personal/administrativos', EmpleadoController.obtenerMatrizPersonalAdministrativos);

router.get('/matriz-personal/cesados', EmpleadoController.obtenerMatrizPersonalCesados);

router.get('/matriz-personal/resumen', EmpleadoController.obtenerResumenMatrizPersonal);

router.get('/matriz-personal/excel', EmpleadoController.descargarMatrizExcel);

router.get('/matriz-personal/operativos/excel', EmpleadoController.descargarMatrizOperativosExcel);

router.get('/matriz-personal/administrativos/excel', EmpleadoController.descargarMatrizAdministrativosExcel);

router.get('/matriz-personal/cesados/excel', EmpleadoController.descargarMatrizCesadosExcel);

router.get('/tipos', EmpleadoController.obtenerTiposEmpleado);

router.get('/activos', EmpleadoController.obtenerEmpleadosActivos);

router.get('/por-area', EmpleadoController.obtenerEmpleadosPorArea);

router.get('/:id', EmpleadoController.obtenerEmpleadoPorId);

export default router;