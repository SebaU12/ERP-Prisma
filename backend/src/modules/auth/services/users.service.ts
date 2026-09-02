import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import type { CrearUsuarioInput, ActualizarUsuarioInput, UsuarioPublico } from '../types/auth.types';

function mapUsuario(u: { id: number; nombre: string; email: string; activo: boolean; rol: { nombre: string } }): UsuarioPublico {
  return {
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    activo: u.activo,
    rol: u.rol.nombre as 'ADMIN' | 'RRHH',
  };
}

export async function listarUsuarios(): Promise<UsuarioPublico[]> {
  const usuarios = await prisma.usuario.findMany({
    include: { rol: true },
    orderBy: { nombre: 'asc' },
  });
  return usuarios.map(mapUsuario);
}

export async function obtenerUsuario(id: number): Promise<UsuarioPublico> {
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    include: { rol: true },
  });
  if (!usuario) throw new Error('Usuario no encontrado');
  return mapUsuario(usuario);
}

export async function crearUsuario(input: CrearUsuarioInput): Promise<UsuarioPublico> {
  const existente = await prisma.usuario.findUnique({ where: { email: input.email.toLowerCase().trim() } });
  if (existente) throw new Error('Ya existe un usuario con ese email');

  const rol = await prisma.rol.findUnique({ where: { nombre: input.rol } });
  if (!rol) throw new Error(`Rol ${input.rol} no encontrado`);

  const password_hash = await bcrypt.hash(input.password, 12);

  const usuario = await prisma.usuario.create({
    data: {
      nombre: input.nombre.trim(),
      email: input.email.toLowerCase().trim(),
      password_hash,
      rol_id: rol.id,
    },
    include: { rol: true },
  });

  return mapUsuario(usuario);
}

export async function actualizarUsuario(id: number, input: ActualizarUsuarioInput): Promise<UsuarioPublico> {
  const existe = await prisma.usuario.findUnique({ where: { id } });
  if (!existe) throw new Error('Usuario no encontrado');

  const data: Record<string, unknown> = {};

  if (input.nombre !== undefined) data.nombre = input.nombre.trim();
  if (input.email !== undefined) data.email = input.email.toLowerCase().trim();
  if (input.activo !== undefined) data.activo = input.activo;
  if (input.password !== undefined) data.password_hash = await bcrypt.hash(input.password, 12);
  if (input.rol !== undefined) {
    const rol = await prisma.rol.findUnique({ where: { nombre: input.rol } });
    if (!rol) throw new Error(`Rol ${input.rol} no encontrado`);
    data.rol_id = rol.id;
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data,
    include: { rol: true },
  });

  return mapUsuario(usuario);
}

export async function eliminarUsuario(id: number): Promise<void> {
  const existe = await prisma.usuario.findUnique({ where: { id } });
  if (!existe) throw new Error('Usuario no encontrado');
  await prisma.usuario.delete({ where: { id } });
}
