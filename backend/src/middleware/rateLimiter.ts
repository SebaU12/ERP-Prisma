import rateLimit from 'express-rate-limit';

export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Limite de 100 requests por ventana de tiempo por IP
  message: {
    success: false,
    message: 'Demasiadas solicitudes desde esta IP, intenta de nuevo en 15 minutos'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Evitar rate limiting en health checks desde localhost en desarrollo
    const isDevelopment = process.env.NODE_ENV === 'development';
    const isHealthCheck = req.path.includes('/health');
    const isLocalhost = req.ip === '127.0.0.1' || req.ip === '::1';
    
    return isDevelopment && isHealthCheck && isLocalhost;
  }
});
