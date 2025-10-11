import { Router } from 'express';
import { TareoController } from '../controllers/tareo.controller.js';

const router = Router();

// Rutas para configuracion de tareos
router.get('/configuracion', TareoController.obtenerConfiguraciones);
router.get('/configuracion/activa', TareoController.obtenerConfiguracionActiva);
router.post('/configuracion', TareoController.crearConfiguracion);
router.put('/configuracion/:id', TareoController.actualizarConfiguracion);
router.delete('/configuracion/:id', TareoController.eliminarConfiguracion);

// Rutas de Google Drive
router.get('/drive/verificar-conexion', TareoController.verificarConexionDrive);
router.get('/drive/detectar-archivos', TareoController.detectarArchivosEnDrive);
router.get('/drive/archivos-pendientes', TareoController.identificarArchivosPendientes);
router.get('/drive/info-carpeta', TareoController.obtenerInformacionCarpetaDrive);

// Rutas de procesamiento (NUEVAS)
router.post('/procesar-archivo/:drive_id', TareoController.procesarArchivoIndividual);

// Rutas de utilidad
router.post('/parsear-archivo', TareoController.probarParseoArchivo);
router.get('/ubicaciones', TareoController.obtenerUbicaciones);

export default router;
