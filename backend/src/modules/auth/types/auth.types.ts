export type RolNombre = 'ADMIN' | 'RRHH';

export interface JwtPayload {
  sub: number;
  email: string;
  rol: RolNombre;
  iat?: number;
  exp?: number;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UsuarioPublico {
  id: number;
  nombre: string;
  email: string;
  activo: boolean;
  rol: RolNombre;
}

export interface CrearUsuarioInput {
  nombre: string;
  email: string;
  password: string;
  rol: RolNombre;
}

export interface ActualizarUsuarioInput {
  nombre?: string;
  email?: string;
  password?: string;
  activo?: boolean;
  rol?: RolNombre;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioPublico;
    }
  }
}
