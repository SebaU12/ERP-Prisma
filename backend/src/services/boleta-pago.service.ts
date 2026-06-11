import { PrismaClient } from '@prisma/client';
import type {
  BoletaPago,
  GenerarBoletaParams,
  GenerarBoletaResponse,
  DatosEmpleador,
  DatosTrabajador,
  DetalleSueldo,
  DetalleAportesDescuentos,
  TotalesBoleta,
  FechaLugar
} from '../types/boleta-pago.types';

const prisma = new PrismaClient();

/**
 * Constantes del empleador (configuración del sistema)
 */
const DATOS_EMPLEADOR_CONSTANTES = {
  razon_social: 'Tecnologias Ecologicas Prisma Sac',
  ruc: '20502221796',
  direccion: 'Av Mariscal Castilla 819 Surco',
  telefono: '2734463'
};

/**
 * Nombres de meses en español
 */
const MESES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
];

/**
 * Convierte Decimal a number de forma segura
 */
function decimalToNumber(value: any): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : Number(value);
}

/**
 * Formatea fecha a string DD/MM/YYYY
 */
function formatearFecha(fecha: Date | null | undefined): string {
  if (!fecha) return '';
  const d = new Date(fecha);
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const anio = d.getFullYear();
  return `${dia}/${mes}/${anio}`;
}

/**
 * Obtiene el último día del mes
 */
function obtenerUltimoDiaMes(mes: number, anio: number): number {
  return new Date(anio, mes, 0).getDate();
}

export class BoletaPagoService {

  /**
   * Genera la boleta de pago para un empleado en un mes/año específico
   */
  static async generarBoleta(params: GenerarBoletaParams): Promise<GenerarBoletaResponse> {
    const { dni, mes, anio } = params;

    try {
      // Validar parámetros
      if (!dni || dni.length < 7 || dni.length > 8) {
        return {
          success: false,
          error: 'DNI inválido. Debe tener 7 u 8 dígitos.'
        };
      }

      if (mes < 1 || mes > 12) {
        return {
          success: false,
          error: 'Mes inválido. Debe estar entre 1 y 12.'
        };
      }

      if (anio < 2000 || anio > 2100) {
        return {
          success: false,
          error: 'Año inválido.'
        };
      }

      // Buscar remuneración mensual
      const remuneracion = await prisma.remuneracionMensual.findUnique({
        where: {
          dni_mes_anio: {
            dni,
            mes,
            anio
          }
        },
        include: {
          empleado: {
            include: {
              informacion_laboral: true,
              fondos_pension: true
            }
          }
        }
      });

      if (!remuneracion) {
        return {
          success: false,
          error: `No se encontró remuneración para DNI ${dni} en ${MESES[mes - 1]} ${anio}`
        };
      }

      // Construir datos del empleador
      const datosEmpleador: DatosEmpleador = {
        ...DATOS_EMPLEADOR_CONSTANTES,
        area: remuneracion.empleado?.informacion_laboral?.area || 'N/A'
      };

      // Construir datos del trabajador
      const cuspp = remuneracion.empleado?.fondos_pension?.numero_cuspp;
      const fechaCese = formatearFecha(remuneracion.empleado?.informacion_laboral?.fecha_ceses);

      const datosTrabajador: DatosTrabajador = {
        apellidos_y_nombres: remuneracion.apellidos_nombres,
        dni: remuneracion.dni,
        ocupacion: remuneracion.empleado?.informacion_laboral?.cargo_ocupacion || 'N/A',
        afp_snp: remuneracion.tipo_pension || 'N/A',
        ...(cuspp && { sctr_spp: cuspp }),
        fecha_ingreso: formatearFecha(remuneracion.empleado?.informacion_laboral?.fecha_ingreso),
        ...(fechaCese && { fecha_cese: fechaCese }),
        dias_trabajados: remuneracion.total_dias,
        total_horas_trabajadas: remuneracion.total_dias * 8
      };

      // Construir detalle de sueldo
      const detalleSueldo: DetalleSueldo = {
        haber_basico: decimalToNumber(remuneracion.remun_basico),
        asig_familiar: decimalToNumber(remuneracion.asig_familiar),
        gratificacion: decimalToNumber(remuneracion.grati),
        gratif_trunca: decimalToNumber(remuneracion.grati_truncas),
        vacaciones: decimalToNumber(remuneracion.vacac),
        vac_truncas: decimalToNumber(remuneracion.vacac_truncas),
        bonif_extraord: decimalToNumber(remuneracion.bonific_extraord_remun),
        bonif_extraord_trunca: decimalToNumber(remuneracion.bonific_extraord_trunca),
        feriado: decimalToNumber(remuneracion.feriados),
        horas_extras: decimalToNumber(remuneracion.horas_extras),
        total_bruto: decimalToNumber(remuneracion.total_remun)
      };

      // Construir detalle de aportes y descuentos
      const detalleAportesDescuentos: DetalleAportesDescuentos = {
        essalud: decimalToNumber(remuneracion.essalud),
        onp_snp: remuneracion.tipo_pension === 'SNP' || remuneracion.tipo_pension === 'ONP'
          ? decimalToNumber(remuneracion.afp)
          : 0,
        quinta_categoria: decimalToNumber(remuneracion.quinta_categoria),
        afp_spp: remuneracion.tipo_pension?.startsWith('AFP')
          ? decimalToNumber(remuneracion.afp_total)
          : 0,
        dscto_judicial: decimalToNumber(remuneracion.dscto_judicial),
        inasistencias: decimalToNumber(remuneracion.descto_inasist),
        prestamos: decimalToNumber(remuneracion.prestamos),
        tardanzas: decimalToNumber(remuneracion.tardanzas)
      };

      // Construir totales
      // neto_a_recibir = TOTAL REMUN - F.PENS - AFP TOTAL (solo descuentos previsionales)
      const totales: TotalesBoleta = {
        total_aportes: decimalToNumber(remuneracion.total_aportes),
        total_descuentos: decimalToNumber(remuneracion.total_dscto),
        neto_a_recibir: decimalToNumber(remuneracion.total_remun) - decimalToNumber(remuneracion.afp_total)
      };

      // Construir fecha y lugar
      const fechaLugar: FechaLugar = {
        lugar: 'LIMA',
        dia: obtenerUltimoDiaMes(mes, anio),
        mes: MESES[mes - 1] || '',
        anio
      };

      // Construir boleta completa
      const boleta: BoletaPago = {
        datos_empleador: datosEmpleador,
        datos_trabajador: datosTrabajador,
        detalle_sueldo: detalleSueldo,
        detalle_aportes_descuentos: detalleAportesDescuentos,
        totales,
        fecha_lugar: fechaLugar
      };

      return {
        success: true,
        data: boleta,
        message: `Boleta generada exitosamente para ${remuneracion.apellidos_nombres}`
      };

    } catch (error) {
      console.error('Error al generar boleta de pago:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido al generar boleta'
      };
    }
  }

  /**
   * Genera boletas para todos los empleados de un mes/año
   */
  static async generarBoletasMasivas(mes: number, anio: number): Promise<{
    success: boolean;
    boletas?: BoletaPago[];
    total?: number;
    errores?: string[];
    message?: string;
  }> {
    try {
      // Obtener todas las remuneraciones del mes/año
      const remuneraciones = await prisma.remuneracionMensual.findMany({
        where: {
          mes,
          anio
        },
        orderBy: {
          apellidos_nombres: 'asc'
        }
      });

      if (remuneraciones.length === 0) {
        return {
          success: false,
          message: `No se encontraron remuneraciones para ${MESES[mes - 1]} ${anio}`
        };
      }

      const boletas: BoletaPago[] = [];
      const errores: string[] = [];

      // Generar boleta para cada empleado
      for (const rem of remuneraciones) {
        const resultado = await this.generarBoleta({
          dni: rem.dni,
          mes,
          anio
        });

        if (resultado.success && resultado.data) {
          boletas.push(resultado.data);
        } else {
          errores.push(`${rem.dni}: ${resultado.error || 'Error desconocido'}`);
        }
      }

      const resultado: {
        success: boolean;
        boletas?: BoletaPago[];
        total?: number;
        errores?: string[];
        message?: string;
      } = {
        success: true,
        boletas,
        total: boletas.length,
        message: `Se generaron ${boletas.length} boletas exitosamente`
      };

      if (errores.length > 0) {
        resultado.errores = errores;
      }

      return resultado;

    } catch (error) {
      console.error('Error al generar boletas masivas:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Error desconocido'
      };
    }
  }
}
