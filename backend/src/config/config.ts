import dotenv from 'dotenv';

dotenv.config();

interface Config {
  server: {
    port: number;
    nodeEnv: string;
    frontendUrl: string;
  };
  database: {
    url: string;
  };
  cors: {
    origin: string;
  };
  rateLimiting: {
    windowMs: number;
    maxRequests: number;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  upload: {
    maxFileSize: string;
    uploadPath: string;
  };
  logging: {
    level: string;
    file: string;
  };
  prisma: {
    queryLog: boolean;
    infoLog: boolean;
    warnLog: boolean;
    errorLog: boolean;
  };
  rrhh: {
    modoPruebas: boolean;
  };
}

const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  },
  database: {
    url: process.env.DATABASE_URL || 'postgresql://erp_user:erp_password_2024@localhost:5432/erp_prisma_db',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  },
  rateLimiting: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'fallback_jwt_secret_change_this',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  upload: {
    maxFileSize: process.env.MAX_FILE_SIZE || '10MB',
    uploadPath: process.env.UPLOAD_PATH || './uploads',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/app.log',
  },
  prisma: {
    queryLog: process.env.PRISMA_QUERY_LOG === 'true',
    infoLog: process.env.PRISMA_INFO_LOG === 'true',
    warnLog: process.env.PRISMA_WARN_LOG === 'true' || true,
    errorLog: process.env.PRISMA_ERROR_LOG === 'true' || true,
  },
  rrhh: {
    modoPruebas: process.env.RRHH_MODO_PRUEBAS === 'true',
  },
};

export default config;
