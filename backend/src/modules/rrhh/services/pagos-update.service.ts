import { PrismaClient } from '@prisma/client';
import type { PlanillaExcelActualizacion, ResultadoActualizacionPlanilla } from '../types/pagos.types';
import { AfpTasasService } from './afp-tasas.service';

const prisma = new PrismaClient();

/**
 * Helper function to remove undefined values from an object
 * This is necessary because exactOptionalPropertyTypes: true doesn't allow explicit undefined
 */
function removeUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => value !== undefined)
  ) as Partial<T>;
}

export class PagosUpdateService {
  private static round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  private static normalizarNumero(value: unknown): number {
    const numero = Number(value);
    return Number.isFinite(numero) ? numero : 0;
  }

  private static calcularMontoAfp(params: {
    sueldoBase: number;
    asigFamiliar: number;
    feriados: number;
    horasExtras: number;
    vacaciones: number;
    vacacionesTruncas: number;
    afpTotalManual?: number;
    fpManual?: number;
    seguroManual?: number;
    comisionRemuneracionManual?: number;
    comisionMixtaManual?: number;
  }): { afpTotal: number; fp: number; seguro: number; comisRemun: number; comisMixta: number } {
    const basePrevisional = Math.max(
      0,
      params.sueldoBase +
        params.asigFamiliar +
        params.feriados +
        params.horasExtras +
        params.vacaciones +
        params.vacacionesTruncas
    );

    const fp = params.fpManual ?? 0;
    const seguro = params.seguroManual ?? 0;
    const comisRemun = params.comisionRemuneracionManual ?? 0;
    const comisMixta = params.comisionMixtaManual ?? 0;

    const sumaComponentes = this.round2(fp + seguro + comisRemun + comisMixta);
    const afpTotal = params.afpTotalManual ?? sumaComponentes;

    return {
      afpTotal: this.round2(Math.min(Math.max(0, afpTotal), Math.max(basePrevisional, afpTotal))),
      fp: this.round2(fp),
      seguro: this.round2(seguro),
      comisRemun: this.round2(comisRemun),
      comisMixta: this.round2(comisMixta),
    };
  }

  private static async recalcularRemuneracionActualizada(remuneracion: {
    empleado_id?: number;
    dni?: string;
    mes: number;
    anio: number;
    total_dias: unknown;
    sueldo_base: unknown;
    asig_familiar: unknown;
    feriados: unknown;
    horas_extras: unknown;
    grati: unknown;
    grati_truncas: unknown;
    vacac: unknown;
    vacac_truncas: unknown;
    bonific_extraord_remun: unknown;
    bonific_extraord_trunca: unknown;
    quinta_categoria: unknown;
    dscto_judicial: unknown;
    descto_inasist: unknown;
    prestamos: unknown;
    tardanzas: unknown;
    reintegros: unknown;
    fp: unknown;
    seguro: unknown;
    comis_remun: unknown;
    comis_mixta: unknown;
    afp_total: unknown;
    tipo_pension: string | null;
    descuento_dias: unknown;
    bono_vueltas: unknown;
    sueldo_real: unknown;
  }) {
    const totalDias = this.normalizarNumero(remuneracion.total_dias);
    const sueldoBase = this.normalizarNumero(remuneracion.sueldo_base);
    const asigFamiliar = this.normalizarNumero(remuneracion.asig_familiar);
    const feriados = this.normalizarNumero(remuneracion.feriados);
    const horasExtras = this.normalizarNumero(remuneracion.horas_extras);
    const grati = this.normalizarNumero(remuneracion.grati);
    const gratiTruncas = this.normalizarNumero(remuneracion.grati_truncas);
    const vacac = this.normalizarNumero(remuneracion.vacac);
    const vacacTruncas = this.normalizarNumero(remuneracion.vacac_truncas);
    const diasEfectivos = vacac > 0 ? 15 : totalDias;
    const quintaCategoria = this.normalizarNumero(remuneracion.quinta_categoria);
    const dsctoJudicial = this.normalizarNumero(remuneracion.dscto_judicial);
    const desctoInasist = this.normalizarNumero(remuneracion.descto_inasist);
    const prestamos = this.normalizarNumero(remuneracion.prestamos);
    const tardanzas = this.normalizarNumero(remuneracion.tardanzas);
    const reintegros = this.normalizarNumero(remuneracion.reintegros);
    const tipoPension = remuneracion.tipo_pension?.toUpperCase() ?? '';
    const descuentoDias = this.normalizarNumero(remuneracion.descuento_dias);
    const bonoVueltas = this.normalizarNumero(remuneracion.bono_vueltas);
    const sueldoRealManual = this.normalizarNumero(remuneracion.sueldo_real);

    const remunBasico = sueldoBase > 0
      ? (vacac > 0 ? this.round2(sueldoBase / 2) : this.round2((sueldoBase / 30) * Math.min(totalDias, 30)))
      : 0;

    const bonifExtraRemun = this.round2(grati * 0.09);
    const bonifExtraTrunca = this.round2(gratiTruncas * 0.09);
    const totalRemun = this.round2(
      remunBasico +
      asigFamiliar +
      feriados +
      horasExtras +
      grati +
      gratiTruncas +
      vacac +
      vacacTruncas +
      bonifExtraRemun +
      bonifExtraTrunca
    );
    const basePrevisional = Math.max(
      0,
      totalRemun - grati - gratiTruncas - bonifExtraRemun - bonifExtraTrunca
    );
    const fpManual = this.normalizarNumero(remuneracion.fp);
    const seguroManual = this.normalizarNumero(remuneracion.seguro);
    const comisRemunManual = this.normalizarNumero(remuneracion.comis_remun);
    const comisMixtaManual = this.normalizarNumero(remuneracion.comis_mixta);

    let afpTotal = 0;
    let fp = 0;
    let seguro = 0;
    let comisRemun = 0;
    let comisMixta = 0;

    if (tipoPension.includes('SNP') || tipoPension.includes('ONP')) {
      afpTotal = this.normalizarNumero(remuneracion.afp_total || remuneracion.fp);
    } else {
      const fondoPension = remuneracion.dni
        ? await prisma.fondosPension.findUnique({ where: { empleado_id: remuneracion.empleado_id ?? -1 } }).catch(() => null)
        : null;
      const afpNombre = fondoPension?.afp_nombre?.toUpperCase() ?? null;
      const tasas = await AfpTasasService.obtenerTasasPorMes(remuneracion.mes, remuneracion.anio);
      const totalManual = this.round2(fpManual + seguroManual + comisRemunManual + comisMixtaManual);
      const tasaCoincidente = afpNombre
        ? tasas.find((tasa) => tasa.afp_nombre.toUpperCase() === afpNombre) ?? null
        : tasas.find((tasa) => {
            const totalFlujo = this.round2(Number(tasa.fp) + Number(tasa.seguro) + Number(tasa.comision_ra));
            const totalMixto = this.round2(Number(tasa.fp) + Number(tasa.seguro) + Number(tasa.comision_mixta));
            const diferenciaFlujo = Math.abs(totalFlujo - totalManual / basePrevisional);
            const diferenciaMixto = Math.abs(totalMixto - totalManual / basePrevisional);
            return diferenciaFlujo < 0.05 || diferenciaMixto < 0.05;
          }) ?? null;

      if (tasaCoincidente) {
        const tasaFp = Number(tasaCoincidente.fp);
        const tasaSeguro = Number(tasaCoincidente.seguro);
        const tasaComisRa = Number(tasaCoincidente.comision_ra);
        const tasaComisMixta = Number(tasaCoincidente.comision_mixta);
        fp = this.round2(basePrevisional * tasaFp);
        seguro = this.round2(basePrevisional * tasaSeguro);
        comisRemun = this.round2(basePrevisional * tasaComisRa);
        comisMixta = this.round2(basePrevisional * tasaComisMixta);
        afpTotal = this.round2(basePrevisional * (tasaFp + tasaSeguro + tasaComisRa + tasaComisMixta));
      } else {
        const fpRate = fpManual > 0 && sueldoBase > 0 ? fpManual / sueldoBase : 0;
        const seguroRate = seguroManual > 0 && sueldoBase > 0 ? seguroManual / sueldoBase : 0;
        const comisRemunRate = comisRemunManual > 0 && sueldoBase > 0 ? comisRemunManual / sueldoBase : 0;
        const comisMixtaRate = comisMixtaManual > 0 && sueldoBase > 0 ? comisMixtaManual / sueldoBase : 0;

        fp = this.round2(basePrevisional * fpRate);
        seguro = this.round2(basePrevisional * seguroRate);
        comisRemun = this.round2(basePrevisional * comisRemunRate);
        comisMixta = this.round2(basePrevisional * comisMixtaRate);
        afpTotal = this.round2(basePrevisional * (fpRate + seguroRate + comisRemunRate + comisMixtaRate));
      }

    }

    const afp = tipoPension.includes('SNP') || tipoPension.includes('ONP')
      ? afpTotal
      : afpTotal;

    const totalDscto = this.round2(
      quintaCategoria +
      afpTotal +
      dsctoJudicial +
      desctoInasist +
      prestamos +
      tardanzas +
      reintegros
    );

    const netoPagar = this.round2(totalRemun - totalDscto);
    const essalud = this.round2(basePrevisional * 0.09);
    const totalAportes = essalud;
    const sueldoReal = sueldoRealManual > 0
      ? this.round2(sueldoRealManual)
      : this.round2(sueldoBase - descuentoDias + bonoVueltas);

    return {
      total_dias: Math.max(0, Math.round(diasEfectivos)),
      remun_basico: remunBasico,
      bonific_extraord_remun: bonifExtraRemun,
      bonific_extraord_trunca: bonifExtraTrunca,
      total_remun: totalRemun,
      afp,
      fp,
      seguro,
      comis_remun: comisRemun,
      comis_mixta: comisMixta,
      afp_total: afpTotal,
      total_dscto: totalDscto,
      neto_pagar: netoPagar,
      essalud: essalud,
      total_aportes: totalAportes,
      sueldo_real: sueldoReal,
      descuento_dias: this.round2(descuentoDias),
      bono_vueltas: this.round2(bonoVueltas),
    };
  }
  
  static async actualizarDesdePlanilla(
    registros: PlanillaExcelActualizacion[]
  ): Promise<ResultadoActualizacionPlanilla> {
    const errores: string[] = [];
    const advertencias: string[] = [];
    let actualizados = 0;

    if (registros.length === 0) {
      return {
        success: false,
        mes: 0,
        anio: 0,
        total_filas: 0,
        actualizados: 0,
        errores: ['No hay registros para actualizar'],
        advertencias: []
      };
    }

    const mes = registros[0]!.mes;
    const anio = registros[0]!.anio;

    try {
      for (const registro of registros) {
        try {
          const empleado = await prisma.empleado.findUnique({
            where: { dni: registro.dni }
          });

          if (!empleado) {
            errores.push(`DNI ${registro.dni}: Empleado no encontrado en base de datos`);
            continue;
          }

          const remuneracionExistente = await prisma.remuneracionMensual.findUnique({
            where: {
              dni_mes_anio: {
                dni: registro.dni,
                mes: registro.mes,
                anio: registro.anio,
              }
            }
          });

          if (!remuneracionExistente) {
            errores.push(`DNI ${registro.dni}: No existe remuneracion_mensual para ${registro.mes}/${registro.anio}`);
            continue;
          }

          const remuneracionActualizada = {
            ...remuneracionExistente,
            total_dias: registro.campos_actualizables.total_dias ?? remuneracionExistente.total_dias,
            feriados: registro.campos_actualizables.feriados ?? remuneracionExistente.feriados,
            horas_extras: registro.campos_actualizables.horas_extras ?? remuneracionExistente.horas_extras,
            grati: registro.campos_actualizables.gratificacion ?? remuneracionExistente.grati,
            grati_truncas: registro.campos_actualizables.gratificacion_trunca ?? remuneracionExistente.grati_truncas,
            vacac: registro.campos_actualizables.vacaciones ?? remuneracionExistente.vacac,
            vacac_truncas: registro.campos_actualizables.vacaciones_truncas ?? remuneracionExistente.vacac_truncas,
            quinta_categoria: registro.campos_actualizables.quinta_categoria ?? remuneracionExistente.quinta_categoria,
            dscto_judicial: registro.campos_actualizables.descuento_judicial ?? remuneracionExistente.dscto_judicial,
            descto_inasist: registro.campos_actualizables.descuento_inasistencias ?? remuneracionExistente.descto_inasist,
            prestamos: registro.campos_actualizables.prestamos ?? remuneracionExistente.prestamos,
            tardanzas: registro.campos_actualizables.tardanzas ?? remuneracionExistente.tardanzas,
            sueldo_base: registro.campos_actualizables.sueldo_base ?? remuneracionExistente.sueldo_base,
            afp_total: registro.campos_actualizables.afp_total ?? remuneracionExistente.afp_total,
            fp: registro.campos_actualizables.fp ?? remuneracionExistente.fp,
            seguro: registro.campos_actualizables.seguro ?? remuneracionExistente.seguro,
            comis_remun: registro.campos_actualizables.comision_remuneracion ?? remuneracionExistente.comis_remun,
            comis_mixta: registro.campos_actualizables.comision_mixta ?? remuneracionExistente.comis_mixta,
            descuento_dias: registro.campos_actualizables.descuento_dias ?? remuneracionExistente.descuento_dias,
            bono_vueltas: registro.campos_actualizables.bono_vueltas ?? remuneracionExistente.bono_vueltas,
            sueldo_real: registro.campos_actualizables.sueldo_real ?? remuneracionExistente.sueldo_real,
          };

          const recalculo = await this.recalcularRemuneracionActualizada({
            ...remuneracionActualizada,
            empleado_id: empleado.id,
            dni: registro.dni,
            mes: registro.mes,
            anio: registro.anio,
          });

          await prisma.remuneracionMensual.update({
            where: {
              dni_mes_anio: {
                dni: registro.dni,
                mes: registro.mes,
                anio: registro.anio,
              }
            },
            data: removeUndefined({
              empleado_id: empleado.id,
              total_dias: recalculo.total_dias,
              sueldo_base: remuneracionActualizada.sueldo_base,
              feriados: remuneracionActualizada.feriados,
              horas_extras: remuneracionActualizada.horas_extras,
              grati: remuneracionActualizada.grati,
              grati_truncas: remuneracionActualizada.grati_truncas,
              vacac: remuneracionActualizada.vacac,
              vacac_truncas: remuneracionActualizada.vacac_truncas,
              quinta_categoria: remuneracionActualizada.quinta_categoria,
              dscto_judicial: remuneracionActualizada.dscto_judicial,
              descto_inasist: remuneracionActualizada.descto_inasist,
              prestamos: remuneracionActualizada.prestamos,
              tardanzas: remuneracionActualizada.tardanzas,
              remun_basico: recalculo.remun_basico,
              bonific_extraord_remun: recalculo.bonific_extraord_remun,
              bonific_extraord_trunca: recalculo.bonific_extraord_trunca,
              total_remun: recalculo.total_remun,
              afp: recalculo.afp,
              fp: recalculo.fp,
              seguro: recalculo.seguro,
              comis_remun: recalculo.comis_remun,
              comis_mixta: recalculo.comis_mixta,
              afp_total: recalculo.afp_total,
              total_dscto: recalculo.total_dscto,
              neto_pagar: recalculo.neto_pagar,
              essalud: recalculo.essalud,
              total_aportes: recalculo.total_aportes,
              sueldo_real: recalculo.sueldo_real,
              descuento_dias: recalculo.descuento_dias,
              bono_vueltas: recalculo.bono_vueltas,
            })
          });

          actualizados++;
        } catch (error) {
          errores.push(`DNI ${registro.dni}: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
      }

      return {
        success: actualizados > 0,
        mes,
        anio,
        total_filas: registros.length,
        actualizados,
        errores,
        advertencias
      };

    } catch (error) {
      console.error('Error en actualizacion masiva de planilla:', error);
      return {
        success: false,
        mes,
        anio,
        total_filas: registros.length,
        actualizados,
        errores: [`Error critico: ${error instanceof Error ? error.message : 'Error desconocido'}`, ...errores],
        advertencias
      };
    }
  }
}
