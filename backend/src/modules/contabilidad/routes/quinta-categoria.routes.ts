import { Router } from 'express';
import { QuintaCategoriaController } from '../controllers/quinta-categoria.controller';

const router = Router();

router.get('/config', QuintaCategoriaController.obtenerConfig);
router.put('/config', QuintaCategoriaController.actualizarConfig);
router.post('/calcular', QuintaCategoriaController.calcular);
router.post('/simular', QuintaCategoriaController.simular);

export default router;
