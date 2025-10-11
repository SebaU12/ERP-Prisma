import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export interface EmpleadoMatriz {
  estado: string
  nacionalidad: string
  sexo: string
  dni: string
  apellido_paterno: string
  apellido_materno: string
  nombres: string
  cargo_ocupacion: string
  fecha_nacimiento: string
  estado_civil: string
  area: string
  ubicacion: string
  turno: string
  fecha_ingreso: string
  fecha_ingreso_planilla: string
  direccion: string
  movil: string
  f_16_ficha_registral: boolean
  decl_jurada_domicilio: boolean
  copia_dni: string | null
  copia_brevete: string | null
  fecha_vencimiento_brevete: string | null
  carnet_sanidad: string | null
  ante_policiales_fecha_emision: string | null
  ante_penales_fecha_emision: string | null
  ante_judiciales_fecha_emision: string | null
  curriculum_vitae: boolean
  alta_sunat: boolean
  dni_hijos: boolean
  certificados: string
  anexo_ii_contrato: boolean
  tipo_contrato: string
  vencimiento_contrato: string
  observacion: string
  '0_3': number
  '3_6': number
  '6_9': number
  '9_12': number
  contrato_1: string
  contrato_2: string
  contrato_3: string
  contrato_4: string
  contrato_5: string
  contrato_6: string
  contrato_7: string
  contrato_8: string
  contrato_9: string
  contrato_10: string
  contrato_11: string
  contrato_12: string
  contrato_13: string
  contrato_14: string
  contrato_15: string
  contrato_16: string
  contrato_17: string
}

export interface MatrizPersonalResponse {
  success: boolean
  message: string
  data: {
    empleados: EmpleadoMatriz[]
    maxContratos: number
    totalEmpleados: number
  }
  timestamp: string
}

export const empleadosApi = {
  getMatrizPersonal: async (): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>('/api/empleados/matriz-personal')
    return response.data
  },

  getEmpleadoById: async (id: number): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>(`/api/empleados/${id}`)
    return response.data
  },

  getEmpleadosActivos: async (): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>('/api/empleados/activos')
    return response.data
  },

  getEmpleadosPorArea: async (area: string): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>(`/api/empleados/por-area?area=${area}`)
    return response.data
  }
}

export default apiClient
