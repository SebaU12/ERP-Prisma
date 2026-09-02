import apiClient from '@/lib/api/client'

export const descansosMedicosApi = {
  getCargaActual: (mes: number, anio: number) =>
    apiClient.get('/api/seguro-medico/descansos-medicos/actual', { params: { mes, anio } }),

  getHistorialCargas: (mes: number, anio: number) =>
    apiClient.get('/api/seguro-medico/descansos-medicos/historial', { params: { mes, anio } }),

  subirDescansosMedicos: (formData: FormData) =>
    apiClient.post('/api/seguro-medico/descansos-medicos/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  eliminarCarga: (id: number) =>
    apiClient.delete(`/api/seguro-medico/descansos-medicos/${id}`),
}
