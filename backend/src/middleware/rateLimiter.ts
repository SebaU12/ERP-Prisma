import rateLimit from 'express-rate-limit';

export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 2000, // Limite de 2000 requests por ventana de tiempo por IP
  message: {
    success: false,
    message: 'Demasiadas solicitudes desde esta IP, intenta de nuevo en 15 minutos'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Evitar rate limiting en desarrollo local para no bloquear flujos intensivos
    const isDevelopment = process.env.NODE_ENV === 'development';
    const ip = req.ip || '';
    const forwardedFor = typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for']
      : '';
    const isLocalhost =
      ip === '127.0.0.1' ||
      ip === '::1' ||
      ip === '::ffff:127.0.0.1' ||
      forwardedFor.includes('127.0.0.1') ||
      forwardedFor.includes('::1');
    
    return isDevelopment && isLocalhost;
  }
});
