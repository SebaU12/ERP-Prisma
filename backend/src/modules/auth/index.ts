import { Router } from 'express';
import authRoutes from './routes/auth.routes';
import usersRoutes from './routes/users.routes';

const router = Router();

router.use('/', authRoutes);
router.use('/usuarios', usersRoutes);

export default router;
