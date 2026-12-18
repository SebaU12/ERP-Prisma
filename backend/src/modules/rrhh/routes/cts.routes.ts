import { Router } from 'express';
import multer from 'multer';
import { CTSController } from '../controllers/cts.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/periodos', CTSController.getPeriodos);
router.post('/periodos/calcular', CTSController.calcularCTS);
router.post('/periodos/importar', upload.single('file'), CTSController.importarCTS);
router.get('/periodos/:id/empleados', CTSController.getEmpleados);
router.get('/periodos/:id/exportar-excel', CTSController.exportarExcel);
router.delete('/periodos/:id', CTSController.deletePeriodo);

export default router;
