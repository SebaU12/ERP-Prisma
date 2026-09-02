import { Router } from 'express';
import descansoMedicoRoutes from './routes/descanso-medico.routes';

const router = Router();

router.use('/descansos-medicos', descansoMedicoRoutes);

export default router;
