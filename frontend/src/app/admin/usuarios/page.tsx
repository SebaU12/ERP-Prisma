'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2, ArrowLeft, Plus, Pencil, Trash2, Loader2,
  Check, X, ShieldCheck, Users,
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/providers/AuthProvider';
import {
  authApi, type UsuarioPublico, type CrearUsuarioInput, type RolNombre,
} from '@/lib/api/auth';

const ROL_BADGE: Record<RolNombre, string> = {
  ADMIN: 'bg-purple-100 text-purple-700',
  RRHH: 'bg-emerald-100 text-emerald-700',
};

const EMPTY_FORM: CrearUsuarioInput = { nombre: '', email: '', password: '', rol: 'RRHH' };

export default function GestionUsuariosPage() {
  const { usuario, loading: cargandoAuth, logout } = useAuth();
  const router = useRouter();

  const [usuarios, setUsuarios] = useState<UsuarioPublico[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [modalCrear, setModalCrear] = useState(false);
  const [modalEditar, setModalEditar] = useState<UsuarioPublico | null>(null);
  const [form, setForm] = useState<CrearUsuarioInput>(EMPTY_FORM);
  const [guardando, setGuardando] = useState(false);
  const [formError, setFormError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setUsuarios(await authApi.listarUsuarios());
    } catch {
      setError('No se pudo cargar la lista de usuarios.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!cargandoAuth) {
      if (usuario?.rol !== 'ADMIN') {
        router.replace('/');
        return;
      }
      cargar();
    }
  }, [cargandoAuth, usuario, router, cargar]);

  const abrirCrear = () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setModalCrear(true);
  };

  const abrirEditar = (u: UsuarioPublico) => {
    setForm({ nombre: u.nombre, email: u.email, password: '', rol: u.rol });
    setFormError('');
    setModalEditar(u);
  };

  const guardarCrear = async () => {
    if (!form.nombre || !form.email || !form.password) {
      setFormError('Todos los campos son requeridos.');
      return;
    }
    setGuardando(true);
    setFormError('');
    try {
      await authApi.crearUsuario(form);
      setModalCrear(false);
      cargar();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al crear usuario';
      setFormError(msg.toLowerCase().includes('email') ? 'Ya existe un usuario con ese email.' : msg);
    } finally {
      setGuardando(false);
    }
  };

  const guardarEditar = async () => {
    if (!modalEditar) return;
    setGuardando(true);
    setFormError('');
    try {
      const payload: Partial<CrearUsuarioInput> = {
        nombre: form.nombre,
        email: form.email,
        rol: form.rol,
      };
      if (form.password) payload.password = form.password;
      await authApi.actualizarUsuario(modalEditar.id, payload);
      setModalEditar(null);
      cargar();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error al actualizar usuario');
    } finally {
      setGuardando(false);
    }
  };

  const toggleActivo = async (u: UsuarioPublico) => {
    if (u.id === usuario?.id) return;
    try {
      await authApi.actualizarUsuario(u.id, { activo: !u.activo });
      cargar();
    } catch { /* silencioso */ }
  };

  const eliminar = async (u: UsuarioPublico) => {
    if (u.id === usuario?.id) return;
    if (!confirm(`¿Eliminar al usuario "${u.nombre}"? Esta acción no se puede deshacer.`)) return;
    try {
      await authApi.eliminarUsuario(u.id);
      cargar();
    } catch { /* silencioso */ }
  };

  if (cargandoAuth) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary flex flex-col">

      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
            <Building2 size={18} className="text-white" />
          </div>
          <div>
            <span className="text-base font-bold text-text-main">ERP Prisma</span>
            <span className="ml-2 text-xs text-text-secondary">Gestión de cuentas</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-primary transition">
            <ArrowLeft size={15} />
            Volver
          </Link>
          <button onClick={logout} className="text-xs text-gray-400 hover:text-red-500 transition px-2 py-1">
            Salir
          </button>
        </div>
      </header>

      <main className="flex-1 px-8 py-8 max-w-4xl mx-auto w-full">

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Users size={20} className="text-primary" />
            <h1 className="text-xl font-bold text-text-main">Usuarios del sistema</h1>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
          >
            <Plus size={15} />
            Nuevo usuario
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">{error}</p>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {cargando ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={24} className="animate-spin text-primary" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wide">Nombre</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wide">Email</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wide">Rol</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wide">Estado</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wide">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {usuarios.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3.5 font-medium text-text-main">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-bold">{u.nombre.charAt(0).toUpperCase()}</span>
                        </div>
                        {u.nombre}
                        {u.id === usuario?.id && <span className="text-xs text-text-secondary">(tú)</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-text-secondary">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${ROL_BADGE[u.rol]}`}>
                        <ShieldCheck size={11} />
                        {u.rol}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => toggleActivo(u)}
                        disabled={u.id === usuario?.id}
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition ${
                          u.activo
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        } disabled:cursor-default disabled:opacity-60`}
                      >
                        {u.activo ? <Check size={11} /> : <X size={11} />}
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => abrirEditar(u)} className="p-1.5 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-lg transition" title="Editar">
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => eliminar(u)}
                          disabled={u.id === usuario?.id}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Eliminar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Modal */}
      {(modalCrear || modalEditar) && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-text-main mb-5">
              {modalCrear ? 'Nuevo usuario' : `Editar: ${modalEditar?.nombre}`}
            </h2>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-text-main mb-1.5">Nombre</label>
                <input type="text" value={form.nombre} onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))} placeholder="Nombre completo" className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-main mb-1.5">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="usuario@prisma.pe" className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-main mb-1.5">
                  {modalEditar ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña'}
                </label>
                <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="••••••••" className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-main mb-1.5">Rol</label>
                <select value={form.rol} onChange={(e) => setForm((f) => ({ ...f, rol: e.target.value as RolNombre }))} className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition">
                  <option value="RRHH">RRHH — Recursos Humanos</option>
                  <option value="ADMIN">ADMIN — Acceso completo</option>
                </select>
              </div>
              {formError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{formError}</p>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setModalCrear(false); setModalEditar(null); }} className="flex-1 border border-gray-300 text-text-main font-semibold rounded-lg py-2.5 text-sm hover:bg-gray-50 transition">
                Cancelar
              </button>
              <button onClick={modalCrear ? guardarCrear : guardarEditar} disabled={guardando} className="flex-1 bg-primary hover:bg-primary-dark text-white font-semibold rounded-lg py-2.5 text-sm transition disabled:opacity-60 flex items-center justify-center gap-2">
                {guardando && <Loader2 size={14} className="animate-spin" />}
                {modalCrear ? 'Crear usuario' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
