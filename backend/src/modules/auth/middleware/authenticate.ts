import { Request, Response, NextFunction } from 'express';
import { verificarToken } from '../services/auth.service';

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.erp_token as string | undefined;

  if (!token) {
    res.status(401).json({ success: false, message: 'No autenticado' });
    return;
  }

  try {
    const payload = verificarToken(token);
    req.usuario = {
      id: payload.sub,
      email: payload.email,
      rol: payload.rol,
      nombre: '',
      activo: true,
    };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Sesión expirada o inválida' });
  }
}
