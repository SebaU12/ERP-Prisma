import { Router } from 'express';
import { listar, obtener, crear, actualizar, eliminar } from '../controllers/users.controller';
import { authenticate } from '../middleware/authenticate';
import { soloAdmin } from '../middleware/authorize';

const router = Router();

router.use(authenticate, soloAdmin);

router.get('/', listar);
router.get('/:id', obtener);
router.post('/', crear);
router.put('/:id', actualizar);
router.delete('/:id', eliminar);

export default router;
