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
  periodo_inicio: string | null
  periodo_fin: string | null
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

export interface CrearEmpleadoRequest {
  // Required
  dni: string
  estado: string
  nacionalidad: string
  apellido_paterno: string
  apellido_materno: string
  nombres: string
  // Personal
  sexo?: string
  fecha_nacimiento?: string
  estado_civil?: string
  // Labor
  cargo_ocupacion?: string
  area?: string
  ubicacion?: string
  turno?: string
  fecha_ingreso?: string
  fecha_ingreso_planilla?: string
  cargo_politica_salarial?: string
  // Salary
  remuneracion_basico?: string
  asignacion_familiar?: string
  // Pension
  afp?: string
  scui_spp?: string
  comision?: string
  fi_spp?: string
  // Banking
  banco_cuenta_haberes?: string
  cuenta_haberes?: string
  cci_cuenta_haberes?: string
  banco_cts?: string
  cuenta_cts?: string
  cci_cts?: string
  // Contact
  direccion?: string
  movil?: string
  [key: string]: string | number | undefined
}

export interface CrearEmpleadoResponse {
  success: boolean
  message: string
  data: {
    success: boolean
    empleado_id?: number
    dni: string
    nombre_completo: string
    mensaje: string
    errores?: string[]
  }
  timestamp: string
}

export interface CesarEmpleadoResponse {
  success: boolean
  message: string
  data: {
    success: boolean
    dni: string
    nombre_completo: string
    fecha_ceses: string
    tipo_anterior: string
    cambios: Array<{
      campo: string
      valorAnterior: unknown
      valorNuevo: unknown
      tabla: string
    }>
    mensaje: string
    errores?: string[]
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
  },

  crearEmpleado: async (datos: CrearEmpleadoRequest): Promise<CrearEmpleadoResponse> => {
    const response = await apiClient.post<CrearEmpleadoResponse>('/api/empleados/empleado', datos)
    return response.data
  },

  cesarEmpleado: async (dni: string, fecha_ceses: string): Promise<CesarEmpleadoResponse> => {
    const response = await apiClient.post<CesarEmpleadoResponse>(
      `/api/empleados/empleado/${dni}/cesar`,
      { fecha_ceses }
    )
    return response.data
  },
}

// ─── Tareo Configuration ────────────────────────────────────────────────────

export interface TareoConfiguracion {
  id: number
  drive_folder_id: string
  patron_archivo: string | null
  activo: boolean
  created_at: string
}

export interface TareoConfiguracionRequest {
  drive_folder_id: string
  patron_archivo?: string
  activo?: boolean
}

export interface TareoConfiguracionUpdate {
  drive_folder_id?: string
  patron_archivo?: string
  activo?: boolean
}

export interface TareoConfiguracionesResponse {
  success: boolean
  message: string
  data: TareoConfiguracion[]
  timestamp: string
}

export interface TareoConfiguracionResponse {
  success: boolean
  message: string
  data: TareoConfiguracion
  timestamp: string
}

export interface DriveConexionResponse {
  success: boolean
  message: string
  data: { conectado: boolean }
  timestamp: string
}

// ─── Tareo Drive Files ──────────────────────────────────────────────────────

export interface ArchivoTareoInfo {
  nombre: string
  ubicacion: string
  turno: string | null
  mes_anio: string
  drive_id: string
  drive_url: string
}

export interface DetectarArchivosResponse {
  success: boolean
  message: string
  data: {
    archivos: ArchivoTareoInfo[]
    total: number
    mes_anio: string
  }
  timestamp: string
}

export interface ArchivosPendientesResponse {
  success: boolean
  message: string
  data: {
    archivos: ArchivoTareoInfo[]
    total: number
    mes_anio: string
  }
  timestamp: string
}

export interface ProcesamientoArchivoResult {
  success: boolean
  tareo_id?: number
  mensaje: string
  detalles?: Record<string, unknown>
  errores?: string[]
  advertencias?: string[]
}

export interface ProcesarArchivoResponse {
  success: boolean
  message: string
  data: ProcesamientoArchivoResult
  timestamp: string
}

export const tareoApi = {
  obtenerConfiguraciones: async (): Promise<TareoConfiguracionesResponse> => {
    const response = await apiClient.get<TareoConfiguracionesResponse>('/api/tareos/configuracion')
    return response.data
  },

  obtenerConfiguracionActiva: async (): Promise<TareoConfiguracionResponse> => {
    const response = await apiClient.get<TareoConfiguracionResponse>('/api/tareos/configuracion/activa')
    return response.data
  },

  crearConfiguracion: async (data: TareoConfiguracionRequest): Promise<TareoConfiguracionResponse> => {
    const response = await apiClient.post<TareoConfiguracionResponse>('/api/tareos/configuracion', data)
    return response.data
  },

  actualizarConfiguracion: async (id: number, data: TareoConfiguracionUpdate): Promise<TareoConfiguracionResponse> => {
    const response = await apiClient.put<TareoConfiguracionResponse>(`/api/tareos/configuracion/${id}`, data)
    return response.data
  },

  eliminarConfiguracion: async (id: number): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete<{ success: boolean; message: string }>(`/api/tareos/configuracion/${id}`)
    return response.data
  },

  verificarConexionDrive: async (): Promise<DriveConexionResponse> => {
    const response = await apiClient.get<DriveConexionResponse>('/api/tareos/drive/verificar-conexion')
    return response.data
  },

  detectarArchivos: async (mes?: number, anio?: number): Promise<DetectarArchivosResponse> => {
    const params = new URLSearchParams()
    if (mes !== undefined) params.set('mes', String(mes))
    if (anio !== undefined) params.set('anio', String(anio))
    const query = params.toString()
    const response = await apiClient.get<DetectarArchivosResponse>(
      `/api/tareos/drive/detectar-archivos${query ? `?${query}` : ''}`
    )
    return response.data
  },

  obtenerArchivosPendientes: async (mes?: number, anio?: number): Promise<ArchivosPendientesResponse> => {
    const params = new URLSearchParams()
    if (mes !== undefined) params.set('mes', String(mes))
    if (anio !== undefined) params.set('anio', String(anio))
    const query = params.toString()
    const response = await apiClient.get<ArchivosPendientesResponse>(
      `/api/tareos/drive/archivos-pendientes${query ? `?${query}` : ''}`
    )
    return response.data
  },

  procesarArchivo: async (driveId: string, forzar?: boolean): Promise<ProcesarArchivoResponse> => {
    const response = await apiClient.post<ProcesarArchivoResponse>(
      `/api/tareos/procesar-archivo/${driveId}`,
      { forzar_reproceso: forzar ?? false }
    )
    return response.data
  },
}

// ─── Pagos / Planilla ────────────────────────────────────────────────────────

export interface PagosGenerarParams {
  mes: number
  anio: number
  empleado_id?: number
}

export interface PagosIncidencia {
  empleado_id?: number
  dni?: string
  mensaje: string
}

export interface PagosGenerarResultado {
  mes: number
  anio: number
  modo: 'CREACION' | 'ACTUALIZACION'
  empleados_incluidos: number
  registros_creados: number
  registros_actualizados: number
  registros_omitidos: number
  total_dias_actualizados: number
  incidencias: PagosIncidencia[]
  mensaje: string
}

export interface PagosGenerarResponse {
  success: boolean
  message: string
  data: PagosGenerarResultado
  timestamp: string
}

export interface ResultadoActualizacionPlanilla {
  success: boolean
  mes: number
  anio: number
  total_filas: number
  actualizados: number
  errores: string[]
  advertencias: string[]
}

export interface PagosActualizarResponse {
  success: boolean
  message: string
  data: ResultadoActualizacionPlanilla
  timestamp: string
}

export const bancosApi = {
  descargarFormatos: async (mes: number, anio: number): Promise<Blob> => {
    const response = await apiClient.get(
      `/api/pagos/formatos-bancos?mes=${mes}&anio=${anio}`,
      { responseType: 'blob' }
    )
    return response.data
  },
}

export const pagosApi = {
  generarPlanilla: async (params: PagosGenerarParams): Promise<PagosGenerarResponse> => {
    const response = await apiClient.post<PagosGenerarResponse>(
      '/api/pagos/remuneracion-mensual/generar',
      params
    )
    return response.data
  },

  descargarExcel: async (mes: number, anio: number): Promise<Blob> => {
    const response = await apiClient.get(
      `/api/pagos/remuneracion-mensual/excel?mes=${mes}&anio=${anio}`,
      { responseType: 'blob' }
    )
    return response.data as Blob
  },

  actualizarDesdeExcel: async (
    mes: number,
    anio: number,
    file: File
  ): Promise<PagosActualizarResponse> => {
    const formData = new FormData()
    formData.append('mes', String(mes))
    formData.append('anio', String(anio))
    formData.append('file', file)
    const response = await apiClient.put<PagosActualizarResponse>(
      '/api/pagos/remuneracion-mensual/actualizar',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return response.data
  },
}

// ─── Boletas de Pago ─────────────────────────────────────────────────────────

export interface DatosEmpleador {
  razon_social: string
  ruc: string
  direccion: string
  telefono: string
  area: string
}

export interface DatosTrabajador {
  apellidos_y_nombres: string
  dni: string
  ocupacion: string
  afp_snp: string
  sctr_spp?: string
  fecha_ingreso: string
  fecha_cese?: string
  dias_trabajados: number
  total_horas_trabajadas?: number
}

export interface DetalleSueldo {
  haber_basico: number
  asig_familiar: number
  gratificacion: number
  gratif_trunca: number
  vacaciones: number
  vac_truncas: number
  bonif_extraord: number
  bonif_extraord_trunca: number
  feriado: number
  horas_extras: number
  total_bruto: number
}

export interface DetalleAportesDescuentos {
  essalud: number
  onp_snp: number
  quinta_categoria: number
  afp_spp: number
  dscto_judicial: number
  inasistencias: number
  prestamos: number
  tardanzas: number
}

export interface TotalesBoleta {
  total_aportes: number
  total_descuentos: number
  neto_a_recibir: number
}

export interface FechaLugar {
  lugar: string
  dia: number
  mes: string
  anio: number
}

export interface BoletaPago {
  datos_empleador: DatosEmpleador
  datos_trabajador: DatosTrabajador
  detalle_sueldo: DetalleSueldo
  detalle_aportes_descuentos: DetalleAportesDescuentos
  totales: TotalesBoleta
  fecha_lugar: FechaLugar
}

export interface BoletasMasivasResponse {
  success: boolean
  boletas?: BoletaPago[]
  total?: number
  errores?: string[]
  message?: string
}

// ─── AFP Tasas ────────────────────────────────────────────────────────────────

export type AfpNombre = 'HABITAT' | 'INTEGRA' | 'PROFUTURO' | 'PRIMA'

export interface AfpTasa {
  id: number
  afp_nombre: AfpNombre
  fp: number
  seguro: number
  comision_ra: number
  comision_mixta: number
  vigencia_desde: string
  vigencia_hasta: string | null
}

export interface AfpTasasResponse {
  success: boolean
  message: string
  data: AfpTasa[]
  timestamp: string
}

export interface AfpTasaInput {
  afp_nombre: string
  fp: number
  seguro: number
  comision_ra: number
  comision_mixta: number
}

export interface AfpTasasUpdateParams {
  mes: number
  anio: number
  tasas: AfpTasaInput[]
}

export interface AfpTasasUpdateResponse {
  success: boolean
  message: string
  data: {
    mes: number
    anio: number
    actualizados: string[]
    creados: string[]
  }
  timestamp: string
}

export const afpTasasApi = {
  getTasas: async (mes: number, anio: number): Promise<AfpTasasResponse> => {
    const response = await apiClient.get<AfpTasasResponse>(
      `/api/pagos/afp-tasas?mes=${mes}&anio=${anio}`
    )
    return response.data
  },

  updateTasas: async (params: AfpTasasUpdateParams): Promise<AfpTasasUpdateResponse> => {
    const response = await apiClient.put<AfpTasasUpdateResponse>(
      '/api/pagos/afp-tasas',
      params
    )
    return response.data
  },
}

// ─── Tasas Legales (SNP/ESSALUD) ─────────────────────────────────────────────

export interface TasasLegales {
  snp_onp: number
  essalud: number
  bonificacion_gratificacion: number
}

export interface TasasLegalesResponse {
  success: boolean
  message: string
  data: TasasLegales
  timestamp: string
}

export interface TasasLegalesUpdateParams {
  mes: number
  anio: number
  snp_onp?: number
  essalud?: number
  bonificacion_gratificacion?: number
}

export interface TasasLegalesUpdateResponse {
  success: boolean
  message: string
  data: { mensaje: string }
  timestamp: string
}

export const payrollConfigApi = {
  getTasas: async (mes: number, anio: number): Promise<TasasLegalesResponse> => {
    const response = await apiClient.get<TasasLegalesResponse>(
      `/api/pagos/payroll-config?mes=${mes}&anio=${anio}`
    )
    return response.data
  },

  updateTasas: async (params: TasasLegalesUpdateParams): Promise<TasasLegalesUpdateResponse> => {
    const response = await apiClient.put<TasasLegalesUpdateResponse>(
      '/api/pagos/payroll-config',
      params
    )
    return response.data
  },
}

// ─── Boletas de Pago ─────────────────────────────────────────────────────────

export const boletasApi = {
  obtenerBoletasMasivas: async (mes: number, anio: number): Promise<BoletasMasivasResponse> => {
    const response = await apiClient.get<BoletasMasivasResponse>(
      `/api/boletas-pago/masivo/${mes}/${anio}`
    )
    return response.data
  },
}

export default apiClient
