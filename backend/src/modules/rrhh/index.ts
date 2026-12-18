import { Router } from 'express';
import empleadoRoutes from './routes/empleado.routes';
import prestamoRoutes from './routes/prestamo.routes';
import tareoRoutes from './routes/tareo.routes';
import pagosRoutes from './routes/pagos.routes';
import boletaPagoRoutes from './routes/boleta-pago.routes';
import utilidadesRoutes from './routes/utilidades.routes';
import reintegrosRoutes from './routes/reintegros.routes';
import descuentoJudicialRoutes from './routes/descuento-judicial.routes';
import ctsRoutes from './routes/cts.routes';

const router = Router();

router.use('/empleados', empleadoRoutes);
router.use('/prestamos', prestamoRoutes);
router.use('/tareos', tareoRoutes);
router.use('/pagos', pagosRoutes);
router.use('/boletas-pago', boletaPagoRoutes);
router.use('/utilidades', utilidadesRoutes);
router.use('/reintegros', reintegrosRoutes);
router.use('/descuentos-judiciales', descuentoJudicialRoutes);
router.use('/cts', ctsRoutes);

export default router;
