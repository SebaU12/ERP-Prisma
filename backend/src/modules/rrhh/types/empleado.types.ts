export interface EmpleadoMatrizPersonal {
  estado: string | null;
  nacionalidad: string | null;
  sexo: string | null;
  dni: string | null;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  nombres: string | null;
  cargo_ocupacion: string | null;
  fecha_nacimiento: string | null;
  estado_civil: string | null;
  area: string | null;
  ubicacion: string | null;
  turno: string | null;
  fecha_ingreso: string | null;
  fecha_ingreso_planilla: string | null;
  direccion: string | null;
  movil: string | null;
  f_16_ficha_registral: string | null;
  decl_jurada_domicilio: string | null;
  copia_dni: string | null;
  copia_brevete: string | null;
  fecha_vencimiento_brevete: string | null;
  carnet_sanidad: string | null;
  ante_policiales_fecha_emision: string | null;
  ante_penales_fecha_emision: string | null;
  ante_judiciales_fecha_emision: string | null;
  curriculum_vitae: string | null;
  alta_sunat: string | null;
  dni_hijos: string | null;
  certificados: string | null;
  anexo_ii_contrato: string | null;
  cargo_politica_salarial: string | null;
  tipo_contrato: string | null;
  vencimiento_contrato: string | null;
  [key: string]: string | number | null | undefined;
  observacion: string | null;
  "0_3"?: number;
  "3_6"?: number;
  "6_9"?: number;
  "9_12"?: number;
  remuneracion_basico: string | null;
  asignacion_familiar: string | null;
  afp: string | null;
  scui_spp: string | null;
  comision: string | null;
  fi_spp: string | null;
  banco_cuenta_haberes: string | null;
  cuenta_haberes: string | null;
  cci_cuenta_haberes: string | null;
  banco_cts: string | null;
  cuenta_cts: string | null;
  cci_cts: string | null;
  fecha_ceses: string | null;
  periodo_inicio: string | null;  // fecha_inicio del último período laboral
  periodo_fin: string | null;     // fecha_fin del último período laboral (null si activo)
}

export interface EmpleadoCompleto {
  id: number;
  dni: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  fecha_nacimiento: Date;
  sexo: string;
  nacionalidad: string;
  estado_civil: string;
  informacion_laboral?: {
    cargo_ocupacion: string;
    area: string;
    ubicacion: string;
    turno: string | null;
    fecha_ingreso: Date;
    fecha_ingreso_planilla: Date;
    estado: string;
    fecha_ceses?: Date | null;
  };
  contacto?: {
    direccion: string;
    telefono_movil: string | null;
    telefono_fijo: string | null;
    email_personal: string | null;
    email_corporativo: string | null;
    contacto_emergencia_nombre: string | null;
    contacto_emergencia_telefono: string | null;
    contacto_emergencia_relacion: string | null;
  };
  documentacion?: {
    f16_ficha_registral: boolean;
    decl_jurada_domicilio: boolean;
    copia_dni: Date | null;
    copia_brevete: string | null;
    fecha_vencimiento_brevete: Date | null;
    carnet_sanidad: Date | null;
    ante_policiales_fecha_emision: Date | null;
    ante_penales_fecha_emision: Date | null;
    ante_judiciales_fecha_emision: Date | null;
    curriculum_vitae: boolean;
    alta_sunat: boolean;
    dni_hijos: boolean;
    certificados: string | null;
    anexo_ii_contrato: boolean;
  };
  contratos: Array<{
    numero_contrato: number;
    tipo_contrato: string;
    fecha_inicio: Date;
    fecha_vencimiento: Date | null;
    estado: string;
    observaciones: string | null;
    motivo_renovacion: string | null;
    salario_contrato: number | null;
  }>;
  informacion_hijos?: {
    rango_0_3: number;
    rango_3_6: number;
    rango_6_9: number;
    rango_9_12: number;
    total_hijos: number;
    fecha_actualizacion: Date;
    observaciones: string | null;
  };
  salarios?: Array<{
    id: number;
    sueldo_basico: number;
    asignacion_familiar: number;
    bonificacion_especial: number;
    horas_extra_autorizadas: number;
    tarifa_hora_extra: number | null;
    bonificacion_movilidad: number;
    bonificacion_alimentacion: number;
    otros_ingresos: number;
    descuento_tardanzas: number;
    descuento_faltas: number;
    prestamos_empresa: number;
    otros_descuentos: number;
    fecha_vigencia_desde: Date;
    fecha_vigencia_hasta: Date | null;
    estado: string;
  }>;
  fondos_pension?: {
    id: number;
    tipo_pension: string;
    afp_nombre: string | null;
    numero_cuspp: string | null;
    fecha_afiliacion: Date | null;
    comision_porcentaje: number | null;
    seguro_porcentaje: number | null;
    fondo_tipo: string | null;
    fondo_inversion_spp: string | null;
    aporte_voluntario: number;
    estado: string;
  };
  informacion_bancaria?: {
    banco: string;
    numero_cuenta: string;
    cci: string;
    banco_cts: string | null;
    cuenta_cts: string | null;
    cci_cts: string | null;
    descuento_judicial: number | null;
    estado: string;
  };
  periodos_laborales?: Array<{
    numero_periodo: number;
    tipo_periodo: string;
    tipo_empleado: string | null;
    fecha_inicio: Date;
    fecha_fin: Date | null;
    motivo_cese: string | null;
  }>;
}

export interface MatrizPersonalResponse {
  empleados: EmpleadoMatrizPersonal[];
  maxContratos: number;
  totalEmpleados: number;
}

export interface CambioDetectado {
  campo: string;
  valorAnterior: any;
  valorNuevo: any;
  tabla: string;
}

export interface ResultadoActualizacionEmpleado {
  dni: string;
  nombre_completo: string;
  fila_excel: number;
  actualizado: boolean;
  cambios: CambioDetectado[];
  errores: string[];
}

export interface ResumenActualizacionMasiva {
  total_procesados: number;
  exitosos: number;
  con_errores: number;
  sin_cambios: number;
  detalles: ResultadoActualizacionEmpleado[];
  errores_generales: string[];
  tiempo_procesamiento_ms: number;
}

export interface ActualizacionEmpleadoIndividual {
  [campo: string]: any;
}

export interface ResultadoActualizacionIndividual {
  dni: string;
  nombre_completo: string;
  actualizado: boolean;
  cambios: CambioDetectado[];
  errores: string[];
}

export interface CreacionEmpleadoRequest {
  dni: string;
  estado: string;
  nacionalidad: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  sexo?: string;
  fecha_nacimiento?: string;
  estado_civil?: string;
  cargo_ocupacion?: string;
  area?: string;
  ubicacion?: string;
  turno?: string;
  fecha_ingreso?: string;
  fecha_ingreso_planilla?: string;
  direccion?: string;
  movil?: string;
  tipo_empleado_id?: number;
  [key: string]: any;
}

export interface ResultadoCreacionEmpleado {
  success: boolean;
  empleado_id?: number;
  dni: string;
  nombre_completo: string;
  mensaje: string;
  errores?: string[];
}

export interface CesarEmpleadoRequest {
  fecha_ceses: string;
}

export interface ResultadoCeseEmpleado {
  success: boolean;
  dni: string;
  nombre_completo: string;
  fecha_ceses: Date;
  tipo_anterior: string;
  cambios: CambioDetectado[];
  mensaje: string;
  errores?: string[];
}

export interface ReintegroEmpleadoRequest {
  fecha_reingreso: string;
  tipo_empleado: 'OPERATIVO' | 'ADMINISTRATIVO';
  nuevo_salario?: number;
  motivo_cese_anterior?: string;
  observaciones?: string;
}

export interface PeriodoLaboral {
  id: number;
  numero_periodo: number;
  tipo_periodo: string;
  tipo_empleado: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  motivo_cese: string | null;
  observaciones: string | null;
}

export interface HistorialLaboralResponse {
  empleado_id: number;
  dni: string;
  nombre_completo: string;
  total_periodos: number;
  periodo_activo: PeriodoLaboral | null;
  periodos: PeriodoLaboral[];
}

export interface ResultadoReintegroEmpleado {
  success: boolean;
  dni: string;
  nombre_completo: string;
  fecha_reingreso: Date;
  numero_periodo: number;
  tipo_anterior: string;
  cambios: CambioDetectado[];
  mensaje: string;
  errores?: string[];
}

export interface EmpleadoCreacionMasiva extends CreacionEmpleadoRequest {
  fila_excel: number;
}

export interface ResultadoCreacionIndividualMasiva {
  dni: string;
  nombre_completo: string;
  fila_excel: number;
  creado: boolean;
  empleado_id?: number;
  errores: string[];
  advertencias: string[];
}

export interface ResumenCreacionMasiva {
  total_procesados: number;
  exitosos: number;
  con_errores: number;
  dni_duplicados_en_bd: number;
  dni_duplicados_en_archivo: number;
  detalle_dni_duplicados_en_archivo: string[];
  detalles: ResultadoCreacionIndividualMasiva[];
  errores_generales: string[];
  tiempo_procesamiento_ms: number;
}
