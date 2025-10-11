import { Router } from 'express';
import { checkHealth, checkDatabase } from '../controllers/health.controller';

const router = Router();

router.get('/check', checkHealth);
router.get('/database', checkDatabase);

export default router;
