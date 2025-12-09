import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export type TipoEmpleado = 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'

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
  f_16_ficha_registral: string
  decl_jurada_domicilio: string
  copia_dni: string | null
  copia_brevete: string | null
  fecha_vencimiento_brevete: string | null
  carnet_sanidad: string | null
  ante_policiales_fecha_emision: string | null
  ante_penales_fecha_emision: string | null
  ante_judiciales_fecha_emision: string | null
  curriculum_vitae: string
  alta_sunat: string
  dni_hijos: string | null
  certificados: string
  anexo_ii_contrato: string
  cargo_politica_salarial: string | null
  tipo_contrato: string
  vencimiento_contrato: string
  observacion: string
  fecha_ceses: string | null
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
  remuneracion_basico: string | null
  asignacion_familiar: string | null
  afp: string | null
  scui_spp: string | null
  comision: string | null
  fi_spp: string | null
  banco_cuenta_haberes: string | null
  cuenta_haberes: string | null
  cci_cuenta_haberes: string | null
  banco_cts: string | null
  cuenta_cts: string | null
  cci_cts: string | null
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

export interface ActualizacionMasivaResponse {
  success: boolean
  message: string
  data: {
    registros_procesados: number
    registros_actualizados: number
    registros_creados: number
    registros_con_errores: number
    errores?: Array<{
      fila: number
      dni: string
      error: string
    }>
  }
  timestamp: string
}

export const empleadosApi = {
  getMatrizPersonal: async (tipo?: TipoEmpleado): Promise<MatrizPersonalResponse> => {
    const url = tipo 
      ? `/api/empleados/matriz-personal?tipo=${tipo}`
      : '/api/empleados/matriz-personal'
    const response = await apiClient.get<MatrizPersonalResponse>(url)
    return response.data
  },

  getMatrizPorTipo: async (tipo: TipoEmpleado): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>(
      `/api/empleados/matriz-personal?tipo=${tipo}`
    )
    return response.data
  },

  descargarExcelPorTipo: async (tipo: TipoEmpleado): Promise<Blob> => {
    const tipoLower = tipo.toLowerCase() + 's'
    const response = await apiClient.get(
      `/api/empleados/matriz-personal/${tipoLower}/excel`,
      {
        responseType: 'blob',
      }
    )
    return response.data
  },

  actualizacionMasiva: async (
    tipo: TipoEmpleado,
    archivo: File
  ): Promise<ActualizacionMasivaResponse> => {
    const formData = new FormData()
    formData.append('archivo', archivo)

    const response = await apiClient.put<ActualizacionMasivaResponse>(
      `/api/empleados/matriz-personal/actualizar?tipo=${tipo}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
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
    const response = await apiClient.get<MatrizPersonalResponse>(
      `/api/empleados/por-area?area=${area}`
    )
    return response.data
  }
}

export default apiClient
