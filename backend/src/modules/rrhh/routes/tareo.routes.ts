import { Router } from 'express';
import { TareoController } from '../controllers/tareo.controller';

const router = Router();

router.get('/configuracion', TareoController.obtenerConfiguraciones);
router.get('/configuracion/activa', TareoController.obtenerConfiguracionActiva);
router.post('/configuracion', TareoController.crearConfiguracion);
router.put('/configuracion/:id', TareoController.actualizarConfiguracion);
router.delete('/configuracion/:id', TareoController.eliminarConfiguracion);

router.get('/drive/verificar-conexion', TareoController.verificarConexionDrive);
router.get('/drive/detectar-archivos', TareoController.detectarArchivosEnDrive);
router.get('/drive/archivos-pendientes', TareoController.identificarArchivosPendientes);
router.get('/drive/info-carpeta', TareoController.obtenerInformacionCarpetaDrive);
router.get('/drive/meses-disponibles', TareoController.obtenerMesesDisponibles);
router.get('/drive/buscar-carpeta', TareoController.buscarCarpetaMes);
router.get('/drive/informacion-completa', TareoController.obtenerInformacionCompleta);

router.post('/procesar-archivo/:drive_id', TareoController.procesarArchivoIndividual);

router.post('/parsear-archivo', TareoController.probarParseoArchivo);
router.get('/ubicaciones', TareoController.obtenerUbicaciones);

export default router;
