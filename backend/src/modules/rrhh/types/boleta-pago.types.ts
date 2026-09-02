import type { Decimal } from '@prisma/client/runtime/library';

/**
 * Datos fijos del empleador (constantes del sistema)
 */
export interface DatosEmpleador {
  razon_social: string;
  ruc: string;
  direccion: string;
  telefono: string;
  area: string;
}

/**
 * Datos del trabajador en la boleta
 */
export interface DatosTrabajador {
  apellidos_y_nombres: string;
  dni: string;
  ocupacion: string;
  afp_snp: string;
  sctr_spp?: string;
  fecha_ingreso: string;
  fecha_cese?: string;
  dias_trabajados: number;
  total_horas_trabajadas?: number;
}

/**
 * Detalle de sueldos (ingresos)
 */
export interface DetalleSueldo {
  haber_basico: number;             // sueldo_base − descuento_dias (sin bono de vueltas)
  asig_familiar: number;
  gratificacion: number;
  gratif_trunca: number;
  vacaciones: number;
  vac_truncas: number;
  bonif_extraord: number;
  bonif_extraord_trunca: number;
  feriado: number;
  horas_extras: number;
  total_bruto: number;
}

/**
 * Detalle de aportes y descuentos
 */
export interface DetalleAportesDescuentos {
  // Aportes empleador
  essalud: number;

  // Descuentos trabajador
  onp_snp: number;
  quinta_categoria: number;
  afp_spp: number;
  dscto_judicial: number;
  inasistencias: number;
  prestamos: number;
  tardanzas: number;
  reintegros: number;
  reintegros_bonificacion: number;
}

/**
 * Totales de la boleta
 */
export interface TotalesBoleta {
  total_aportes: number;
  total_descuentos: number;
  neto_a_recibir: number;
}

/**
 * Fecha y lugar de emisión
 */
export interface FechaLugar {
  lugar: string;
  dia: number;
  mes: string;
  anio: number;
}

/**
 * Estructura completa de la boleta de pago
 */
export interface BoletaPago {
  datos_empleador: DatosEmpleador;
  datos_trabajador: DatosTrabajador;
  detalle_sueldo: DetalleSueldo;
  detalle_aportes_descuentos: DetalleAportesDescuentos;
  totales: TotalesBoleta;
  fecha_lugar: FechaLugar;
}

/**
 * Parámetros para generar boleta
 */
export interface GenerarBoletaParams {
  dni: string;
  mes: number;
  anio: number;
}

/**
 * Respuesta del servicio de boleta
 */
export interface GenerarBoletaResponse {
  success: boolean;
  data?: BoletaPago;
  message?: string;
  error?: string;
}
