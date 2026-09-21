import { Request, Response } from 'express';
import { login } from '../services/auth.service';

const COOKIE_NAME = 'erp_token';
const COOKIE_MAX_AGE = 24 * 60 * 60 * 1000; // 24 horas
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';

export async function loginHandler(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email y contraseña son requeridos' });
      return;
    }

    const { token, usuario } = await login({ email, password });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: COOKIE_SECURE,
      sameSite: 'lax',
      maxAge: COOKIE_MAX_AGE,
    });

    res.json({ success: true, data: { usuario }, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: error instanceof Error ? error.message : 'Error al iniciar sesión',
    });
  }
}

export function logoutHandler(req: Request, res: Response): void {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: 'lax',
  });
  res.json({ success: true, message: 'Sesión cerrada', timestamp: new Date().toISOString() });
}

export function meHandler(req: Request, res: Response): void {
  res.json({ success: true, data: { usuario: req.usuario }, timestamp: new Date().toISOString() });
}
