import { Router } from 'express';
import multer from 'multer';
import { EmpleadoController } from '../controllers/empleado.controller';

const router = Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const esExcel =
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.endsWith('.xlsx') ||
      file.originalname.endsWith('.xls');
    const esCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/csv' ||
      file.originalname.endsWith('.csv');
    if (esExcel || esCsv) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls) o CSV (.csv)'));
    }
  }
});

router.get('/matriz-personal', EmpleadoController.obtenerMatrizPersonal);

router.get('/matriz-personal/operativos', EmpleadoController.obtenerMatrizPersonalOperativos);

router.get('/matriz-personal/administrativos', EmpleadoController.obtenerMatrizPersonalAdministrativos);

router.get('/matriz-personal/cesados', EmpleadoController.obtenerMatrizPersonalCesados);

router.get('/matriz-personal/resumen', EmpleadoController.obtenerResumenMatrizPersonal);

router.get('/matriz-personal/excel', EmpleadoController.descargarMatrizExcel);

router.get('/matriz-personal/operativos/excel', EmpleadoController.descargarMatrizOperativosExcel);

router.get('/matriz-personal/administrativos/excel', EmpleadoController.descargarMatrizAdministrativosExcel);

router.get('/matriz-personal/cesados/excel', EmpleadoController.descargarMatrizCesadosExcel);

router.get('/matriz-personal/plantillas/operativos', EmpleadoController.descargarPlantillaOperativos);

router.get('/matriz-personal/plantillas/administrativos', EmpleadoController.descargarPlantillaAdministrativos);

router.put('/matriz-personal/actualizar', upload.single('archivo'), EmpleadoController.actualizarMatrizDesdeExcel);

router.post('/matriz-personal/crear', upload.single('archivo'), EmpleadoController.crearEmpleadosMasivamente);

router.post('/empleado', EmpleadoController.crearEmpleado);

router.put('/empleado/:dni', EmpleadoController.actualizarEmpleadoIndividual);

router.post('/empleado/:dni/cesar', EmpleadoController.cesarEmpleado);

router.post('/empleado/:dni/reintegrar', EmpleadoController.reintegrarEmpleado);

router.get('/:id/historial-laboral', EmpleadoController.obtenerHistorialLaboral);

router.get('/tipos', EmpleadoController.obtenerTiposEmpleado);

router.get('/activos', EmpleadoController.obtenerEmpleadosActivos);

router.get('/por-area', EmpleadoController.obtenerEmpleadosPorArea);

router.get('/:id', EmpleadoController.obtenerEmpleadoPorId);

export default router;
