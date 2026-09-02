import { Router } from 'express';
import multer from 'multer';
import { UtilidadesController } from '../controllers/utilidades.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/anios', UtilidadesController.getAniosDisponibles);
router.get('/', UtilidadesController.getByAnio);
router.post('/upload', upload.single('file'), UtilidadesController.subirUtilidades);
router.post('/:id/confirmar', UtilidadesController.confirmarUtilidades);
router.post('/:id/cancelar', UtilidadesController.cancelarUtilidadesPendientes);

export default router;
