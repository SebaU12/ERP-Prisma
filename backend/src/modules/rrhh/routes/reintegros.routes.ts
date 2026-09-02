import { Router } from 'express';
import multer from 'multer';
import { ReintegrosController } from '../controllers/reintegros.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', ReintegrosController.getByPeriodo);
router.post('/upload', upload.single('file'), ReintegrosController.subirReintegros);

export default router;
