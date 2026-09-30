export type TipoDescuento = 'FIJO' | 'PORCENTAJE';

export interface DescuentoJudicialInput {
  empleado_id?: number;
  dni: string;
  mes: number;
  anio: number;
  demandante: string;
  motivo: string;
  tipo: TipoDescuento;
  monto?: number;
  porcentaje?: number;
  observaciones?: string;
}

export interface DescuentoJudicialUpdateInput {
  demandante?: string;
  motivo?: string;
  tipo?: TipoDescuento;
  monto?: number;
  porcentaje?: number;
  estado?: string;
  observaciones?: string;
}

export interface DescuentoJudicialRow {
  id: number;
  empleado_id: number | null;
  dni: string;
  nombres_apellidos: string;
  cargo: string;
  area: string;
  mes: number;
  anio: number;
  demandante: string;
  motivo: string;
  tipo: TipoDescuento;
  monto: number | null;
  porcentaje: number | null;
  monto_calculado: number | null;
  estado: string;
  observaciones: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListarDescuentosResponse {
  descuentos: DescuentoJudicialRow[];
  total: number;
  mes: number;
  anio: number;
}

export interface EmpleadoInfoParaDescuento {
  id: number;
  dni: string;
  nombres_apellidos: string;
  cargo: string;
  area: string;
  ingreso_bruto_referencia: number | null;
  monto_sugerido_25: number | null;
}
