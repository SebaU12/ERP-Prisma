export interface QuintaCategoriaRequest {
  dni_empleado: string;
  mes_calculo: number;
  sueldo_base_mensual: number;
  fecha_inicio_laboral: string; // YYYY-MM-DD
  aplica_bono_hr: boolean;
  monto_bono_hr?: number;
}

export interface QuintaCategoriaData {
  dni: string;
  mes_calculo: number;
  anio: number;
  uit_utilizada: number;
  ingreso_anual_proyectado: number;
  renta_neta_imponible: number;
  impuesto_anual_proyectado: number;
  retenciones_previas: number;
  retencion_mes_actual: number;
}

export interface QuintaCategoriaSimulatorRequest {
  anio: number;
  sueldo_basico: number;
  asignacion_familiar: number;
  fecha_inicio_laboral: string;
  aplica_bono_hr: boolean;
  monto_bono_hr: number;
  monto_utilidades: number;
  fecha_pago_utilidades?: string;
}

export interface QuintaCategoriaSimulatorMonth {
  mes: number;
  nombre_mes: string;
  sueldo_base_mensual: number;
  bono_mes_actual: number;
  utilidades_aplicadas: number;
  remuneraciones_previas: number;
  proyeccion_resto_anio: number;
  gratificaciones_proyectadas: number;
  ingreso_anual_proyectado: number;
  renta_neta_imponible: number;
  impuesto_anual_proyectado: number;
  retenciones_previas: number;
  retencion_mes_actual: number;
}

export interface QuintaCategoriaSimulatorResponse {
  anio: number;
  uit_utilizada: number;
  total_retencion_anual_proyectada: number;
  meses: QuintaCategoriaSimulatorMonth[];
}

export interface TramoImpuesto {
  desde_uit: number;
  hasta_uit: number | null;
  tasa: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: string;
  timestamp: string;
}
