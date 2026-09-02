import { Router } from 'express';
import multer from 'multer';
import { PagosController } from '../controllers/pagos.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/remuneracion-mensual/generar', PagosController.generarRemuneracionMensual);
router.get('/remuneracion-mensual/excel', PagosController.descargarPlanillaExcel);
router.put('/remuneracion-mensual/actualizar', upload.single('file'), PagosController.actualizarPlanillaDesdeExcel);
router.post('/remuneracion-mensual/importar-quinta-categoria', PagosController.importarQuintaCategoria);

router.get('/afp-tasas', PagosController.obtenerAfpTasas);
router.put('/afp-tasas', PagosController.actualizarAfpTasas);

router.get('/payroll-config', PagosController.obtenerPayrollConfig);
router.put('/payroll-config', PagosController.actualizarPayrollConfig);

router.get('/formatos-bancos', PagosController.descargarFormatosBancos);

export default router;
