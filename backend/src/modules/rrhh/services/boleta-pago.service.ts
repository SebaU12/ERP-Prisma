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
        // El tipo de pensión identifica el régimen (SPP/SNP/JUBILADO), pero para
        // afiliados AFP la boleta debe mostrar el nombre específico del fondo.
        afp_snp: remuneracion.empleado?.fondos_pension?.afp_nombre || remuneracion.tipo_pension || 'N/A',
        ...(cuspp && { sctr_spp: cuspp }),
        fecha_ingreso: formatearFecha(remuneracion.empleado?.informacion_laboral?.fecha_ingreso),
        ...(fechaCese && { fecha_cese: fechaCese }),
        dias_trabajados: remuneracion.total_dias,
        total_horas_trabajadas: remuneracion.total_dias * 8
      };

      // Construir detalle de sueldo
      // haber_basico = remun_basico ya calculado por pagos.service (incluye lógica de 15 días en mes de aniversario).
      // bono_vueltas se muestra como línea separada (días de doble turno).
      const asigFamiliar      = decimalToNumber(remuneracion.asig_familiar);
      const feriados          = decimalToNumber(remuneracion.feriados);
      const horasExtras       = decimalToNumber(remuneracion.horas_extras);
      const grati             = decimalToNumber(remuneracion.grati);
      const gratiTruncas      = decimalToNumber(remuneracion.grati_truncas);
      const vacac             = decimalToNumber(remuneracion.vacac);
      const vacTruncas        = decimalToNumber(remuneracion.vacac_truncas);
      const bonifExtraord     = decimalToNumber(remuneracion.bonific_extraord_remun);
      const bonifExtraordTrunc = decimalToNumber(remuneracion.bonific_extraord_trunca);

      const haberBasico = decimalToNumber(remuneracion.remun_basico);

      // Total bruto = haber_basico + demás conceptos remunerativos (bono_vueltas no aparece en boleta)
      const totalBruto = haberBasico + asigFamiliar + feriados + horasExtras +
                         grati + gratiTruncas + vacac + vacTruncas +
                         bonifExtraord + bonifExtraordTrunc;

      const detalleSueldo: DetalleSueldo = {
        haber_basico: haberBasico,
        asig_familiar: asigFamiliar,
        gratificacion: grati,
        gratif_trunca: gratiTruncas,
        vacaciones: vacac,
        vac_truncas: vacTruncas,
        bonif_extraord: bonifExtraord,
        bonif_extraord_trunca: bonifExtraordTrunc,
        feriado: feriados,
        horas_extras: horasExtras,
        total_bruto: totalBruto
      };

      // Construir detalle de aportes y descuentos
      const tipoPension = remuneracion.tipo_pension?.toUpperCase() ?? '';
      const detalleAportesDescuentos: DetalleAportesDescuentos = {
        essalud: decimalToNumber(remuneracion.essalud),
        onp_snp: tipoPension === 'SNP' || tipoPension === 'ONP'
          ? decimalToNumber(remuneracion.afp)
          : 0,
        quinta_categoria: decimalToNumber(remuneracion.quinta_categoria),
        afp_spp: tipoPension.includes('SPP') || tipoPension.includes('AFP')
          ? decimalToNumber(remuneracion.afp_total)
          : 0,
        dscto_judicial: decimalToNumber(remuneracion.dscto_judicial),
        inasistencias: decimalToNumber(remuneracion.descto_inasist),
        prestamos: decimalToNumber(remuneracion.prestamos),
        tardanzas: decimalToNumber(remuneracion.tardanzas),
        reintegros: decimalToNumber(remuneracion.reintegros),
        reintegros_bonificacion: decimalToNumber(remuneracion.reintegros_bonificacion)
      };

      // Construir totales
      const totalDscto = decimalToNumber(remuneracion.total_dscto);
      const totales: TotalesBoleta = {
        total_aportes: decimalToNumber(remuneracion.total_aportes),
        total_descuentos: totalDscto,
        neto_a_recibir: Math.max(0, totalBruto - totalDscto)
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
