import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

import healthRoutes from './routes/health.routes';
import rrhhModule from './modules/rrhh/index';
import contabilidadModule from './modules/contabilidad/index';
import seguroMedicoModule from './modules/seguro-medico/index';
import authModule from './modules/auth/index';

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
app.use(cookieParser());
app.use(rateLimiter);

app.use('/api/auth', authModule);
app.use('/api/health', healthRoutes);
app.use('/api/rrhh', rrhhModule);
app.use('/api/contabilidad', contabilidadModule);
app.use('/api/seguro-medico', seguroMedicoModule);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API ERP Prisma SAC',
    version: '2.0.0',
    modulos: {
      rrhh: '/api/rrhh',
      contabilidad: '/api/contabilidad',
      health: '/api/health'
    },
    timestamp: new Date().toISOString()
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} no encontrado`,
    modulos: {
      rrhh: {
        empleados: '/api/rrhh/empleados',
        tareos: '/api/rrhh/tareos',
        pagos: '/api/rrhh/pagos',
        boletas_pago: '/api/rrhh/boletas-pago'
      },
      contabilidad: '/api/contabilidad',
      health: '/api/health/check'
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
Health:    /api/health/check
RRHH:      /api/rrhh/empleados | /tareos | /pagos | /boletas-pago
Contab.:   /api/contabilidad  (en desarrollo)
Ambiente:  ${process.env.NODE_ENV || 'development'}
DB:        ${process.env.DATABASE_URL ? 'Configurada' : 'No configurada'}
=======================================
  `);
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
