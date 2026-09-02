import { Request, Response } from 'express';
import * as usersService from '../services/users.service';
import type { CrearUsuarioInput, ActualizarUsuarioInput } from '../types/auth.types';

export async function listar(req: Request, res: Response): Promise<void> {
  try {
    const usuarios = await usersService.listarUsuarios();
    res.json({ success: true, data: usuarios, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al obtener usuarios' });
  }
}

export async function obtener(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id as string);
    const usuario = await usersService.obtenerUsuario(id);
    res.json({ success: true, data: usuario, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(404).json({ success: false, message: error instanceof Error ? error.message : 'No encontrado' });
  }
}

export async function crear(req: Request, res: Response): Promise<void> {
  try {
    const input = req.body as CrearUsuarioInput;
    if (!input.nombre || !input.email || !input.password || !input.rol) {
      res.status(400).json({ success: false, message: 'nombre, email, password y rol son requeridos' });
      return;
    }
    const usuario = await usersService.crearUsuario(input);
    res.status(201).json({ success: true, data: usuario, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(400).json({ success: false, message: error instanceof Error ? error.message : 'Error al crear usuario' });
  }
}

export async function actualizar(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id as string);
    const input = req.body as ActualizarUsuarioInput;
    const usuario = await usersService.actualizarUsuario(id, input);
    res.json({ success: true, data: usuario, timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(400).json({ success: false, message: error instanceof Error ? error.message : 'Error al actualizar usuario' });
  }
}

export async function eliminar(req: Request, res: Response): Promise<void> {
  try {
    const id = parseInt(req.params.id as string);
    if (req.usuario?.id === id) {
      res.status(400).json({ success: false, message: 'No puedes eliminar tu propia cuenta' });
      return;
    }
    await usersService.eliminarUsuario(id);
    res.json({ success: true, message: 'Usuario eliminado', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(400).json({ success: false, message: error instanceof Error ? error.message : 'Error al eliminar usuario' });
  }
}
