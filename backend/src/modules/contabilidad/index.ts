import { Router } from 'express';
import quintaCategoriaRoutes from './routes/quinta-categoria.routes';

const router = Router();

router.use('/quinta-categoria', quintaCategoriaRoutes);

export default router;
