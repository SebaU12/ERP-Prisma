import { Request, Response, NextFunction } from 'express';
import type { RolNombre } from '../types/auth.types';

export function authorize(...roles: RolNombre[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      res.status(403).json({ success: false, message: 'No tienes permiso para realizar esta acción' });
      return;
    }
    next();
  };
}

export const soloAdmin = authorize('ADMIN');
