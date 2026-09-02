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

export type TipoPrestamo = 'FORMAL' | 'POR_FALTA';

export interface PrestamoInput {
  dni: string;
  tipo_prestamo?: TipoPrestamo;
  concepto_descuento: string;
  sub_concepto_descuento: string;
  deuda_total: number;
  numero_cuotas: number;
  fecha_inicio: string; // YYYY-MM-DD (primer dia del mes de inicio)
  observaciones?: string;
}

export interface EmpleadoInfoParaPrestamo {
  empleado_id: number | null;
  apellidos_nombres: string;
  centro_costos: string;
  estado_empleado: string;
}

export interface ColumnasMes {
  key: string;      // "mes_2025_6"
  label: string;    // "JUNIO 2025"
  mes: number;
  anio: number;
}

export interface PrestamoRow {
  id: number;
  dni: string;
  tipo_prestamo: TipoPrestamo;
  apellidos_nombres: string;
  concepto_descuento: string;
  sub_concepto_descuento: string;
  centro_costos: string;
  estado_empleado: string;
  deuda_total: number;
  saldo_restante: number;
  numero_cuotas: number;
  cuota_mensual: number;
  fecha_inicio: string;
  estado: string;
  tiene_deuda_siguiente_anio: boolean;
  cuotas_origen?: Record<string, 'AUTO' | 'MANUAL'>;
  [key: string]: unknown; // mes_YYYY_M -> monto
}

export interface ListarPrestamosResponse {
  prestamos: PrestamoRow[];
  anio_actual: number;
  mes_actual: number;
  columnas_meses: ColumnasMes[];
}

export interface ImportarPrestamosResultado {
  creados: number;
  actualizados: number;
  total_procesados: number;
}
