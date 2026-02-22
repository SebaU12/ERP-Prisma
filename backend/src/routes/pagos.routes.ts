import { Router } from 'express';
import multer from 'multer';
import { PagosController } from '../controllers/pagos.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/remuneracion-mensual/generar', PagosController.generarRemuneracionMensual);
router.get('/remuneracion-mensual/excel', PagosController.descargarPlanillaExcel);
router.put('/remuneracion-mensual/actualizar', upload.single('file'), PagosController.actualizarPlanillaDesdeExcel);

export default router;
