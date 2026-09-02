export interface TareoConfiguracion {
  id: number;
  drive_folder_id: string;
  patron_archivo: string;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface TareoConfiguracionRequest {
  drive_folder_id: string;
  patron_archivo?: string | undefined;
  activo?: boolean | undefined;
}

export interface TareoConfiguracionUpdate {
  drive_folder_id?: string | undefined;
  patron_archivo?: string | undefined;
  activo?: boolean | undefined;
}

export interface Tareo {
  id: number;
  mes_anio: string;
  ubicacion: string;
  turno: string | null;
  nombre_archivo: string;
  archivo_drive_url: string | null;
  archivo_drive_id: string | null;
  total_empleados: number;
  estado: 'PROCESANDO' | 'COMPLETO' | 'ERROR';
  error_mensaje: string | null;
  fecha_procesamiento: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface TareoEmpleado {
  id: number;
  tareo_id: number;
  empleado_id: number | null;
  dni: string;
  zona: string | null;
  placa: string | null;
  cut: string | null;
  tipo_unidad_maneja: string | null;
  tipo_unidad: string | null;
  vueltas: number;
  dias_trabajados: number;
  dias_doble_turno: number;
  dias_faltas: number;
  dias_permisos: number;
  dias_descanso_medico: number;
  dias_descanso_laboral: number;
  dias_vacaciones: number;
  dias_cesado: number;
  dias_licencia_paternidad: number;
  dias_licencia_fallecimiento: number;
  dias_licencia_sin_goce: number;
  dias_suspension: number;
  feriados_trabajados: number;
  observaciones: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface TareoEmpleadoDia {
  id: number;
  tareo_empleado_id: number;
  fecha: Date;
  dia: number;
  marca_original: string;
  codigo_estado: string;
  es_feriado: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CarpetaMesInfo {
  nombre: string;
  drive_id: string;
  mes: number;
  anio: number;
  patron_detectado: string;
  mes_anio: string;
}

export interface FiltrosMes {
  mes?: number | undefined;
  anio?: number | undefined;
}

export interface ArchivoTareoInfo {
  nombre: string;
  ubicacion: string;
  turno: string | null;
  mes_anio: string;
  drive_id: string;
  drive_url: string;
}

export interface PatronNombre {
  patron: RegExp;
  grupos: {
    ubicacion: number;
    turno?: number | undefined;
    mes: number;
    anio: number;
  };
}

export interface ProcesamientoArchivoRequest {
  drive_id: string;
  forzar_reproceso?: boolean | undefined;
  mes?: number | undefined;
  anio?: number | undefined;
}

export interface ProcesamientoArchivoResult {
  success: boolean;
  tareo_id?: number | undefined;
  mensaje: string;
  detalles?: {
    archivo_info: {
      nombre: string;
      tamaño: number;
      drive_id: string;
      ubicacion: string;
      turno: string | null;
      mes_anio: string;
    };
    procesamiento: {
      total_filas_procesadas: number;
      empleados_validos: number;
      empleados_con_errores: number;
      campos_detectados: string[];
      tiempo_procesamiento_ms: number;
    };
    base_datos: {
      empleados_insertados: number;
      empleados_actualizados: number;
    };
  } | undefined;
  errores?: string[] | undefined;
  advertencias?: string[] | undefined;
}

export interface EmpleadoProcesado {
  dni: string;
  empleado_id: number | null;
  nombres?: string | undefined;
  zona?: string | undefined;
  placa?: string | undefined;
  cut?: string | undefined;
  tipo_unidad_maneja?: string | undefined;
  tipo_unidad?: string | undefined;
  vueltas?: string | number | undefined;
  dias_trabajados: number;
  dias_doble_turno: number;
  dias_faltas: number;
  dias_permisos: number;
  dias_descanso_medico: number;
  dias_descanso_laboral: number;
  dias_vacaciones: number;
  dias_cesado: number;
  dias_licencia_paternidad: number;
  dias_licencia_fallecimiento: number;
  dias_licencia_sin_goce: number;
  dias_suspension: number;
  feriados_trabajados: number;
  observaciones?: string | undefined;
  detalle_dias?: Array<{
    dia: number;
    marca_original: string;
    codigo_estado: string;
    es_feriado: boolean;
  }> | undefined;
  fila_original: number;
}

export interface ValidacionEmpleado {
  dni: string;
  es_valido: boolean;
  empleado_id: number | null;
  errores: string[];
  advertencias: string[];
}

export interface ResumenProcesamientoMasivo {
  archivos_procesados: number;
  archivos_con_errores: number;
  total_empleados_procesados: number;
  tiempo_total_ms: number;
  ubicaciones_procesadas: string[];
  meses_procesados: string[];
  errores_generales: string[];
}

export interface FiltrosProcesamiento {
  mes?: number | undefined;
  anio?: number | undefined;
  mes_anio?: string | undefined;
  ubicaciones?: string[] | undefined;
  solo_pendientes?: boolean | undefined;
  incluir_errores?: boolean | undefined;
}

export interface InfoMesAnio {
  mes: number;
  anio: number;
  mes_anio: string;
  nombre_mes: string;
}

export interface ResultadoBusquedaCarpeta {
  encontrada: boolean;
  carpeta_info?: CarpetaMesInfo | undefined;
  carpetas_disponibles?: CarpetaMesInfo[] | undefined;
  mensaje: string;
}
