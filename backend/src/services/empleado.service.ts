import { PrismaClient } from '@prisma/client';
import type { EmpleadoCompleto, EmpleadoMatrizPersonal, MatrizPersonalResponse } from '../types/empleado.types.js';

// Inicializar cliente Prisma de forma segura
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

export class EmpleadoService {
  static async obtenerMatrizPersonal(): Promise<MatrizPersonalResponse> {
    try {
      // Verificar que Prisma este inicializado
      if (!prisma) {
        throw new Error('Cliente Prisma no inicializado');
      }

      // Obtener todos los empleados con informacion completa
      const empleados = await prisma.empleado.findMany({
        include: {
          informacion_laboral: true,
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true
        }
      });

      // Encontrar el numero maximo de contratos
      const maxContratos = empleados.reduce((max, empleado) => {
        return Math.max(max, empleado.contratos.length);
      }, 0);

      // Formatear datos segun el formato requerido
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
      
      // Si es un error de conexion a BD, lanzar error especifico
      if (error instanceof Error && error.message.includes('connect')) {
        throw new Error('Error de conexion a la base de datos. Verificar que PostgreSQL este corriendo.');
      }
      
      throw new Error(`Error interno del servidor al obtener matriz personal: ${error instanceof Error ? error.message : 'Error desconocido'}`);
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
          informacion_laboral: true,
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true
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
    // Formatear fechas de manera consistente (DD/MM/YYYY o MM/DD/YYYY segun necesidad)
    const formatearFecha = (fecha: Date | null | undefined): string => {
      if (!fecha) return '';
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      const day = d.getDate().toString();
      const month = (d.getMonth() + 1).toString();
      const year = d.getFullYear();
      return `${month}/${day}/${year}`;
    };

    // Formatear fecha para fecha de nacimiento (formato especial)
    const formatearFechaNacimiento = (fecha: Date | null | undefined): string => {
      if (!fecha) return '';
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      const day = d.getDate().toString();
      const month = (d.getMonth() + 1).toString();
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    };

    // Formatear fecha para campos de ingreso (DD/MM/YYYY)
    const formatearFechaIngreso = (fecha: Date | null | undefined): string => {
      if (!fecha) return '';
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      const day = d.getDate().toString().padStart(2, '0');
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    };

    // Obtener el ultimo contrato (contrato actual)
    const contratoActual = empleado.contratos.find(c => c.estado === 'VIGENTE') || 
                          empleado.contratos[empleado.contratos.length - 1];

    // Crear objeto base
    const matriz: EmpleadoMatrizPersonal = {
      estado: empleado.informacion_laboral?.estado || 'ACTIVO',
      nacionalidad: empleado.nacionalidad || 'PERUANA',
      sexo: empleado.sexo || '',
      dni: empleado.dni || '',
      apellido_paterno: empleado.apellido_paterno || '',
      apellido_materno: empleado.apellido_materno || '',
      nombres: empleado.nombres || '',
      cargo_ocupacion: empleado.informacion_laboral?.cargo_ocupacion || '',
      fecha_nacimiento: formatearFechaNacimiento(empleado.fecha_nacimiento),
      estado_civil: empleado.estado_civil || '',
      area: empleado.informacion_laboral?.area || '',
      ubicacion: empleado.informacion_laboral?.ubicacion || '',
      turno: empleado.informacion_laboral?.turno || '',
      fecha_ingreso: formatearFechaNacimiento(empleado.informacion_laboral?.fecha_ingreso),
      fecha_ingreso_planilla: formatearFechaIngreso(empleado.informacion_laboral?.fecha_ingreso_planilla),
      direccion: empleado.contacto?.direccion || '',
      movil: empleado.contacto?.telefono_movil || '',
      
      // Documentacion con nombres corregidos
      f_16_ficha_registral: empleado.documentacion?.f16_ficha_registral || false,
      decl_jurada_domicilio: empleado.documentacion?.decl_jurada_domicilio || false,
      copia_dni: empleado.documentacion?.copia_dni ? formatearFecha(empleado.documentacion.copia_dni) : null,
      copia_brevete: empleado.documentacion?.copia_brevete || null,
      fecha_vencimiento_brevete: empleado.documentacion?.fecha_vencimiento_brevete ? 
        formatearFechaIngreso(empleado.documentacion.fecha_vencimiento_brevete) : null,
      carnet_sanidad: empleado.documentacion?.carnet_sanidad ? 
        formatearFecha(empleado.documentacion.carnet_sanidad) : null,
      ante_policiales_fecha_emision: empleado.documentacion?.ante_policiales_fecha_emision ? 
        formatearFecha(empleado.documentacion.ante_policiales_fecha_emision) : null,
      ante_penales_fecha_emision: empleado.documentacion?.ante_penales_fecha_emision ? 
        formatearFecha(empleado.documentacion.ante_penales_fecha_emision) : null,
      ante_judiciales_fecha_emision: empleado.documentacion?.ante_judiciales_fecha_emision ? 
        formatearFecha(empleado.documentacion.ante_judiciales_fecha_emision) : '',
      curriculum_vitae: empleado.documentacion?.curriculum_vitae || false,
      alta_sunat: empleado.documentacion?.alta_sunat || false,
      dni_hijos: empleado.documentacion?.dni_hijos || false,
      certificados: empleado.documentacion?.certificados || null,
      anexo_ii_contrato: empleado.documentacion?.anexo_ii_contrato || false,
      
      // Informacion del contrato actual
      tipo_contrato: contratoActual?.tipo_contrato || '',
      vencimiento_contrato: contratoActual?.fecha_vencimiento ? 
        formatearFechaIngreso(contratoActual.fecha_vencimiento) : 'INDETERMINADO',
      
      // Observaciones del ultimo contrato
      observacion: contratoActual?.observaciones || '',
      
      // Informacion de hijos con formato correcto
      "0_3": empleado.informacion_hijos?.rango_0_3 || 0,
      "3_6": empleado.informacion_hijos?.rango_3_6 || 0,
      "6_9": empleado.informacion_hijos?.rango_6_9 || 0,
      "9_12": empleado.informacion_hijos?.rango_9_12 || 0,
    };

    // Agregar contratos dinamicamente con formato contrato_1, contrato_2, etc.
    for (let i = 1; i <= 17; i++) { // Hasta contrato_17 como en el ejemplo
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
          informacion_laboral: true,
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true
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
          informacion_laboral: true,
          contacto: true,
          documentacion: true,
          contratos: {
            orderBy: {
              numero_contrato: 'asc'
            }
          },
          informacion_hijos: true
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

  // Metodo para cerrar conexion de Prisma cuando sea necesario
  static async disconnect(): Promise<void> {
    await prisma.$disconnect();
  }

  // Metodo para verificar conexion a BD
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
