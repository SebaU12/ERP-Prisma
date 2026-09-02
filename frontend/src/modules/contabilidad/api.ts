import apiClient from '@/lib/api/client'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TramoImpuesto {
  desde_uit: number
  hasta_uit: number | null
  tasa: number
}

export interface QuintaCategoriaConfig {
  valor_uit: number
  tramos_quinta: TramoImpuesto[]
}

export interface QuintaCategoriaSimulatorRequest {
  anio: number
  sueldo_basico: number
  asignacion_familiar: number
  fecha_inicio_laboral: string
  aplica_bono_hr: boolean
  monto_bono_hr: number
  monto_utilidades: number
  fecha_pago_utilidades?: string
}

export interface QuintaCategoriaSimulatorMonth {
  mes: number
  nombre_mes: string
  sueldo_base_mensual: number
  bono_mes_actual: number
  utilidades_aplicadas: number
  remuneraciones_previas: number
  proyeccion_resto_anio: number
  gratificaciones_proyectadas: number
  ingreso_anual_proyectado: number
  renta_neta_imponible: number
  impuesto_anual_proyectado: number
  retenciones_previas: number
  retencion_mes_actual: number
}

export interface QuintaCategoriaSimulatorResponse {
  anio: number
  uit_utilizada: number
  total_retencion_anual_proyectada: number
  meses: QuintaCategoriaSimulatorMonth[]
}

export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data?: T
  timestamp: string
}

// ─── API calls ────────────────────────────────────────────────────────────────

export const quintaCategoriaApi = {
  getConfig: async (anio: number): Promise<ApiResponse<QuintaCategoriaConfig>> => {
    const { data } = await apiClient.get('/api/contabilidad/quinta-categoria/config', {
      params: { anio },
    })
    return data
  },

  updateConfig: async (params: {
    anio: number
    valor_uit: number
    tramos_quinta: TramoImpuesto[]
  }): Promise<ApiResponse<{ mensaje: string }>> => {
    const { data } = await apiClient.put('/api/contabilidad/quinta-categoria/config', params)
    return data
  },

  simular: async (params: QuintaCategoriaSimulatorRequest): Promise<ApiResponse<QuintaCategoriaSimulatorResponse>> => {
    const { data } = await apiClient.post('/api/contabilidad/quinta-categoria/simular', params)
    return data
  },
}
