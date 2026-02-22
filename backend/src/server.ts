import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

import healthRoutes from './routes/health.routes';
import empleadoRoutes from './routes/empleado.routes';
import tareoRoutes from './routes/tareo.routes';
import pagosRoutes from './routes/pagos.routes';
import boletaPagoRoutes from './routes/boleta-pago.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(rateLimiter);

app.use('/api/health', healthRoutes);
app.use('/api/empleados', empleadoRoutes);
app.use('/api/tareos', tareoRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/boletas-pago', boletaPagoRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API ERP Prisma SAC - Sistema de Recursos Humanos',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      empleados: '/api/empleados',
      tareos: '/api/tareos',
      pagos: '/api/pagos',
      boletas_pago: '/api/boletas-pago',
      documentation: 'Ver README.md para documentacion completa'
    },
    timestamp: new Date().toISOString()
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} no encontrado`,
    availableEndpoints: {
      health: [
        'GET /api/health/check',
        'GET /api/health/database'
      ],
      empleados: [
        'GET /api/empleados/matriz-personal',
        'GET /api/empleados/matriz-personal?tipo=OPERATIVO',
        'GET /api/empleados/matriz-personal?tipo=ADMINISTRATIVO',
        'GET /api/empleados/matriz-personal?tipo=CESADO',
        'GET /api/empleados/matriz-personal/operativos',
        'GET /api/empleados/matriz-personal/administrativos',
        'GET /api/empleados/matriz-personal/cesados',
        'GET /api/empleados/matriz-personal/resumen',
        'GET /api/empleados/matriz-personal/excel',
        'GET /api/empleados/matriz-personal/excel?tipo=OPERATIVO',
        'GET /api/empleados/matriz-personal/excel?tipo=ADMINISTRATIVO',
        'GET /api/empleados/matriz-personal/excel?tipo=CESADO',
        'GET /api/empleados/matriz-personal/operativos/excel',
        'GET /api/empleados/matriz-personal/administrativos/excel',
        'GET /api/empleados/matriz-personal/cesados/excel',
        'GET /api/empleados/tipos',
        'GET /api/empleados/activos',
        'GET /api/empleados/por-area?area={nombre_area}',
        'GET /api/empleados/{id}',
        'PUT  /api/empleados/matriz-personal/actualizar?tipo=OPERATIVO (multipart/form-data)'
      ],
      tareos: [
        'GET /api/tareos/configuracion',
        'GET /api/tareos/configuracion/activa',
        'POST /api/tareos/configuracion',
        'PUT /api/tareos/configuracion/{id}',
        'DELETE /api/tareos/configuracion/{id}',
        'GET /api/tareos/drive/verificar-conexion',
        'GET /api/tareos/drive/detectar-archivos',
        'GET /api/tareos/drive/archivos-pendientes',
        'GET /api/tareos/drive/info-carpeta',
        'POST /api/tareos/procesar-archivo/{drive_id}',
        'POST /api/tareos/parsear-archivo',
        'GET /api/tareos/ubicaciones'
      ],
      pagos: [
        'POST /api/pagos/remuneracion-mensual/generar'
      ],
      boletas_pago: [
        'GET /api/boletas-pago/{dni}/{mes}/{anio}',
        'GET /api/boletas-pago/masivo/{mes}/{anio}',
        'POST /api/boletas-pago/generar'
      ]
    },
    timestamp: new Date().toISOString()
  });
});

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`
=======================================
Servidor ERP Prisma SAC iniciado
=======================================
URL: http://localhost:${PORT}
Health Check: http://localhost:${PORT}/api/health/check
Matriz Personal: http://localhost:${PORT}/api/empleados/matriz-personal
Tareos: http://localhost:${PORT}/api/tareos/configuracion
Ambiente: ${process.env.NODE_ENV || 'development'}
Base de Datos: ${process.env.DATABASE_URL ? 'Configurada' : 'No configurada'}
=======================================
  `);

  if ((process.env.NODE_ENV || 'development') === 'development') {
    console.log(`
Endpoints disponibles:
    GET  /api/health/check
    GET  /api/health/database
    GET  /api/empleados/matriz-personal
    GET  /api/empleados/matriz-personal/resumen
    GET  /api/empleados/activos
    GET  /api/empleados/por-area?area=OPERACIONES
    GET  /api/empleados/:id
    GET  /api/tareos/configuracion
    GET  /api/tareos/configuracion/activa
    POST /api/tareos/configuracion
    PUT  /api/tareos/configuracion/:id
    DEL  /api/tareos/configuracion/:id
    GET  /api/tareos/drive/verificar-conexion
    GET  /api/tareos/drive/detectar-archivos
    GET  /api/tareos/drive/archivos-pendientes
    GET  /api/tareos/drive/info-carpeta
    POST /api/tareos/procesar-archivo/:drive_id
    POST /api/tareos/parsear-archivo
    GET  /api/tareos/ubicaciones
    POST /api/pagos/remuneracion-mensual/generar
    GET  /api/boletas-pago/:dni/:mes/:anio
    GET  /api/boletas-pago/masivo/:mes/:anio
    POST /api/boletas-pago/generar

Fase 3 - Procesamiento XLSX implementado:
    - Descarga automatica de archivos desde Drive
    - Conversion XLSX a datos estructurados
    - Deteccion inteligente de columnas de empleados
    - Validacion y mapeo automatico de campos
    - Insercion en base de datos con validaciones
    `);
  }
});

process.on('SIGTERM', () => {
  console.log('Señal SIGTERM recibida. Cerrando servidor...');
  server.close(() => {
    console.log('Servidor cerrado');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('Señal SIGINT recibida. Cerrando servidor...');
  server.close(() => {
    console.log('Servidor cerrado');
    process.exit(0);
  });
});

export default app;
