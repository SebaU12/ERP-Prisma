import apiClient from './client'
import type { CTSPeriodo, CTSEmpleado, CTSCalcularRequest } from '@/modules/rrhh/types/cts.types'

// ─── Empleados ────────────────────────────────────────────────────────────────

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
    total_procesados: number
    exitosos: number
    con_errores: number
    sin_cambios: number
    detalles: Array<{
      dni: string
      nombre_completo: string
      fila_excel: number
      actualizado: boolean
      cambios: Array<{
        campo: string
        valorAnterior: unknown
        valorNuevo: unknown
        tabla: string
      }>
      errores: string[]
    }>
    errores_generales: string[]
    tiempo_procesamiento_ms: number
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

export interface CrearMasivaResponse {
  success: boolean
  message: string
  data: {
    total_procesados: number
    exitosos: number
    con_errores: number
    dni_duplicados_en_bd: number
    dni_duplicados_en_archivo: number
    detalle_dni_duplicados_en_archivo: string[]
    detalles: Array<{
      dni: string
      nombre_completo: string
      fila_excel: number
      creado: boolean
      empleado_id?: number
      errores: string[]
    }>
    errores_generales: string[]
    tiempo_procesamiento_ms: number
  }
  timestamp: string
}

export const empleadosApi = {
  getMatrizPersonal: async (tipo?: TipoEmpleado): Promise<MatrizPersonalResponse> => {
    const url = tipo
      ? `/api/rrhh/empleados/matriz-personal?tipo=${tipo}`
      : '/api/rrhh/empleados/matriz-personal'
    const response = await apiClient.get<MatrizPersonalResponse>(url)
    return response.data
  },

  getMatrizPorTipo: async (tipo: TipoEmpleado): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>(
      `/api/rrhh/empleados/matriz-personal?tipo=${tipo}`
    )
    return response.data
  },

  descargarExcelPorTipo: async (tipo: TipoEmpleado): Promise<Blob> => {
    const tipoLower = tipo.toLowerCase() + 's'
    const response = await apiClient.get(
      `/api/rrhh/empleados/matriz-personal/${tipoLower}/excel`,
      { responseType: 'blob' }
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
      `/api/rrhh/empleados/matriz-personal/actualizar?tipo=${tipo}`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      }
    )
    return response.data
  },

  getEmpleadoById: async (id: number): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>(`/api/rrhh/empleados/${id}`)
    return response.data
  },

  getEmpleadosActivos: async (): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>('/api/rrhh/empleados/activos')
    return response.data
  },

  getEmpleadosPorArea: async (area: string): Promise<MatrizPersonalResponse> => {
    const response = await apiClient.get<MatrizPersonalResponse>(
      `/api/rrhh/empleados/por-area?area=${area}`
    )
    return response.data
  },

  crearEmpleado: async (datos: CrearEmpleadoRequest): Promise<CrearEmpleadoResponse> => {
    const response = await apiClient.post<CrearEmpleadoResponse>('/api/rrhh/empleados/empleado', datos)
    return response.data
  },

  cesarEmpleado: async (dni: string, fecha_ceses: string): Promise<CesarEmpleadoResponse> => {
    const response = await apiClient.post<CesarEmpleadoResponse>(
      `/api/rrhh/empleados/empleado/${dni}/cesar`,
      { fecha_ceses }
    )
    return response.data
  },

  crearEmpleadosMasivamente: async (
    archivo: File,
    tipo: TipoEmpleado
  ): Promise<CrearMasivaResponse> => {
    const formData = new FormData()
    formData.append('archivo', archivo)
    formData.append('tipo', tipo)
    const response = await apiClient.post<CrearMasivaResponse>(
      '/api/rrhh/empleados/matriz-personal/crear',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 300000 }
    )
    return response.data
  },
}

// ─── Préstamos / Control de Descuentos ───────────────────────────────────────

export const CONCEPTOS_DESCUENTO = [
  'DAÑO MATERIAL',
  'DAÑO MATERIAL/DAÑO MATERIAL',
  'PAPELETA',
  'PENALIDAD',
  'PERDIDA DE MATERIAL',
  'ROBO',
  'SINIESTRO',
  'SINIESTRO/DAÑOS MATERIALES',
] as const;

export const SUB_CONCEPTOS_DESCUENTO = [
  'ATENCION MEDICA',
  'ATENTASR CONTRA LA OPERATIVIDAD DE COMPACTA',
  'CHOQUE',
  'CHOQUE /BATERIAS Y CABLES',
  'CHOQUE CON DAÑO MATERIAL(BTO-858)',
  'CHOQUE CON DAÑOS MATERIALES',
  'CHOQUE CON UNA REJA/ BRICEL ROTO',
  'CHOQUE DE OBJETO/REPARACION MOTO',
  'CHOQUE DE PLACA CTU-939',
  'CHOQUE DE REJA',
  'CHOQUE DE VEREDA',
  'CHOQUE VEHICULAR',
  'CHOQUE Y DAÑOS MATERIALES/DAÑOS Y PERJUICIOS',
  'CHOQUE/ CARGA DESMONTE',
  'CHOQUE/ PARACHOQUE Y PISO DE ESTRIBO',
  'CHOQUE/CHOQUE/CHOQUE/DAÑO SISTEMA DE ISAGE',
  'CHOQUE/LLANTAS MALOGRADAS',
  'DAÑO A UN ARO',
  'DAÑO A UNIDAD',
  'DAÑO A UNIDAD/ DAÑO A ESTRIBO',
  'DAÑO DE PARACHOQUE',
  'DAÑO DEL SISTEMA DE ISAGE',
  'DAÑO MATERIAL',
  'DESMONTE',
  'DESMONTE/CHOQUE',
  'FOTOPAPELETA',
  'INCIDENTE',
  'INFRACCION DE TRANSITO/ESTRIBO',
  'JALO CABLE CON GRUA',
  'LLANTA',
  'LLANTA REVENTADA',
  'LLANTAS',
  'LLAVE DE UNIDAD BX-031',
  'MASCARILLA',
  'NEGAFONO APAGADO',
  'PAPELETA SAT',
  'PARACHOQUE CHOCADO',
  'PENALIDAD POR DESTROZO DE BIEN PUBLICO/LLANTA',
  'PENALIDAD POR TARDANZA/REPARACION PARACHOQUE',
  'PENALIDAD/CHOQUE',
  'PERDIDA DE CARRIL DE FIERRO',
  'PERDIDA DE MALETA DE HERRAMIENTAS',
  'PERDIDA DE MATERIAL',
  'PRESTAMO',
  'PRESTAMO SINIESTRO',
  'PRESTAMO SINIESTRO/CHOQUE',
  'PRESUNTO ROBO DE COMBUSTIBLE',
  'REPARACION CHOQUE',
  'REPARACION DE 1 ESTRIBO',
  'REPARACION DE 2 TANQUE DE AIRE',
  'REPARACION DE BATERIA',
  'REPARACION DE BERMA',
  'REPARACION DE CRUCETA',
  'REPARACION DE ESPEJO',
  'REPARACION DE ESTRIBO CABINA/REPARACION PARACHOQUE',
  'REPARACION DE LLANTA',
  'REPARACION DE LLANTA/PARACHOQUE',
  'REPARACION DE MURO',
  'REPARACION DE PUERTA',
  'REPARACION DE TANQUE DE COMBUSTIBLE',
  'REPARACION DE ZAPATAS/REPARACION DE LLANTA',
  'REPARACION ESPEJO PANORAMICO',
  'REPARACION ESTRIBO/ REPARACION DE LLANTA',
  'REPARACION PARACHOQUE',
  'REPARACION PARACHOQUE/TARDANZA',
  'ROBO DE CABLES PLANTA',
  'ROBO DE COMBUSTIBLE DESAPARECIDO',
  'ROTURA DE HERRAMIENTA(TALADRO)',
  'SINIESTRO',
  'SINIESTRO/CHOQUE/CHOQUE LEVE',
  'SINIESTRO/SINIESTRO',
  'TANQUE Y DESMONTE',
] as const;

export interface EmpleadoInfoParaPrestamo {
  empleado_id: number | null
  apellidos_nombres: string
  centro_costos: string
  estado_empleado: string
}

export interface EmpleadoInfoPrestamoResponse {
  success: boolean
  message: string
  data: EmpleadoInfoParaPrestamo
  timestamp: string
}

export interface ColumnasMes {
  key: string
  label: string
  mes: number
  anio: number
}

export type TipoPrestamo = 'FORMAL' | 'POR_FALTA'

export interface PrestamoRow {
  id: number
  dni: string
  tipo_prestamo: TipoPrestamo
  apellidos_nombres: string
  concepto_descuento: string
  sub_concepto_descuento: string
  centro_costos: string
  estado_empleado: string
  deuda_total: number
  saldo_restante: number
  numero_cuotas: number
  cuota_mensual: number
  fecha_inicio: string
  estado: string
  tiene_deuda_siguiente_anio: boolean
  cuotas_origen?: Record<string, 'AUTO' | 'MANUAL'>
  [key: string]: unknown
}

export interface ListarPrestamosData {
  prestamos: PrestamoRow[]
  anio_actual: number
  mes_actual: number
  columnas_meses: ColumnasMes[]
}

export interface ListarPrestamosResponse {
  success: boolean
  message: string
  data: ListarPrestamosData
  timestamp: string
}

export interface CrearPrestamoInput {
  dni: string
  tipo_prestamo?: TipoPrestamo
  concepto_descuento: string
  sub_concepto_descuento: string
  deuda_total: number
  numero_cuotas: number
  fecha_inicio: string // YYYY-MM-DD
  observaciones?: string
}

export interface CrearPrestamoResponse {
  success: boolean
  message: string
  data: { id: number }
  timestamp: string
}

export interface ImportarPrestamosResponse {
  success: boolean
  message: string
  data: {
    creados: number
    actualizados: number
    total_procesados: number
  }
  timestamp: string
}

export const prestamosApi = {
  listar: async (tipoPrestamo?: TipoPrestamo): Promise<ListarPrestamosResponse> => {
    const params = tipoPrestamo ? { tipo_prestamo: tipoPrestamo } : {}
    const response = await apiClient.get<ListarPrestamosResponse>('/api/rrhh/prestamos', { params })
    return response.data
  },

  buscarEmpleadoPorDni: async (dni: string): Promise<EmpleadoInfoPrestamoResponse> => {
    const response = await apiClient.get<EmpleadoInfoPrestamoResponse>(
      `/api/rrhh/prestamos/empleado/${dni}`
    )
    return response.data
  },

  crear: async (input: CrearPrestamoInput): Promise<CrearPrestamoResponse> => {
    const response = await apiClient.post<CrearPrestamoResponse>('/api/rrhh/prestamos', input)
    return response.data
  },

  actualizar: async (
    id: number,
    input: Partial<Omit<CrearPrestamoInput, 'dni'>>
  ): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.patch<{ success: boolean; message: string }>(
      `/api/rrhh/prestamos/${id}`,
      input
    )
    return response.data
  },

  eliminar: async (id: number): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete<{ success: boolean; message: string }>(
      `/api/rrhh/prestamos/${id}`
    )
    return response.data
  },

  descargarExcel: async (): Promise<Blob> => {
    const response = await apiClient.get('/api/rrhh/prestamos/excel', { responseType: 'blob' })
    return response.data
  },

  descargarPlantillaExcel: async (): Promise<Blob> => {
    const response = await apiClient.get('/api/rrhh/prestamos/excel/plantilla', { responseType: 'blob' })
    return response.data
  },

  importarExcel: async (file: File): Promise<ImportarPrestamosResponse> => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await apiClient.post<ImportarPrestamosResponse>(
      '/api/rrhh/prestamos/excel/import',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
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
    const response = await apiClient.get<TareoConfiguracionesResponse>('/api/rrhh/tareos/configuracion')
    return response.data
  },

  obtenerConfiguracionActiva: async (): Promise<TareoConfiguracionResponse> => {
    const response = await apiClient.get<TareoConfiguracionResponse>('/api/rrhh/tareos/configuracion/activa')
    return response.data
  },

  crearConfiguracion: async (data: TareoConfiguracionRequest): Promise<TareoConfiguracionResponse> => {
    const response = await apiClient.post<TareoConfiguracionResponse>('/api/rrhh/tareos/configuracion', data)
    return response.data
  },

  actualizarConfiguracion: async (id: number, data: TareoConfiguracionUpdate): Promise<TareoConfiguracionResponse> => {
    const response = await apiClient.put<TareoConfiguracionResponse>(`/api/rrhh/tareos/configuracion/${id}`, data)
    return response.data
  },

  eliminarConfiguracion: async (id: number): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete<{ success: boolean; message: string }>(`/api/rrhh/tareos/configuracion/${id}`)
    return response.data
  },

  verificarConexionDrive: async (): Promise<DriveConexionResponse> => {
    const response = await apiClient.get<DriveConexionResponse>('/api/rrhh/tareos/drive/verificar-conexion')
    return response.data
  },

  detectarArchivos: async (mes?: number, anio?: number): Promise<DetectarArchivosResponse> => {
    const params = new URLSearchParams()
    if (mes !== undefined) params.set('mes', String(mes))
    if (anio !== undefined) params.set('anio', String(anio))
    const query = params.toString()
    const response = await apiClient.get<DetectarArchivosResponse>(
      `/api/rrhh/tareos/drive/detectar-archivos${query ? `?${query}` : ''}`
    )
    return response.data
  },

  obtenerArchivosPendientes: async (mes?: number, anio?: number): Promise<ArchivosPendientesResponse> => {
    const params = new URLSearchParams()
    if (mes !== undefined) params.set('mes', String(mes))
    if (anio !== undefined) params.set('anio', String(anio))
    const query = params.toString()
    const response = await apiClient.get<ArchivosPendientesResponse>(
      `/api/rrhh/tareos/drive/archivos-pendientes${query ? `?${query}` : ''}`
    )
    return response.data
  },

  procesarArchivo: async (driveId: string, forzar?: boolean): Promise<ProcesarArchivoResponse> => {
    const response = await apiClient.post<ProcesarArchivoResponse>(
      `/api/rrhh/tareos/procesar-archivo/${driveId}`,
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

export interface PagosResumenIncidencia {
  tipo: string
  total: number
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
  resumen_incidencias?: PagosResumenIncidencia[]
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
      `/api/rrhh/pagos/formatos-bancos?mes=${mes}&anio=${anio}`,
      { responseType: 'blob' }
    )
    return response.data
  },
}

export const pagosApi = {
  generarPlanilla: async (params: PagosGenerarParams): Promise<PagosGenerarResponse> => {
    const response = await apiClient.post<PagosGenerarResponse>(
      '/api/rrhh/pagos/remuneracion-mensual/generar',
      params
    )
    return response.data
  },

  descargarExcel: async (mes: number, anio: number): Promise<Blob> => {
    const response = await apiClient.get(
      `/api/rrhh/pagos/remuneracion-mensual/excel?mes=${mes}&anio=${anio}`,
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
      '/api/rrhh/pagos/remuneracion-mensual/actualizar',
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
  reintegros: number
  reintegros_bonificacion: number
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

export const boletasApi = {
  obtenerBoletasMasivas: async (mes: number, anio: number): Promise<BoletasMasivasResponse> => {
    const response = await apiClient.get<BoletasMasivasResponse>(
      `/api/rrhh/boletas-pago/masivo/${mes}/${anio}`
    )
    return response.data
  },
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
      `/api/rrhh/pagos/afp-tasas?mes=${mes}&anio=${anio}`
    )
    return response.data
  },

  updateTasas: async (params: AfpTasasUpdateParams): Promise<AfpTasasUpdateResponse> => {
    const response = await apiClient.put<AfpTasasUpdateResponse>(
      '/api/rrhh/pagos/afp-tasas',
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
      `/api/rrhh/pagos/payroll-config?mes=${mes}&anio=${anio}`
    )
    return response.data
  },

  updateTasas: async (params: TasasLegalesUpdateParams): Promise<TasasLegalesUpdateResponse> => {
    const response = await apiClient.put<TasasLegalesUpdateResponse>(
      '/api/rrhh/pagos/payroll-config',
      params
    )
    return response.data
  },
}

// ─── Utilidades ───────────────────────────────────────────────────────────────

export interface UtilidadesEmpleadoRow {
  dni: string
  nombres: string
  monto: number
  estado_empleado: string | null
  area: string | null
  fecha_ingreso: string | null
  cargo: string | null
  banco: string | null
  cuenta: string | null
  cci: string | null
}

export interface UtilidadesPeriodo {
  id: number
  anio_utilidades: number
  mes_pago: number
  anio_pago: number
  fecha_pago: string | null
  estado: 'PENDIENTE' | 'PAGADO'
  observaciones: string | null
  created_at: string
  total_empleados: number
  total_monto: number
  detalle: UtilidadesEmpleadoRow[]
}

interface ApiWrap<T> {
  success: boolean
  data: T
  message: string
  timestamp: string
}

export interface ReintegroDetalleRow {
  item: number | null
  dni: string
  puesto: string | null
  apellido_paterno: string | null
  apellido_materno: string | null
  nombres: string | null
  comentario: string | null
  tipo_movimiento: 'DESCUENTO' | 'BONIFICACION'
  reintegro_texto: string
  vueltas_descontar: number
}

export interface ReintegroPeriodo {
  id: number
  mes: number
  anio: number
  observaciones: string | null
  created_at: string
  total_registros: number
  total_vueltas: number
  total_vueltas_descuento: number
  total_vueltas_bonificacion: number
  detalle: ReintegroDetalleRow[]
}

export const reintegrosApi = {
  getByPeriodo: async (mes: number, anio: number): Promise<ReintegroPeriodo | null> => {
    const res = await apiClient.get<ApiWrap<ReintegroPeriodo | null>>(
      `/api/rrhh/reintegros?mes=${mes}&anio=${anio}`
    )
    return res.data.data
  },

  upload: async (params: {
    file: File
    mes: number
    anio: number
    observaciones?: string
  }): Promise<{ periodo_id: number; total_registros: number; total_vueltas: number }> => {
    const form = new FormData()
    form.append('file', params.file)
    form.append('mes', String(params.mes))
    form.append('anio', String(params.anio))
    if (params.observaciones) form.append('observaciones', params.observaciones)

    const res = await apiClient.post<
      ApiWrap<{ periodo_id: number; total_registros: number; total_vueltas: number }>
    >('/api/rrhh/reintegros/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    return res.data.data
  },
}

export const utilidadesApi = {
  getAnios: async (): Promise<number[]> => {
    const res = await apiClient.get<ApiWrap<number[]>>('/api/rrhh/utilidades/anios')
    return res.data.data
  },

  getByAnio: async (anio: number): Promise<UtilidadesPeriodo | null> => {
    const res = await apiClient.get<ApiWrap<UtilidadesPeriodo | null>>(
      `/api/rrhh/utilidades?anio=${anio}`
    )
    return res.data.data
  },

  upload: async (params: {
    file: File
    fecha_pago: string
    observaciones?: string
  }): Promise<{ periodo_id: number; total_empleados: number; total_monto: number }> => {
    const form = new FormData()
    form.append('file', params.file)
    form.append('fecha_pago', params.fecha_pago)
    if (params.observaciones) form.append('observaciones', params.observaciones)
    const res = await apiClient.post<ApiWrap<{ periodo_id: number; total_empleados: number; total_monto: number }>>(
      '/api/rrhh/utilidades/upload',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return res.data.data
  },

  confirmar: async (periodo_id: number): Promise<{ mensaje: string }> => {
    const res = await apiClient.post<ApiWrap<{ mensaje: string }>>(
      `/api/rrhh/utilidades/${periodo_id}/confirmar`,
      { confirmacion: 'confirmar' }
    )
    return res.data.data
  },

  cancelar: async (periodo_id: number): Promise<{ mensaje: string }> => {
    const res = await apiClient.post<ApiWrap<{ mensaje: string }>>(
      `/api/rrhh/utilidades/${periodo_id}/cancelar`
    )
    return res.data.data
  },
}

// ─── Descuentos Judiciales ────────────────────────────────────────────────────

export type TipoDescuento = 'FIJO' | 'PORCENTAJE'

export interface DescuentoJudicialRow {
  id: number
  empleado_id: number | null
  dni: string
  nombres_apellidos: string
  cargo: string
  area: string
  mes: number
  anio: number
  demandante: string
  motivo: string
  tipo: TipoDescuento
  monto: number | null
  porcentaje: number | null
  monto_calculado: number | null
  estado: string
  observaciones: string | null
  created_at: string
  updated_at: string
}

export interface ListarDescuentosJudicialesResponse {
  descuentos: DescuentoJudicialRow[]
  total: number
  mes: number
  anio: number
}

export interface EmpleadoInfoParaDescuento {
  id: number
  dni: string
  nombres_apellidos: string
  cargo: string
  area: string
  ingreso_bruto_referencia: number | null
  monto_sugerido_25: number | null
}

export interface CrearDescuentoJudicialInput {
  dni: string
  mes: number
  anio: number
  demandante: string
  motivo: string
  tipo: TipoDescuento
  monto?: number
  porcentaje?: number
  observaciones?: string
}

export interface ActualizarDescuentoJudicialInput {
  demandante?: string
  motivo?: string
  tipo?: TipoDescuento
  monto?: number
  porcentaje?: number
  estado?: string
  observaciones?: string
}

// ─── CTS ──────────────────────────────────────────────────────────────────────

export type { CTSPeriodo, CTSEmpleado, CTSCalcularRequest }

export const ctsApi = {
  getPeriodos: async (): Promise<CTSPeriodo[]> => {
    const res = await apiClient.get<ApiWrap<CTSPeriodo[]>>('/api/rrhh/cts/periodos')
    return res.data.data
  },

  getEmpleados: async (periodoId: number): Promise<CTSEmpleado[]> => {
    const res = await apiClient.get<ApiWrap<{ detalle: CTSEmpleado[] }>>(
      `/api/rrhh/cts/periodos/${periodoId}/empleados`
    )
    return res.data.data.detalle
  },

  calcular: async (data: CTSCalcularRequest): Promise<{ periodo: CTSPeriodo; totalEmpleados: number; totalCTS: number }> => {
    const res = await apiClient.post<ApiWrap<{ periodo: CTSPeriodo; totalEmpleados: number; totalCTS: number }>>(
      '/api/rrhh/cts/periodos/calcular',
      data
    )
    return res.data.data
  },

  importar: async (formData: FormData): Promise<{ periodo: CTSPeriodo; totalEmpleados: number }> => {
    const res = await apiClient.post<ApiWrap<{ periodo: CTSPeriodo; totalEmpleados: number }>>(
      '/api/rrhh/cts/periodos/importar',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return res.data.data
  },

  exportarExcel: async (periodoId: number): Promise<Blob> => {
    const res = await apiClient.get(
      `/api/rrhh/cts/periodos/${periodoId}/exportar-excel`,
      { responseType: 'blob' }
    )
    return res.data as Blob
  },

  deletePeriodo: async (periodoId: number): Promise<void> => {
    await apiClient.delete(`/api/rrhh/cts/periodos/${periodoId}`)
  },
}

export const descuentosJudicialesApi = {
  listar: async (mes: number, anio: number): Promise<ListarDescuentosJudicialesResponse> => {
    const res = await apiClient.get<ApiWrap<ListarDescuentosJudicialesResponse>>(
      `/api/rrhh/descuentos-judiciales?mes=${mes}&anio=${anio}`
    )
    return res.data.data
  },

  buscarEmpleado: async (dni: string, mes: number, anio: number): Promise<EmpleadoInfoParaDescuento> => {
    const res = await apiClient.get<ApiWrap<EmpleadoInfoParaDescuento>>(
      `/api/rrhh/descuentos-judiciales/empleado/${dni}?mes=${mes}&anio=${anio}`
    )
    return res.data.data
  },

  crear: async (input: CrearDescuentoJudicialInput): Promise<{ id: number }> => {
    const res = await apiClient.post<ApiWrap<{ id: number }>>('/api/rrhh/descuentos-judiciales', input)
    return res.data.data
  },

  actualizar: async (id: number, input: ActualizarDescuentoJudicialInput): Promise<void> => {
    await apiClient.patch(`/api/rrhh/descuentos-judiciales/${id}`, input)
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/rrhh/descuentos-judiciales/${id}`)
  },
}
