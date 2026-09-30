import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import type { QuintaCategoriaData, QuintaCategoriaSimulatorMonth, QuintaCategoriaSimulatorResponse, TramoImpuesto } from '../types/quinta-categoria.types';

const DEFAULT_UIT = 5500;
const DEFAULT_TRAMOS: TramoImpuesto[] = [
  { desde_uit: 0,  hasta_uit: 5,    tasa: 0.08 },
  { desde_uit: 5,  hasta_uit: 20,   tasa: 0.14 },
  { desde_uit: 20, hasta_uit: 35,   tasa: 0.17 },
  { desde_uit: 35, hasta_uit: 45,   tasa: 0.20 },
  { desde_uit: 45, hasta_uit: null, tasa: 0.30 },
];

export interface QuintaCategoriaParams {
  dni_empleado: string;
  mes_calculo: number;
  anio: number;
  sueldo_base_mensual: number;
  fecha_inicio_laboral: string;
  aplica_bono_hr: boolean;
  monto_bono_hr: number;
}

export class QuintaCategoriaService {
  static async simular(params: {
    anio: number;
    sueldo_basico: number;
    asignacion_familiar: number;
    fecha_inicio_laboral: string;
    aplica_bono_hr: boolean;
    monto_bono_hr: number;
    monto_utilidades: number;
    fecha_pago_utilidades?: string;
  }): Promise<QuintaCategoriaSimulatorResponse> {
    const {
      anio,
      sueldo_basico,
      asignacion_familiar,
      fecha_inicio_laboral,
      aplica_bono_hr,
      monto_bono_hr,
      monto_utilidades,
      fecha_pago_utilidades,
    } = params;

    const fechaInicio = new Date(fecha_inicio_laboral);
    const { valor_uit, tramos_quinta } = await this.fetchParametros(anio);
    const sueldoBaseMensual = round2(sueldo_basico + asignacion_familiar);
    const meses: QuintaCategoriaSimulatorMonth[] = [];

    const mesesSemestre1 = contarMesesCompletos(fechaInicio, anio, 1, 6);
    const mesesSemestre2 = contarMesesCompletos(fechaInicio, anio, 7, 12);
    const gratiJulio = round2((sueldoBaseMensual / 6) * mesesSemestre1);
    const gratiDiciembre = round2((sueldoBaseMensual / 6) * mesesSemestre2);
    const gratiTotal = round2(gratiJulio * 1.09 + gratiDiciembre * 1.09);
    const ingresoAnual = round2(sueldoBaseMensual * 12);
    const ingresoAnualProyectado = round2(ingresoAnual + gratiTotal);
    const rentaNetaImponible = Math.max(0, round2(ingresoAnualProyectado - 7 * valor_uit));
    const impuestoAnualProyectado = rentaNetaImponible > 0
      ? calcularImpuestoAnual(rentaNetaImponible, tramos_quinta, valor_uit)
      : 0;
    const retencionMensualPromedio = impuestoAnualProyectado > 0 ? round2(impuestoAnualProyectado / 12) : 0;

    for (let mes = 1; mes <= 12; mes++) {
      const remuneracionesPrevias = round2(sueldoBaseMensual * (mes - 1));
      const proyeccionRestoAnio = round2(sueldoBaseMensual * (12 - mes));
      const retencionesPrevias = round2(retencionMensualPromedio * (mes - 1));

      meses.push({
        mes,
        nombre_mes: MESES_ES[mes - 1]!,
        sueldo_base_mensual: sueldoBaseMensual,
        bono_mes_actual: aplica_bono_hr ? monto_bono_hr : 0,
        utilidades_aplicadas: monto_utilidades,
        remuneraciones_previas: remuneracionesPrevias,
        proyeccion_resto_anio: proyeccionRestoAnio,
        gratificaciones_proyectadas: gratiTotal,
        ingreso_anual_proyectado: ingresoAnualProyectado,
        renta_neta_imponible: rentaNetaImponible,
        impuesto_anual_proyectado: impuestoAnualProyectado,
        retenciones_previas: retencionesPrevias,
        retencion_mes_actual: retencionMensualPromedio,
      });
    }

    return {
      anio,
      uit_utilizada: valor_uit,
      total_retencion_anual_proyectada: round2(meses.reduce((sum, item) => sum + item.retencion_mes_actual, 0)),
      meses,
    };
  }

  static async calcular(params: QuintaCategoriaParams): Promise<QuintaCategoriaData> {
    const { dni_empleado, mes_calculo, anio, sueldo_base_mensual, fecha_inicio_laboral } = params;

    const parts = fecha_inicio_laboral.split('-');
    const fechaInicio = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));

    const [{ valor_uit, tramos_quinta }, { remuneraciones_previas, retenciones_previas }] = await Promise.all([
      this.fetchParametros(anio),
      this.fetchHistorico(dni_empleado, anio, mes_calculo, sueldo_base_mensual, fechaInicio),
    ]);

    const meses_semestre1 = contarMesesCompletos(fechaInicio, anio, 1, 6);
    const meses_semestre2 = contarMesesCompletos(fechaInicio, anio, 7, 12);
    const grati_julio     = round2((sueldo_base_mensual / 6) * meses_semestre1);
    const grati_diciembre = round2((sueldo_base_mensual / 6) * meses_semestre2);
    const grati_total     = round2(grati_julio * 1.09 + grati_diciembre * 1.09);

    // Ingresos reales acumulados + proyección de meses restantes (incluye el mes actual)
    const meses_restantes = 13 - mes_calculo;
    const ingreso_anual_proyectado = round2(remuneraciones_previas + sueldo_base_mensual * meses_restantes + grati_total);
    const renta_neta = round2(ingreso_anual_proyectado - 7 * valor_uit);

    if (renta_neta <= 0) {
      return {
        dni: dni_empleado,
        mes_calculo,
        anio,
        uit_utilizada: valor_uit,
        ingreso_anual_proyectado,
        renta_neta_imponible: 0,
        impuesto_anual_proyectado: 0,
        retenciones_previas,
        retencion_mes_actual: 0,
      };
    }

    const impuesto_anual_proyectado = calcularImpuestoAnual(renta_neta, tramos_quinta, valor_uit);

    const retencion_mes_actual = calcularRetencionMes(
      mes_calculo,
      impuesto_anual_proyectado,
      retenciones_previas
    );

    return {
      dni: dni_empleado,
      mes_calculo,
      anio,
      uit_utilizada: valor_uit,
      ingreso_anual_proyectado,
      renta_neta_imponible: renta_neta,
      impuesto_anual_proyectado,
      retenciones_previas,
      retencion_mes_actual,
    };
  }

  static async getConfig(
    anio: number
  ): Promise<{ valor_uit: number; tramos_quinta: TramoImpuesto[] }> {
    return this.fetchParametros(anio);
  }

  static async actualizarConfig(params: {
    anio: number;
    valor_uit: number;
    tramos_quinta: TramoImpuesto[];
  }): Promise<{ mensaje: string }> {
    const { anio, valor_uit, tramos_quinta } = params;
    const fechaAnio = new Date(anio, 0, 1);

    const config = await prisma.payrollConfig.findFirst({
      where: {
        vigente_desde: { lte: fechaAnio },
        OR: [{ vigente_hasta: null }, { vigente_hasta: { gte: fechaAnio } }],
      },
      orderBy: { vigente_desde: 'desc' },
    });

    if (config) {
      const raw = (config.tasas_legales ?? {}) as Record<string, unknown>;
      const merged = { ...raw, valor_uit, tramos_quinta } as unknown as Prisma.InputJsonValue;
      await prisma.payrollConfig.update({
        where: { id: config.id },
        data: { tasas_legales: merged },
      });
    } else {
      const payload = { valor_uit, tramos_quinta } as unknown as Prisma.InputJsonValue;
      await prisma.payrollConfig.create({
        data: {
          nombre: `Config Fiscal ${anio}`,
          tasas_legales: payload,
          vigente_desde: fechaAnio,
          vigente_hasta: null,
        },
      });
    }

    return {
      mensaje: `Parámetros de 5ta categoría actualizados para ${anio}. UIT: S/. ${valor_uit.toLocaleString('es-PE')}`,
    };
  }

  /**
   * Obtiene el historial de remuneraciones y retenciones de meses anteriores.
   *
   * Regla de fallback: si un mes tiene remun_basico = 0 (sin tareo procesado),
   * se asume que el empleado percibió sueldo_base_mensual (sueldo + asig. familiar).
   * Esto garantiza que la proyección de 5ta categoría sea correcta incluso cuando
   * los tareos de meses anteriores no han sido procesados.
   *
   * Si el mes es anterior a la fecha de ingreso del empleado, no se cuenta.
   */
  /**
   * Busca utilidades PAGADAS para este empleado en el año dado.
   * Se incluyen en la proyección anual de todos los meses del año,
   * sin importar el mes de pago específico.
   */
  private static async fetchUtilidades(
    dni: string,
    anio: number,
    mesCalculo: number
  ): Promise<number> {
    const periodo = await prisma.utilidadesPeriodo.findFirst({
      where: {
        anio_pago: anio,
        estado: 'PAGADO',
      },
      include: {
        detalle: {
          where: { dni },
          select: { monto: true },
        },
      },
    });

    if (!periodo) return 0;
    if (periodo.anio_pago === anio && periodo.mes_pago > mesCalculo) return 0;

    return periodo?.detalle[0] ? Number(periodo.detalle[0].monto) : 0;
  }

  /**
   * Obtiene el historial de remuneraciones y retenciones de meses anteriores.
   *
   * Regla de fallback: si un mes tiene remun_basico = 0 (sin tareo procesado),
   * se asume que el empleado percibió sueldo_base_mensual (sueldo + asig. familiar).
   * Esto garantiza que la proyección de 5ta categoría sea correcta incluso cuando
   * los tareos de meses anteriores no han sido procesados.
   *
   * Si el mes es anterior a la fecha de ingreso del empleado, no se cuenta.
   * Las utilidades NO se incluyen aquí — se suman en calcular() directamente.
   */
  private static async fetchHistorico(
    dni: string,
    anio: number,
    mes_calculo: number,
    sueldo_base_mensual: number,
    fecha_inicio: Date
  ): Promise<{ remuneraciones_previas: number; retenciones_previas: number; grati_sem1_embebida: boolean }> {
    if (mes_calculo <= 1) {
      return { remuneraciones_previas: 0, retenciones_previas: 0, grati_sem1_embebida: false };
    }

    const registros = await prisma.remuneracionMensual.findMany({
      where: { dni, anio, mes: { lt: mes_calculo } },
      select: {
        mes: true,
        total_remun: true,
        remun_basico: true,
        quinta_categoria: true,
        grati: true,
        grati_truncas: true,
        bonific_extraord_remun: true,
        bonific_extraord_trunca: true,
      },
    });

    const registrosPorMes = new Map(registros.map(r => [r.mes, r]));

    let remuneraciones_previas = 0;
    let retenciones_previas = 0;

    for (let m = 1; m < mes_calculo; m++) {
      const ultimoDiaMes = new Date(anio, m, 0);
      if (fecha_inicio > ultimoDiaMes) continue;

      const registro = registrosPorMes.get(m);

      const totalRemunHistorico = Number(registro?.total_remun ?? 0);

      if (registro && totalRemunHistorico > 0) {
        // Excluir gratificaciones del histórico — se proyectan por separado para evitar doble conteo.
        const gratiHistorico =
          Number(registro.grati ?? 0) +
          Number(registro.grati_truncas ?? 0) +
          Number(registro.bonific_extraord_remun ?? 0) +
          Number(registro.bonific_extraord_trunca ?? 0);
        remuneraciones_previas += totalRemunHistorico - gratiHistorico;
      } else {
        remuneraciones_previas += sueldo_base_mensual;
      }

      retenciones_previas += Number(registro?.quinta_categoria ?? 0);
    }

    const julioRecord = registrosPorMes.get(7);
    const grati_sem1_embebida =
      mes_calculo > 7 &&
      julioRecord !== undefined &&
      Number(julioRecord.grati ?? 0) === 0 &&
      Number(julioRecord.total_remun ?? 0) > sueldo_base_mensual;

    return { remuneraciones_previas, retenciones_previas, grati_sem1_embebida };
  }

  private static async fetchParametros(
    anio: number
  ): Promise<{ valor_uit: number; tramos_quinta: TramoImpuesto[] }> {
    const fechaAnio = new Date(anio, 0, 1);

    const config = await prisma.payrollConfig.findFirst({
      where: {
        vigente_desde: { lte: fechaAnio },
        OR: [{ vigente_hasta: null }, { vigente_hasta: { gte: fechaAnio } }],
      },
      orderBy: { vigente_desde: 'desc' },
    });

    if (!config) {
      return { valor_uit: DEFAULT_UIT, tramos_quinta: DEFAULT_TRAMOS };
    }

    const raw = (config.tasas_legales ?? {}) as Record<string, unknown>;
    const valor_uit    = typeof raw.valor_uit === 'number' ? raw.valor_uit : DEFAULT_UIT;
    const tramos_quinta = Array.isArray(raw.tramos_quinta)
      ? (raw.tramos_quinta as TramoImpuesto[])
      : DEFAULT_TRAMOS;

    return { valor_uit, tramos_quinta };
  }
}

const MESES_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

// ---------------------------------------------------------------------------
// Helpers puros (sin efectos secundarios)
// ---------------------------------------------------------------------------

/**
 * Cuenta los meses completos que un empleado trabajó entre mesInicio y mesFin
 * del año dado, considerando su fecha de ingreso.
 * Regla: un mes cuenta si el empleado ingresó antes del día 16 de ese mes.
 */
function contarMesesCompletos(
  fechaInicio: Date,
  anio: number,
  mesInicio: number,
  mesFin: number
): number {
  let count = 0;
  for (let mes = mesInicio; mes <= mesFin; mes++) {
    const primerDia  = new Date(anio, mes - 1, 1);
    const ultimoDia  = new Date(anio, mes, 0);

    if (fechaInicio > ultimoDia) continue;           // aún no empezaba ese mes
    if (fechaInicio <= primerDia) { count++; continue; } // mes completo
    if (fechaInicio.getDate() <= 15) count++;        // ingresó antes del 16
  }
  return count;
}

/**
 * Aplica la escala progresiva de tramos SUNAT a la renta neta.
 */
function calcularImpuestoAnual(
  rentaNeta: number,
  tramos: TramoImpuesto[],
  valorUit: number
): number {
  let impuesto = 0;
  for (const tramo of tramos) {
    const desdeAbs = tramo.desde_uit * valorUit;
    const hastaAbs = tramo.hasta_uit !== null ? tramo.hasta_uit * valorUit : Infinity;

    if (rentaNeta <= desdeAbs) break;

    impuesto += (Math.min(rentaNeta, hastaAbs) - desdeAbs) * tramo.tasa;
  }
  return round2(impuesto);
}

/**
 * Aplica el divisor SUNAT según el mes de cálculo para obtener la retención
 * del mes actual.
 *
 * Mes 1-3  → impuesto_anual / 12
 * Mes 4    → saldo / 9
 * Mes 5-7  → saldo / 8
 * Mes 8    → saldo / 5
 * Mes 9-11 → saldo / 4
 * Mes 12   → saldo (sin divisor)
 */
function calcularRetencionMes(
  mes: number,
  impuestoAnual: number,
  retencionesPrevias: number
): number {
  const saldo = impuestoAnual - retencionesPrevias;

  if (mes <= 3) return round2(impuestoAnual / 12);
  if (mes === 4) return round2(saldo / 9);
  if (mes <= 7) return round2(saldo / 8);
  if (mes === 8) return round2(saldo / 5);
  if (mes <= 11) return round2(saldo / 4);
  return round2(saldo);
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
