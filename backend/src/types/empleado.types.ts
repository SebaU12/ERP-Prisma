export interface EmpleadoMatrizPersonal {
  estado: string;
  nacionalidad: string | null;
  sexo: string | null;
  dni: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  cargo_ocupacion: string;
  fecha_nacimiento: string;
  estado_civil: string | null;
  area: string;
  ubicacion: string;
  turno: string | null;
  fecha_ingreso: string;
  fecha_ingreso_planilla: string | null;
  direccion: string;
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
  [key: string]: string | number | null;
  observacion: string | null;
  "0_3"?: number;
  "3_6"?: number;
  "6_9"?: number;
  "9_12"?: number;
  fecha_ceses: string | null;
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
  informacion_bancaria?: {
    banco: string;
    numero_cuenta: string;
    cci: string;
    descuento_judicial: number | null;
    estado: string;
  };
}

export interface MatrizPersonalResponse {
  empleados: EmpleadoMatrizPersonal[];
  maxContratos: number;
  totalEmpleados: number;
}