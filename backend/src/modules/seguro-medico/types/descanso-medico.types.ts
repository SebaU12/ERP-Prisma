export interface ApiResponse<T> {
  success: true;
  data: T;
  message: string;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  timestamp?: string;
}

export interface DescansoMedicoRow {
  periodo: string;
  dni: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  cargo: string | null;
  area: string | null;
  centro_costo: string | null;
  descripcion_accidente: string | null;
  tipo_accidente: string | null;
  fecha_inicio_descanso: Date | null;
  fecha_fin_descanso: Date | null;
  mes_descanso: string | null;
  anio_descanso: number | null;
  dias_descanso: number;
  dias_acumulados: number;
  estado_descanso: string | null;
  marca_inicio: string | null;
  estado_entrega: string | null;
  fecha_entrega: Date | null;
  centro_salud: string | null;
  comentario: string | null;
}

export interface DescansoMedicoSubidaResult {
  carga_id: number;
  total_registros: number;
}

export interface HistorialCargaItem {
  id: number;
  mes: number;
  anio: number;
  nombre_archivo: string;
  total_registros: number;
  estado: string;
  created_at: Date;
}
