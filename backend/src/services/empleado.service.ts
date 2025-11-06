import { PrismaClient } from '@prisma/client';
import type { 
  EmpleadoCompleto, 
  EmpleadoMatrizPersonal, 
  MatrizPersonalResponse,
  CambioDetectado,
  ResultadoActualizacionEmpleado,
  ResumenActualizacionMasiva
} from '../types/empleado.types';
import { EmpleadoActualizacion } from './excelUpdateProcessor.service';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

export class EmpleadoService {
  static async obtenerMatrizPersonal(tipoEmpleadoId?: number): Promise<MatrizPersonalResponse> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const whereClause = tipoEmpleadoId 
        ? {
            informacion_laboral: {
              tipo_empleado_id: tipoEmpleadoId
            }
          }
        : {};

      const empleados = await prisma.empleado.findMany({
        where: whereClause,
        include: {
          informacion_laboral: {
            include: {
              tipo_empleado: true
            }
          },
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true,
          informacion_bancaria: true,
          fondos_pension: true,
          salarios: {
            where: {
              estado: 'VIGENTE'
            },
            orderBy: {
              fecha_vigencia_desde: 'desc'
            },
            take: 1
          }
        }
      });

      const maxContratos = empleados.reduce((max, empleado) => {
        return Math.max(max, empleado.contratos.length);
      }, 0);

      const matrizPersonal: EmpleadoMatrizPersonal[] = empleados.map(empleado => {
        return this.formatearEmpleadoParaMatriz(empleado as any, maxContratos);
      });

      return {
        empleados: matrizPersonal,
        maxContratos,
        totalEmpleados: empleados.length
      };
    } catch (error) {
      console.error('Error al obtener matriz personal:', error);
      
      if (error instanceof Error && error.message.includes('connect')) {
        throw new Error('Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.');
      }
      
      throw new Error(`Error interno del servidor al obtener matriz personal: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async obtenerMatrizPersonalPorTipo(tipoNombre: string): Promise<MatrizPersonalResponse> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const tipoEmpleado = await prisma.tipoEmpleado.findFirst({
        where: {
          nombre: {
            equals: tipoNombre.toUpperCase(),
            mode: 'insensitive'
          }
        }
      });

      if (!tipoEmpleado) {
        throw new Error(`Tipo de empleado "${tipoNombre}" no encontrado`);
      }

      return await this.obtenerMatrizPersonal(tipoEmpleado.id);
    } catch (error) {
      console.error('Error al obtener matriz personal por tipo:', error);
      throw error;
    }
  }

  static async obtenerEmpleadoPorId(id: number): Promise<EmpleadoMatrizPersonal | null> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const empleado = await prisma.empleado.findUnique({
        where: { id },
        include: {
          informacion_laboral: {
            include: {
              tipo_empleado: true
            }
          },
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true,
          informacion_bancaria: true,
          fondos_pension: true,
          salarios: {
            where: {
              estado: 'VIGENTE'
            },
            orderBy: {
              fecha_vigencia_desde: 'desc'
            },
            take: 1
          }
        }
      });

      if (!empleado) {
        return null;
      }

      return this.formatearEmpleadoParaMatriz(empleado as any, empleado.contratos.length);
    } catch (error) {
      console.error('Error al obtener empleado por ID:', error);
      
      if (error instanceof Error && error.message.includes('connect')) {
        throw new Error('Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.');
      }
      
      throw new Error(`Error interno del servidor al obtener empleado: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  private static formatearEmpleadoParaMatriz(empleado: EmpleadoCompleto, maxContratos: number): EmpleadoMatrizPersonal {
    const formatearFecha = (fecha: Date | null | undefined): string => {
      if (!fecha) return '';
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      const day = d.getDate().toString();
      const month = (d.getMonth() + 1).toString();
      const year = d.getFullYear();
      return `${month}/${day}/${year}`;
    };

    const formatearFechaNacimiento = (fecha: Date | null | undefined): string => {
      if (!fecha) return '';
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      const day = d.getDate().toString();
      const month = (d.getMonth() + 1).toString();
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    };

    const formatearFechaIngreso = (fecha: Date | null | undefined): string => {
      if (!fecha) return '';
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      const day = d.getDate().toString().padStart(2, '0');
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    };

    const convertirAString = (valor: any): string | null => {
      if (valor === null || valor === undefined) return null;
      if (typeof valor === 'string') return valor;
      if (typeof valor === 'boolean') return valor ? 'X' : null;
      if (valor instanceof Date) return formatearFecha(valor);
      return String(valor);
    };

    const contratoActual = empleado.contratos.find(c => c.estado === 'VIGENTE') || 
                          empleado.contratos[empleado.contratos.length - 1];

    const salarioActual = empleado.salarios && empleado.salarios.length > 0 ? empleado.salarios[0] : null;
    const fondoPension = empleado.fondos_pension;
    const infoBancaria = empleado.informacion_bancaria;

    const matriz: EmpleadoMatrizPersonal = {
      estado: empleado.informacion_laboral?.estado || 'ACTIVO',
      nacionalidad: empleado.nacionalidad || null,
      sexo: empleado.sexo || null,
      dni: empleado.dni || '',
      apellido_paterno: empleado.apellido_paterno || '',
      apellido_materno: empleado.apellido_materno || '',
      nombres: empleado.nombres || '',
      cargo_ocupacion: empleado.informacion_laboral?.cargo_ocupacion || '',
      fecha_nacimiento: formatearFechaNacimiento(empleado.fecha_nacimiento),
      estado_civil: empleado.estado_civil || null,
      area: empleado.informacion_laboral?.area || '',
      ubicacion: empleado.informacion_laboral?.ubicacion || '',
      turno: empleado.informacion_laboral?.turno || null,
      fecha_ingreso: formatearFechaNacimiento(empleado.informacion_laboral?.fecha_ingreso),
      fecha_ingreso_planilla: empleado.informacion_laboral?.fecha_ingreso_planilla ? 
        formatearFechaIngreso(empleado.informacion_laboral.fecha_ingreso_planilla) : null,
      direccion: empleado.contacto?.direccion || '',
      movil: empleado.contacto?.telefono_movil || null,
      
      f_16_ficha_registral: convertirAString(empleado.documentacion?.f16_ficha_registral),
      decl_jurada_domicilio: convertirAString(empleado.documentacion?.decl_jurada_domicilio),
      copia_dni: convertirAString(empleado.documentacion?.copia_dni),
      copia_brevete: convertirAString(empleado.documentacion?.copia_brevete),
      fecha_vencimiento_brevete: empleado.documentacion?.fecha_vencimiento_brevete ? 
        formatearFechaIngreso(empleado.documentacion.fecha_vencimiento_brevete) : null,
      carnet_sanidad: convertirAString(empleado.documentacion?.carnet_sanidad),
      ante_policiales_fecha_emision: empleado.documentacion?.ante_policiales_fecha_emision ? 
        formatearFecha(empleado.documentacion.ante_policiales_fecha_emision) : null,
      ante_penales_fecha_emision: empleado.documentacion?.ante_penales_fecha_emision ? 
        formatearFecha(empleado.documentacion.ante_penales_fecha_emision) : null,
      ante_judiciales_fecha_emision: empleado.documentacion?.ante_judiciales_fecha_emision ? 
        formatearFecha(empleado.documentacion.ante_judiciales_fecha_emision) : null,
      curriculum_vitae: convertirAString(empleado.documentacion?.curriculum_vitae),
      alta_sunat: convertirAString(empleado.documentacion?.alta_sunat),
      dni_hijos: convertirAString(empleado.documentacion?.dni_hijos),
      certificados: empleado.documentacion?.certificados || null,
      anexo_ii_contrato: convertirAString(empleado.documentacion?.anexo_ii_contrato),
      
      cargo_politica_salarial: (empleado.informacion_laboral as any)?.cargo_politica_salarial ?? null,
      tipo_contrato: contratoActual?.tipo_contrato || null,
      vencimiento_contrato: contratoActual?.fecha_vencimiento ? 
        formatearFechaIngreso(contratoActual.fecha_vencimiento) : 'INDETERMINADO',
      
      observacion: contratoActual?.observaciones || null,
      fecha_ceses: (empleado.informacion_laboral as any)?.fecha_ceses ? 
        formatearFechaIngreso((empleado.informacion_laboral as any).fecha_ceses) : null,

      remuneracion_basico: salarioActual?.sueldo_basico ? 
        salarioActual.sueldo_basico.toString() : null,
      asignacion_familiar: salarioActual?.asignacion_familiar ? 
        salarioActual.asignacion_familiar.toString() : null,

      afp: fondoPension?.afp_nombre || null,
      scui_spp: fondoPension?.numero_cuspp || null,
      comision: fondoPension?.comision_porcentaje ? 
        fondoPension.comision_porcentaje.toString() : null,
      fi_spp: fondoPension?.fondo_inversion_spp || null,

      banco_cuenta_haberes: infoBancaria?.banco || null,
      cuenta_haberes: infoBancaria?.numero_cuenta || null,
      cci_cuenta_haberes: infoBancaria?.cci || null,
      banco_cts: infoBancaria?.banco_cts || null,
      cuenta_cts: infoBancaria?.cuenta_cts || null,
      cci_cts: infoBancaria?.cci_cts || null,
    };

    if (empleado.informacion_hijos) {
      matriz["0_3"] = empleado.informacion_hijos.rango_0_3 || 0;
      matriz["3_6"] = empleado.informacion_hijos.rango_3_6 || 0;
      matriz["6_9"] = empleado.informacion_hijos.rango_6_9 || 0;
      matriz["9_12"] = empleado.informacion_hijos.rango_9_12 || 0;
    }

    for (let i = 1; i <= 17; i++) {
      const contrato = empleado.contratos.find(c => c.numero_contrato === i);
      if (contrato) {
        if (contrato.tipo_contrato === 'INDETERMINADO') {
          matriz[`contrato_${i}`] = 'INDETERMINADO';
        } else {
          matriz[`contrato_${i}`] = formatearFechaIngreso(contrato.fecha_inicio);
        }
      } else {
        matriz[`contrato_${i}`] = '';
      }
    }

    return matriz;
  }

  static async obtenerEmpleadosActivos(): Promise<MatrizPersonalResponse> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const empleados = await prisma.empleado.findMany({
        where: {
          informacion_laboral: {
            estado: 'ACTIVO'
          }
        },
        include: {
          informacion_laboral: {
            include: {
              tipo_empleado: true
            }
          },
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true,
          informacion_bancaria: true,
          fondos_pension: true,
          salarios: {
            where: {
              estado: 'VIGENTE'
            },
            orderBy: {
              fecha_vigencia_desde: 'desc'
            },
            take: 1
          }
        }
      });

      const maxContratos = empleados.reduce((max, empleado) => {
        return Math.max(max, empleado.contratos.length);
      }, 0);

      const matrizPersonal: EmpleadoMatrizPersonal[] = empleados.map(empleado => {
        return this.formatearEmpleadoParaMatriz(empleado as any, maxContratos);
      });

      return {
        empleados: matrizPersonal,
        maxContratos,
        totalEmpleados: empleados.length
      };
    } catch (error) {
      console.error('Error al obtener empleados activos:', error);
      
      if (error instanceof Error && error.message.includes('connect')) {
        throw new Error('Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.');
      }
      
      throw new Error(`Error interno del servidor al obtener empleados activos: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async obtenerEmpleadosPorArea(area: string): Promise<MatrizPersonalResponse> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const empleados = await prisma.empleado.findMany({
        where: {
          informacion_laboral: {
            area: {
              contains: area,
              mode: 'insensitive'
            }
          }
        },
        include: {
          informacion_laboral: {
            include: {
              tipo_empleado: true
            }
          },
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true,
          informacion_bancaria: true,
          fondos_pension: true,
          salarios: {
            where: {
              estado: 'VIGENTE'
            },
            orderBy: {
              fecha_vigencia_desde: 'desc'
            },
            take: 1
          }
        }
      });

      const maxContratos = empleados.reduce((max, empleado) => {
        return Math.max(max, empleado.contratos.length);
      }, 0);

      const matrizPersonal: EmpleadoMatrizPersonal[] = empleados.map(empleado => {
        return this.formatearEmpleadoParaMatriz(empleado as any, maxContratos);
      });

      return {
        empleados: matrizPersonal,
        maxContratos,
        totalEmpleados: empleados.length
      };
    } catch (error) {
      console.error('Error al obtener empleados por area:', error);
      
      if (error instanceof Error && error.message.includes('connect')) {
        throw new Error('Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.');
      }
      
      throw new Error(`Error interno del servidor al obtener empleados por area: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async obtenerTiposEmpleado(): Promise<Array<{id: number, nombre: string, descripcion: string | null}>> {
    try {
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      const tipos = await prisma.tipoEmpleado.findMany({
        where: {
          activo: true
        },
        select: {
          id: true,
          nombre: true,
          descripcion: true
        },
        orderBy: {
          id: 'asc'
        }
      });

      return tipos;
    } catch (error) {
      console.error('Error al obtener tipos de empleado:', error);
      throw new Error(`Error interno del servidor al obtener tipos de empleado: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async actualizarEmpleadosDesdeExcel(
    empleadosExcel: EmpleadoActualizacion[],
    tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
  ): Promise<ResumenActualizacionMasiva> {
    const tiempoInicio = Date.now();
    const detalles: ResultadoActualizacionEmpleado[] = [];
    const erroresGenerales: string[] = [];
    
    let exitosos = 0;
    let conErrores = 0;
    let sinCambios = 0;

    for (const empleadoExcel of empleadosExcel) {
      const resultado = await this.actualizarEmpleadoIndividual(empleadoExcel, tipoMatriz);
      detalles.push(resultado);

      if (resultado.actualizado) {
        if (resultado.cambios.length > 0) {
          exitosos++;
        } else {
          sinCambios++;
        }
      } else {
        conErrores++;
      }
    }

    const tiempoTotal = Date.now() - tiempoInicio;

    return {
      total_procesados: empleadosExcel.length,
      exitosos,
      con_errores: conErrores,
      sin_cambios: sinCambios,
      detalles,
      errores_generales: erroresGenerales,
      tiempo_procesamiento_ms: tiempoTotal
    };
  }

  private static async actualizarEmpleadoIndividual(
    empleadoExcel: EmpleadoActualizacion,
    tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
  ): Promise<ResultadoActualizacionEmpleado> {
    const cambios: CambioDetectado[] = [];
    const errores: string[] = [];

    const dniSeguro = empleadoExcel.dni ?? '';
    const apellidoPaternoSeguro = empleadoExcel.apellido_paterno ?? '';
    const apellidoMaternoSeguro = empleadoExcel.apellido_materno ?? '';
    const nombresSeguro = empleadoExcel.nombres ?? '';
    const nombreCompleto = `${apellidoPaternoSeguro} ${apellidoMaternoSeguro}, ${nombresSeguro}`;

    try {
      if (!dniSeguro) {
        return {
          dni: '',
          nombre_completo: 'DNI no proporcionado',
          fila_excel: empleadoExcel.fila_excel,
          actualizado: false,
          cambios: [],
          errores: ['DNI no proporcionado en el archivo']
        };
      }

      const empleadoBD = await prisma.empleado.findUnique({
        where: { dni: dniSeguro },
        include: {
          informacion_laboral: true,
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: { numero_contrato: 'asc' }
          },
          informacion_hijos: true,
          salarios: {
            where: {
              estado: 'VIGENTE'
            },
            orderBy: {
              fecha_vigencia_desde: 'desc'
            },
            take: 1
          },
          fondos_pension: true,
          informacion_bancaria: true
        }
      });

      if (!empleadoBD) {
        return {
          dni: dniSeguro,
          nombre_completo: nombreCompleto,
          fila_excel: empleadoExcel.fila_excel,
          actualizado: false,
          cambios: [],
          errores: ['Empleado no encontrado en la base de datos']
        };
      }

      await this.detectarYAplicarCambiosEmpleado(empleadoBD, empleadoExcel, cambios);
      await this.detectarYAplicarCambiosInformacionLaboral(empleadoBD, empleadoExcel, cambios);
      await this.detectarYAplicarCambiosContacto(empleadoBD, empleadoExcel, cambios);
      await this.detectarYAplicarCambiosDocumentacion(empleadoBD, empleadoExcel, cambios);
      await this.detectarYAplicarCambiosContratos(empleadoBD, empleadoExcel, cambios);
      
      if (tipoMatriz === 'OPERATIVO' || tipoMatriz === 'ADMINISTRATIVO') {
        await this.detectarYAplicarCambiosHijos(empleadoBD, empleadoExcel, cambios);
      }

      if (tipoMatriz === 'CESADO') {
        await this.detectarYAplicarCambiosFechaCeses(empleadoBD, empleadoExcel, cambios);
      }

      await this.detectarYAplicarCambiosSalarios(empleadoBD, empleadoExcel, cambios);
      await this.detectarYAplicarCambiosFondosPension(empleadoBD, empleadoExcel, cambios);
      await this.detectarYAplicarCambiosInformacionBancaria(empleadoBD, empleadoExcel, cambios);

      return {
        dni: dniSeguro,
        nombre_completo: `${empleadoBD.apellido_paterno} ${empleadoBD.apellido_materno}, ${empleadoBD.nombres}`,
        fila_excel: empleadoExcel.fila_excel,
        actualizado: true,
        cambios,
        errores
      };

    } catch (error) {
      console.error(`Error al actualizar empleado ${dniSeguro}:`, error);
      
      return {
        dni: dniSeguro,
        nombre_completo: nombreCompleto,
        fila_excel: empleadoExcel.fila_excel,
        actualizado: false,
        cambios: [],
        errores: [error instanceof Error ? error.message : 'Error desconocido']
      };
    }
  }

  private static async detectarYAplicarCambiosEmpleado(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    const actualizaciones: any = {};

    const camposBasicos = [
      'apellido_paterno', 'apellido_materno', 'nombres', 
      'nacionalidad', 'sexo', 'estado_civil'
    ];

    camposBasicos.forEach(campo => {
      const valorExcel = (empleadoExcel as any)[campo];
      const valorBD = empleadoBD[campo];

      if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
        cambios.push({
          campo,
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'empleados'
        });
        actualizaciones[campo] = valorExcel;
      }
    });

    if (empleadoExcel.fecha_nacimiento) {
      const fechaExcel = this.parsearFecha(empleadoExcel.fecha_nacimiento);
      if (fechaExcel) {
        const fechaBD = empleadoBD.fecha_nacimiento ? new Date(empleadoBD.fecha_nacimiento) : null;
        if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
          cambios.push({
            campo: 'fecha_nacimiento',
            valorAnterior: fechaBD,
            valorNuevo: fechaExcel,
            tabla: 'empleados'
          });
          actualizaciones.fecha_nacimiento = fechaExcel;
        }
      }
    }

    if (Object.keys(actualizaciones).length > 0) {
      await prisma.empleado.update({
        where: { id: empleadoBD.id },
        data: actualizaciones
      });
    }
  }

  private static async detectarYAplicarCambiosInformacionLaboral(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    if (!empleadoBD.informacion_laboral) return;

    const actualizaciones: any = {};
    const infoLaboral = empleadoBD.informacion_laboral;

    const camposLaborales = [
      'cargo_ocupacion', 'area', 'ubicacion', 'turno', 
      'estado', 'cargo_politica_salarial'
    ];

    camposLaborales.forEach(campo => {
      const valorExcel = (empleadoExcel as any)[campo];
      const valorBD = (infoLaboral as any)[campo];

      if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
        cambios.push({
          campo,
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_laboral'
        });
        actualizaciones[campo] = valorExcel;
      }
    });

    if (empleadoExcel.fecha_ingreso) {
      const fechaExcel = this.parsearFecha(empleadoExcel.fecha_ingreso);
      if (fechaExcel) {
        const fechaBD = infoLaboral.fecha_ingreso ? new Date(infoLaboral.fecha_ingreso) : null;
        if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
          cambios.push({
            campo: 'fecha_ingreso',
            valorAnterior: fechaBD,
            valorNuevo: fechaExcel,
            tabla: 'informacion_laboral'
          });
          actualizaciones.fecha_ingreso = fechaExcel;
        }
      }
    }

    if (empleadoExcel.fecha_ingreso_planilla) {
      const fechaExcel = this.parsearFechaIngresoFormato(empleadoExcel.fecha_ingreso_planilla);
      if (fechaExcel) {
        const fechaBD = infoLaboral.fecha_ingreso_planilla ? new Date(infoLaboral.fecha_ingreso_planilla) : null;
        if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
          cambios.push({
            campo: 'fecha_ingreso_planilla',
            valorAnterior: fechaBD,
            valorNuevo: fechaExcel,
            tabla: 'informacion_laboral'
          });
          actualizaciones.fecha_ingreso_planilla = fechaExcel;
        }
      }
    }

    if (Object.keys(actualizaciones).length > 0) {
      await prisma.informacionLaboral.update({
        where: { id: infoLaboral.id },
        data: actualizaciones
      });
    }
  }

  private static async detectarYAplicarCambiosContacto(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    if (!empleadoBD.contacto) return;

    const actualizaciones: any = {};
    const contacto = empleadoBD.contacto;

    const camposContacto = ['direccion', 'movil'];

    camposContacto.forEach(campo => {
      const campoExcel = campo === 'movil' ? 'movil' : campo;
      const valorExcel = (empleadoExcel as any)[campoExcel];
      const valorBD = campo === 'movil' ? contacto.telefono_movil : (contacto as any)[campo];

      if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
        const campoActualizar = campo === 'movil' ? 'telefono_movil' : campo;
        cambios.push({
          campo: campoActualizar,
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'contacto'
        });
        actualizaciones[campoActualizar] = valorExcel;
      }
    });

    if (Object.keys(actualizaciones).length > 0) {
      await prisma.contacto.update({
        where: { id: contacto.id },
        data: actualizaciones
      });
    }
  }

  private static async detectarYAplicarCambiosDocumentacion(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    if (!empleadoBD.documentacion) return;

    const actualizaciones: any = {};
    const doc = empleadoBD.documentacion;

    const camposDocumentacion = [
      'f_16_ficha_registral', 'decl_jurada_domicilio', 'copia_dni', 
      'copia_brevete', 'carnet_sanidad', 'curriculum_vitae', 
      'alta_sunat', 'dni_hijos', 'certificados', 'anexo_ii_contrato'
    ];

    camposDocumentacion.forEach(campo => {
      const campoExcel = campo.replace(/_/g, '_');
      const valorExcel = (empleadoExcel as any)[campoExcel];
      const campoBD = campo === 'f_16_ficha_registral' ? 'f16_ficha_registral' : campo;
      const valorBD = (doc as any)[campoBD];

      if (valorExcel !== null && valorExcel !== undefined && valorExcel !== valorBD) {
        cambios.push({
          campo: campoBD,
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'documentacion'
        });
        actualizaciones[campoBD] = valorExcel;
      }
    });

    if (empleadoExcel.fecha_vencimiento_brevete) {
      const fechaExcel = this.parsearFechaIngresoFormato(empleadoExcel.fecha_vencimiento_brevete);
      if (fechaExcel) {
        const fechaBD = doc.fecha_vencimiento_brevete ? new Date(doc.fecha_vencimiento_brevete) : null;
        if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
          cambios.push({
            campo: 'fecha_vencimiento_brevete',
            valorAnterior: fechaBD,
            valorNuevo: fechaExcel,
            tabla: 'documentacion'
          });
          actualizaciones.fecha_vencimiento_brevete = fechaExcel;
        }
      }
    }

    const camposFechaEmision = [
      'ante_policiales_fecha_emision',
      'ante_penales_fecha_emision',
      'ante_judiciales_fecha_emision'
    ];

    camposFechaEmision.forEach(campo => {
      const valorExcel = (empleadoExcel as any)[campo];
      if (valorExcel) {
        const fechaExcel = this.parsearFecha(valorExcel);
        if (fechaExcel) {
          const fechaBD = (doc as any)[campo] ? new Date((doc as any)[campo]) : null;
          if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
            cambios.push({
              campo,
              valorAnterior: fechaBD,
              valorNuevo: fechaExcel,
              tabla: 'documentacion'
            });
            actualizaciones[campo] = fechaExcel;
          }
        }
      }
    });

    if (Object.keys(actualizaciones).length > 0) {
      await prisma.documentacion.update({
        where: { id: doc.id },
        data: actualizaciones
      });
    }
  }

  private static async detectarYAplicarCambiosContratos(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    for (let i = 1; i <= 17; i++) {
      const valorExcel = (empleadoExcel as any)[`contrato_${i}`];
      
      if (!valorExcel || valorExcel === '') continue;

      const contratoBD = empleadoBD.contratos.find((c: any) => c.numero_contrato === i);

      if (valorExcel === 'INDETERMINADO') {
        if (!contratoBD) {
          const nuevoContrato = await prisma.contrato.create({
            data: {
              empleado_id: empleadoBD.id,
              numero_contrato: i,
              tipo_contrato: 'INDETERMINADO',
              fecha_inicio: new Date(),
              estado: 'VIGENTE'
            }
          });
          cambios.push({
            campo: `contrato_${i}`,
            valorAnterior: null,
            valorNuevo: 'INDETERMINADO',
            tabla: 'contratos'
          });
        } else if (contratoBD.tipo_contrato !== 'INDETERMINADO') {
          await prisma.contrato.update({
            where: { id: contratoBD.id },
            data: { tipo_contrato: 'INDETERMINADO', fecha_vencimiento: null }
          });
          cambios.push({
            campo: `contrato_${i}`,
            valorAnterior: contratoBD.tipo_contrato,
            valorNuevo: 'INDETERMINADO',
            tabla: 'contratos'
          });
        }
      } else {
        const fechaExcel = this.parsearFechaIngresoFormato(valorExcel);
        if (fechaExcel) {
          if (!contratoBD) {
            await prisma.contrato.create({
              data: {
                empleado_id: empleadoBD.id,
                numero_contrato: i,
                tipo_contrato: 'PLAZO FIJO',
                fecha_inicio: fechaExcel,
                estado: 'VIGENTE'
              }
            });
            cambios.push({
              campo: `contrato_${i}`,
              valorAnterior: null,
              valorNuevo: fechaExcel,
              tabla: 'contratos'
            });
          } else {
            const fechaBD = contratoBD.fecha_inicio ? new Date(contratoBD.fecha_inicio) : null;
            if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
              await prisma.contrato.update({
                where: { id: contratoBD.id },
                data: { fecha_inicio: fechaExcel, tipo_contrato: 'PLAZO FIJO' }
              });
              cambios.push({
                campo: `contrato_${i}`,
                valorAnterior: fechaBD,
                valorNuevo: fechaExcel,
                tabla: 'contratos'
              });
            }
          }
        }
      }
    }
  }

  private static async detectarYAplicarCambiosHijos(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    const actualizaciones: any = {};
    const hijos = empleadoBD.informacion_hijos;

    const rangosHijos = ['0_3', '3_6', '6_9', '9_12'];

    rangosHijos.forEach(rango => {
      const valorExcel = (empleadoExcel as any)[rango];
      if (valorExcel !== null && valorExcel !== undefined) {
        const campoRango = `rango_${rango}`;
        const valorBD = hijos ? (hijos as any)[campoRango] : 0;
        
        if (valorExcel !== valorBD) {
          cambios.push({
            campo: campoRango,
            valorAnterior: valorBD,
            valorNuevo: valorExcel,
            tabla: 'informacion_hijos'
          });
          actualizaciones[campoRango] = valorExcel;
        }
      }
    });

    if (Object.keys(actualizaciones).length > 0) {
      const totalHijos = (actualizaciones.rango_0_3 || 0) + 
                        (actualizaciones.rango_3_6 || 0) + 
                        (actualizaciones.rango_6_9 || 0) + 
                        (actualizaciones.rango_9_12 || 0);
      
      actualizaciones.total_hijos = totalHijos;
      actualizaciones.fecha_actualizacion = new Date();

      if (hijos) {
        await prisma.informacionHijos.update({
          where: { id: hijos.id },
          data: actualizaciones
        });
      } else {
        await prisma.informacionHijos.create({
          data: {
            empleado_id: empleadoBD.id,
            ...actualizaciones
          }
        });
      }
    }
  }

  private static async detectarYAplicarCambiosFechaCeses(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    if (!empleadoExcel.fecha_ceses || !empleadoBD.informacion_laboral) return;

    const fechaExcel = this.parsearFechaIngresoFormato(empleadoExcel.fecha_ceses);
    if (fechaExcel) {
      const fechaBD = empleadoBD.informacion_laboral.fecha_ceses ? 
        new Date(empleadoBD.informacion_laboral.fecha_ceses) : null;
      
      if (!fechaBD || fechaExcel.getTime() !== fechaBD.getTime()) {
        await prisma.informacionLaboral.update({
          where: { id: empleadoBD.informacion_laboral.id },
          data: { fecha_ceses: fechaExcel }
        });
        cambios.push({
          campo: 'fecha_ceses',
          valorAnterior: fechaBD,
          valorNuevo: fechaExcel,
          tabla: 'informacion_laboral'
        });
      }
    }
  }

  private static async detectarYAplicarCambiosSalarios(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    const actualizaciones: any = {};
    
    const salarioActual = empleadoBD.salarios && empleadoBD.salarios.length > 0 
      ? empleadoBD.salarios[0] 
      : null;

    if (empleadoExcel.remuneracion_basico !== null && empleadoExcel.remuneracion_basico !== undefined) {
      const valorExcel = this.parsearDecimal(empleadoExcel.remuneracion_basico);
      if (valorExcel !== null) {
        const valorBD = salarioActual?.sueldo_basico ? Number(salarioActual.sueldo_basico) : null;
        if (valorBD === null || Math.abs(valorExcel - valorBD) > 0.01) {
          cambios.push({
            campo: 'sueldo_basico',
            valorAnterior: valorBD,
            valorNuevo: valorExcel,
            tabla: 'salarios'
          });
          actualizaciones.sueldo_basico = valorExcel;
        }
      }
    }

    if (empleadoExcel.asignacion_familiar !== null && empleadoExcel.asignacion_familiar !== undefined) {
      const valorExcel = this.parsearDecimal(empleadoExcel.asignacion_familiar);
      if (valorExcel !== null) {
        const valorBD = salarioActual?.asignacion_familiar ? Number(salarioActual.asignacion_familiar) : null;
        if (valorBD === null || Math.abs(valorExcel - valorBD) > 0.01) {
          cambios.push({
            campo: 'asignacion_familiar',
            valorAnterior: valorBD,
            valorNuevo: valorExcel,
            tabla: 'salarios'
          });
          actualizaciones.asignacion_familiar = valorExcel;
        }
      }
    }

    if (Object.keys(actualizaciones).length > 0) {
      if (salarioActual) {
        await prisma.salario.update({
          where: { id: salarioActual.id },
          data: actualizaciones
        });
      } else {
        await prisma.salario.create({
          data: {
            empleado_id: empleadoBD.id,
            sueldo_basico: actualizaciones.sueldo_basico || 0,
            asignacion_familiar: actualizaciones.asignacion_familiar || 0,
            fecha_vigencia_desde: new Date(),
            estado: 'VIGENTE'
          }
        });
      }
    }
  }

  private static async detectarYAplicarCambiosFondosPension(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    if (!empleadoBD.fondos_pension && !empleadoExcel.afp && !empleadoExcel.scui_spp) {
      return;
    }

    const actualizaciones: any = {};
    const fondoPension = empleadoBD.fondos_pension;

    if (empleadoExcel.afp !== null && empleadoExcel.afp !== undefined) {
      const valorExcel = String(empleadoExcel.afp).trim();
      const valorBD = fondoPension?.afp_nombre || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'afp_nombre',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'fondos_pension'
        });
        actualizaciones.afp_nombre = valorExcel;
      }
    }

    if (empleadoExcel.scui_spp !== null && empleadoExcel.scui_spp !== undefined) {
      const valorExcel = String(empleadoExcel.scui_spp).trim();
      const valorBD = fondoPension?.numero_cuspp || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'numero_cuspp',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'fondos_pension'
        });
        actualizaciones.numero_cuspp = valorExcel;
      }
    }

    if (empleadoExcel.comision !== null && empleadoExcel.comision !== undefined) {
      const valorExcel = this.parsearDecimal(empleadoExcel.comision);
      if (valorExcel !== null) {
        const valorBD = fondoPension?.comision_porcentaje ? Number(fondoPension.comision_porcentaje) : null;
        if (valorBD === null || Math.abs(valorExcel - valorBD) > 0.0001) {
          cambios.push({
            campo: 'comision_porcentaje',
            valorAnterior: valorBD,
            valorNuevo: valorExcel,
            tabla: 'fondos_pension'
          });
          actualizaciones.comision_porcentaje = valorExcel;
        }
      }
    }

    if (empleadoExcel.fi_spp !== null && empleadoExcel.fi_spp !== undefined) {
      const valorExcel = String(empleadoExcel.fi_spp).trim();
      const valorBD = fondoPension?.fondo_inversion_spp || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'fondo_inversion_spp',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'fondos_pension'
        });
        actualizaciones.fondo_inversion_spp = valorExcel;
      }
    }

    if (Object.keys(actualizaciones).length > 0) {
      if (fondoPension) {
        await prisma.fondosPension.update({
          where: { id: fondoPension.id },
          data: actualizaciones
        });
      } else {
        const tipoPension = empleadoExcel.afp ? 'SPP' : 'SNP';
        await prisma.fondosPension.create({
          data: {
            empleado_id: empleadoBD.id,
            tipo_pension: tipoPension,
            afp_nombre: actualizaciones.afp_nombre || null,
            numero_cuspp: actualizaciones.numero_cuspp || null,
            comision_porcentaje: actualizaciones.comision_porcentaje || null,
            fondo_inversion_spp: actualizaciones.fondo_inversion_spp || null,
            estado: 'ACTIVO'
          }
        });
      }
    }
  }

  private static async detectarYAplicarCambiosInformacionBancaria(
    empleadoBD: any,
    empleadoExcel: EmpleadoActualizacion,
    cambios: CambioDetectado[]
  ): Promise<void> {
    if (!empleadoBD.informacion_bancaria && !empleadoExcel.banco_cuenta_haberes && !empleadoExcel.cuenta_haberes) {
      return;
    }

    const actualizaciones: any = {};
    const infoBancaria = empleadoBD.informacion_bancaria;

    if (empleadoExcel.banco_cuenta_haberes !== null && empleadoExcel.banco_cuenta_haberes !== undefined) {
      const valorExcel = String(empleadoExcel.banco_cuenta_haberes).trim();
      const valorBD = infoBancaria?.banco || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'banco',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_bancaria'
        });
        actualizaciones.banco = valorExcel;
      }
    }

    if (empleadoExcel.cuenta_haberes !== null && empleadoExcel.cuenta_haberes !== undefined) {
      const valorExcel = String(empleadoExcel.cuenta_haberes).trim();
      const valorBD = infoBancaria?.numero_cuenta || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'numero_cuenta',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_bancaria'
        });
        actualizaciones.numero_cuenta = valorExcel;
      }
    }

    if (empleadoExcel.cci_cuenta_haberes !== null && empleadoExcel.cci_cuenta_haberes !== undefined) {
      const valorExcel = String(empleadoExcel.cci_cuenta_haberes).trim();
      const valorBD = infoBancaria?.cci || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'cci',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_bancaria'
        });
        actualizaciones.cci = valorExcel;
      }
    }

    if (empleadoExcel.banco_cts !== null && empleadoExcel.banco_cts !== undefined) {
      const valorExcel = String(empleadoExcel.banco_cts).trim();
      const valorBD = infoBancaria?.banco_cts || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'banco_cts',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_bancaria'
        });
        actualizaciones.banco_cts = valorExcel;
      }
    }

    if (empleadoExcel.cuenta_cts !== null && empleadoExcel.cuenta_cts !== undefined) {
      const valorExcel = String(empleadoExcel.cuenta_cts).trim();
      const valorBD = infoBancaria?.cuenta_cts || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'cuenta_cts',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_bancaria'
        });
        actualizaciones.cuenta_cts = valorExcel;
      }
    }

    if (empleadoExcel.cci_cts !== null && empleadoExcel.cci_cts !== undefined) {
      const valorExcel = String(empleadoExcel.cci_cts).trim();
      const valorBD = infoBancaria?.cci_cts || null;
      if (valorExcel !== valorBD) {
        cambios.push({
          campo: 'cci_cts',
          valorAnterior: valorBD,
          valorNuevo: valorExcel,
          tabla: 'informacion_bancaria'
        });
        actualizaciones.cci_cts = valorExcel;
      }
    }

    if (Object.keys(actualizaciones).length > 0) {
      if (infoBancaria) {
        await prisma.informacionBancaria.update({
          where: { id: infoBancaria.id },
          data: actualizaciones
        });
      } else {
        if (!actualizaciones.banco || !actualizaciones.numero_cuenta || !actualizaciones.cci) {
          return;
        }
        
        await prisma.informacionBancaria.create({
          data: {
            empleado_id: empleadoBD.id,
            banco: actualizaciones.banco,
            numero_cuenta: actualizaciones.numero_cuenta,
            cci: actualizaciones.cci,
            banco_cts: actualizaciones.banco_cts || null,
            cuenta_cts: actualizaciones.cuenta_cts || null,
            cci_cts: actualizaciones.cci_cts || null,
            estado: 'ACTIVO'
          }
        });
      }
    }
  }

  private static parsearDecimal(valor: any): number | null {
    if (valor === null || valor === undefined || valor === '') {
      return null;
    }

    if (typeof valor === 'number') {
      return valor;
    }

    if (typeof valor === 'string') {
      const valorLimpio = valor.replace(/,/g, '').trim();
      const numero = parseFloat(valorLimpio);
      return !isNaN(numero) ? numero : null;
    }

    return null;
  }

  private static parsearFecha(fechaStr: string | null | undefined): Date | null {
    if (!fechaStr || typeof fechaStr !== 'string') return null;
      
    const partes = fechaStr.split('/');
    if (partes.length === 3) {
      const dia = parseInt(partes[0]!, 10); 
      const mes = parseInt(partes[1]!, 10);
      const anio = parseInt(partes[2]!, 10);
        
      if (!isNaN(dia) && !isNaN(mes) && !isNaN(anio)) {
        return new Date(anio, mes - 1, dia);
      }
    }
      
    return null;
  }

  private static parsearFechaIngresoFormato(fechaStr: string | null | undefined): Date | null {
    if (!fechaStr || typeof fechaStr !== 'string') return null;
    
    const partes = fechaStr.split('/');
    if (partes.length === 3) {
      const dia = parseInt(partes[0]!, 10); 
      const mes = parseInt(partes[1]!, 10);
      const anio = parseInt(partes[2]!, 10);
        
      if (!isNaN(dia) && !isNaN(mes) && !isNaN(anio)) {
        return new Date(anio, mes - 1, dia);
      }
    }
    
    return null;
  }

  static async disconnect(): Promise<void> {
    await prisma.$disconnect();
  }

  static async verificarConexion(): Promise<boolean> {
    try {
      await prisma.$connect();
      return true;
    } catch (error) {
      console.error('Error de conexion a BD:', error);
      return false;
    }
  }
}
