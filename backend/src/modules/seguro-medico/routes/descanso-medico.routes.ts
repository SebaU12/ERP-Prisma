import { Router } from 'express';
import multer from 'multer';
import { DescansoMedicoController } from '../controllers/descanso-medico.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/actual', DescansoMedicoController.getCargaActual);
router.get('/historial', DescansoMedicoController.getHistorialCargas);
router.post('/upload', upload.single('file'), DescansoMedicoController.subirDescansosMedicos);
router.delete('/:id', DescansoMedicoController.eliminarCarga);

export default router;
