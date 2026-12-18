export interface CTSPeriodo {
  id: number
  semestre: 'MAYO' | 'NOVIEMBRE'
  anio: number
  fecha_inicio: string
  fecha_fin: string
  fecha_deposito?: string
  estado: 'PENDIENTE' | 'DEPOSITADO'
  origen_datos: 'CALCULADO' | 'IMPORTADO'
  observaciones?: string
  created_at: string
  updated_at: string
  total_empleados?: number
  total_cts?: number
  detalle?: CTSEmpleado[]
  _count?: { detalle: number }
}

export interface CTSEmpleado {
  id: number
  periodo_id: number
  empleado_id?: number
  dni: string
  nombres: string
  cargo?: string
  centro_costo?: string
  fecha_ingreso?: string
  banco_cts?: string
  cuenta_cts?: string
  meses_computados: number
  sueldo_basico: number
  asig_familiar: number
  sexto_grati: number
  promedio_feriados: number
  rc_mensual: number
  monto_cts: number
  tasa_interes?: number
  monto_con_intereses?: number
  monto_depositado?: number
}

export interface CTSCalcularRequest {
  semestre: 'MAYO' | 'NOVIEMBRE'
  anio: number
}
