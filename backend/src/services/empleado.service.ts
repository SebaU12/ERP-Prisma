import { PrismaClient } from '@prisma/client';
import type { EmpleadoCompleto, EmpleadoMatrizPersonal, MatrizPersonalResponse } from '../types/empleado.types';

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
          informacion_bancaria: true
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
          informacion_bancaria: true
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
          informacion_bancaria: true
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
          informacion_bancaria: true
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