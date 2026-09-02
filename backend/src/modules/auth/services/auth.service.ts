import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../../../config/config';
import { prisma } from './prisma';
import type { JwtPayload, LoginInput, UsuarioPublico } from '../types/auth.types';

export async function login(input: LoginInput): Promise<{ token: string; usuario: UsuarioPublico }> {
  const usuario = await prisma.usuario.findUnique({
    where: { email: input.email.toLowerCase().trim() },
    include: { rol: true },
  });

  if (!usuario || !usuario.activo) {
    throw new Error('Credenciales inválidas');
  }

  const passwordValida = await bcrypt.compare(input.password, usuario.password_hash);
  if (!passwordValida) {
    throw new Error('Credenciales inválidas');
  }

  const payload: JwtPayload = {
    sub: usuario.id,
    email: usuario.email,
    rol: usuario.rol.nombre as 'ADMIN' | 'RRHH',
  };

  const token = jwt.sign(payload, config.jwt.secret, { expiresIn: '24h' });

  return {
    token,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      activo: usuario.activo,
      rol: usuario.rol.nombre as 'ADMIN' | 'RRHH',
    },
  };
}

export function verificarToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwt.secret) as unknown as JwtPayload;
}
