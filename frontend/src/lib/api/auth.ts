import axios from 'axios'

// Usa paths relativos para que Next.js rewrite proxíe al backend.
// Así el cookie auth_token se setea en localhost:3000 y el middleware lo puede leer.
const authClient = axios.create({
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export type RolNombre = 'ADMIN' | 'RRHH'

export interface UsuarioPublico {
  id: number
  nombre: string
  email: string
  activo: boolean
  rol: RolNombre
}

export interface CrearUsuarioInput {
  nombre: string
  email: string
  password: string
  rol: RolNombre
}

export interface ActualizarUsuarioInput {
  nombre?: string
  email?: string
  password?: string
  activo?: boolean
  rol?: RolNombre
}

export const authApi = {
  login: async (email: string, password: string): Promise<UsuarioPublico> => {
    const { data } = await authClient.post('/api/auth/login', { email, password })
    return data.data.usuario
  },

  logout: async (): Promise<void> => {
    await authClient.post('/api/auth/logout')
  },

  me: async (): Promise<UsuarioPublico | null> => {
    try {
      const { data } = await authClient.get('/api/auth/me')
      return data.data.usuario
    } catch {
      return null
    }
  },

  listarUsuarios: async (): Promise<UsuarioPublico[]> => {
    const { data } = await authClient.get('/api/auth/usuarios')
    return data.data
  },

  crearUsuario: async (input: CrearUsuarioInput): Promise<UsuarioPublico> => {
    const { data } = await authClient.post('/api/auth/usuarios', input)
    return data.data
  },

  actualizarUsuario: async (id: number, input: ActualizarUsuarioInput): Promise<UsuarioPublico> => {
    const { data } = await authClient.put(`/api/auth/usuarios/${id}`, input)
    return data.data
  },

  eliminarUsuario: async (id: number): Promise<void> => {
    await authClient.delete(`/api/auth/usuarios/${id}`)
  },
}
