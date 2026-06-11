export type PagosModoProceso = 'CREACION' | 'ACTUALIZACION';

export interface PagosGenerarParams {
  mes: number;
  anio: number;
  empleado_id?: number | undefined;
}

export interface PagosIncidencia {
  empleado_id?: number;
  dni?: string;
  mensaje: string;
}

export interface PagosGenerarResultado {
  mes: number;
  anio: number;
  modo: PagosModoProceso;
  empleados_incluidos: number;
  registros_creados: number;
  registros_actualizados: number;
  registros_omitidos: number;
  total_dias_actualizados: number;
  incidencias: PagosIncidencia[];
  mensaje: string;
}

export interface PlanillaExcelRow {
  item?: number;
  dni?: string;
  apellidos_nombres?: string;
  sistema_pension?: string;
  codigo_afp_snp?: string;
  total_dias_mes?: number;
  dias_trabajados?: number;
  remuneracion_basica?: number;
  asignacion_familiar?: number;
  feriados?: number;
  horas_extras?: number;
  gratificacion?: number;
  gratificacion_trunca?: number;
  vacaciones?: number;
  vacaciones_truncas?: number;
  bonif_extraordinaria_grati?: number;
  bonif_extraordinaria_grati_trunca?: number;
  total_remuneracion?: number;
  onp_snp?: number;
  afp_fondo_pension?: number;
  afp_seguro?: number;
  afp_comision_remuneracion?: number;
  afp_comision_mixta?: number;
  afp_total?: number;
  quinta_categoria?: number;
  descuento_judicial?: number;
  descuento_inasistencias?: number;
  prestamos?: number;
  tardanzas?: number;
  total_descuentos?: number;
  neto_pagar?: number;
  essalud?: number;
  total_aportes_empleador?: number;
  fila_excel?: number;
}

export interface PlanillaExcelActualizacion {
  dni: string;
  mes: number;
  anio: number;
  campos_actualizables: {
    feriados?: number;
    horas_extras?: number;
    gratificacion?: number;
    gratificacion_trunca?: number;
    vacaciones?: number;
    vacaciones_truncas?: number;
    quinta_categoria?: number;
    descuento_judicial?: number;
    descuento_inasistencias?: number;
    prestamos?: number;
    tardanzas?: number;
  };
}

export interface ResultadoActualizacionPlanilla {
  success: boolean;
  mes: number;
  anio: number;
  total_filas: number;
  actualizados: number;
  errores: string[];
  advertencias: string[];
}

export interface AfpTasaResponse {
  id: number;
  afp_nombre: string;
  fp: number;
  seguro: number;
  comision_ra: number;
  comision_mixta: number;
  vigencia_desde: Date;
  vigencia_hasta: Date | null;
}

export interface AfpTasaActualizar {
  afp_nombre: string;
  fp: number;
  seguro: number;
  comision_ra: number;
  comision_mixta: number;
}

export interface ResultadoActualizacionAfpTasas {
  mes: number;
  anio: number;
  actualizados: string[];
  creados: string[];
  mensaje: string;
}
