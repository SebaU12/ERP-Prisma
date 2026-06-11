import { PrismaClient, type Empleado, type FondosPension, type InformacionBancaria, type InformacionLaboral, type RemuneracionMensual, type Salario } from '@prisma/client';
import type { PagosGenerarParams, PagosGenerarResultado, PagosIncidencia, PagosModoProceso } from '../types/pagos.types';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

type EmpleadoConInfo = Empleado & {
  informacion_laboral: InformacionLaboral | null;
  fondos_pension: FondosPension | null;
  informacion_bancaria: InformacionBancaria | null;
};

type TasasLegales = {
  snp_onp?: number;
  essalud?: number;
  bonificacion_gratificacion?: number;
};

export class PagosService {
  static async generarRemuneracionMensual(params: PagosGenerarParams): Promise<PagosGenerarResultado> {
    const { mes, anio, empleado_id } = params;

    const mesPadded = mes.toString().padStart(2, '0');
    const mesAnio = `${anio}-${mesPadded}`;
    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);

    const empleadosIncluidos = await this.obtenerEmpleadosIncluidos(inicioMes, finMes, empleado_id);

    if (empleado_id && empleadosIncluidos.length === 0) {
      return {
        mes,
        anio,
        modo: 'ACTUALIZACION',
        empleados_incluidos: 0,
        registros_creados: 0,
        registros_actualizados: 0,
        registros_omitidos: 0,
        total_dias_actualizados: 0,
        incidencias: [],
        mensaje: `El empleado ${empleado_id} no cumple las reglas de inclusion para ${mesAnio}.`
      };
    }

    const existing = await prisma.remuneracionMensual.findMany({
      where: {
        mes,
        anio,
        ...(empleado_id ? { empleado_id } : {})
      }
    });

    const { registrosCreados } = await this.crearPlantillasFaltantes(
      empleadosIncluidos,
      existing,
      mes,
      anio,
      finMes
    );

    const { actualizados, omitidos, totalDias, incidencias } = await this.calcularYActualizar(
      empleadosIncluidos,
      mes,
      anio,
      finMes,
      mesAnio
    );

    const modo: PagosModoProceso = existing.length === 0 ? 'CREACION' : 'ACTUALIZACION';

    return {
      mes,
      anio,
      modo,
      empleados_incluidos: empleadosIncluidos.length,
      registros_creados: registrosCreados,
      registros_actualizados: actualizados,
      registros_omitidos: omitidos,
      total_dias_actualizados: totalDias,
      incidencias,
      mensaje: `Calculo de planilla completado para ${mesAnio}.`
    };
  }

  private static async obtenerEmpleadosIncluidos(
    inicioMes: Date,
    finMes: Date,
    empleado_id?: number
  ): Promise<EmpleadoConInfo[]> {
    return prisma.empleado.findMany({
      where: {
        ...(empleado_id ? { id: empleado_id } : {}),
        informacion_laboral: {
          OR: [
            { estado: 'ACTIVO' },
            { fecha_ceses: null },
            { fecha_ceses: { gte: inicioMes, lte: finMes } }
          ]
        }
      },
      include: {
        informacion_laboral: true,
        fondos_pension: true,
        informacion_bancaria: true
      },
      orderBy: {
        apellido_paterno: 'asc'
      }
    });
  }

  private static async crearPlantillasFaltantes(
    empleados: EmpleadoConInfo[],
    existing: RemuneracionMensual[],
    mes: number,
    anio: number,
    fechaPago: Date
  ): Promise<{ registrosCreados: number }> {
    if (empleados.length === 0) {
      return { registrosCreados: 0 };
    }

    const existentesPorDni = new Set(existing.map((registro) => registro.dni));
    const faltantes = empleados.filter((empleado) => !existentesPorDni.has(empleado.dni));

    if (faltantes.length === 0) {
      return { registrosCreados: 0 };
    }

    const data = faltantes.map((empleado) => ({
      empleado_id: empleado.id,
      dni: empleado.dni,
      apellido_paterno: empleado.apellido_paterno,
      apellido_materno: empleado.apellido_materno,
      nombres: empleado.nombres,
      apellidos_nombres: this.formatearNombreCompleto(empleado),
      tipo_pension: empleado.fondos_pension?.tipo_pension ?? null,
      fecha_pago: fechaPago,
      mes,
      anio
    }));

    const result = await prisma.remuneracionMensual.createMany({
      data,
      skipDuplicates: true
    });

    return { registrosCreados: result.count };
  }

  private static async calcularYActualizar(
    empleados: EmpleadoConInfo[],
    mes: number,
    anio: number,
    fechaPago: Date,
    mesAnio: string
  ): Promise<{ actualizados: number; omitidos: number; totalDias: number; incidencias: PagosIncidencia[] }> {
    if (empleados.length === 0) {
      return { actualizados: 0, omitidos: 0, totalDias: 0, incidencias: [] };
    }

    const empleadoIds = empleados.map((empleado) => empleado.id);
    const dnis = empleados.map((empleado) => empleado.dni);

    const [configVigente, salarios, movimientos, tareoEmpleados] = await Promise.all([
      this.obtenerConfigVigente(fechaPago),
      this.obtenerSalariosVigentes(empleadoIds, fechaPago),
      prisma.movimientoPlanilla.findMany({
        where: { mes, anio, empleado_id: { in: empleadoIds } }
      }),
      prisma.tareoEmpleado.findMany({
        where: {
          dni: { in: dnis },
          tareo: { mes_anio: mesAnio }
        },
        select: {
          dni: true,
          dias_trabajados: true,      // marca '1' — día normal trabajado
          dias_doble_turno: true,     // marca '2' — doble turno (cuenta extra)
          dias_descanso_medico: true, // marca 'DM' — descanso médico (cuenta)
          dias_descanso_laboral: true,// marca 'D'  — descanso laboral (cuenta)
          dias_vacaciones: true,      // marca 'VA' — vacaciones (cuenta)
          dias_cesado: true,          // marca 'C'  — días como cesado en el mes (cuenta)
          dias_licencia_paternidad: true // marca 'LP' — licencia paternidad (cuenta)
          // NO incluidos: dias_faltas (F), dias_permisos (P),
          // dias_licencia_sin_goce (LSGH), dias_suspension (S)
          // feriados_trabajados ya está contado dentro de dias_trabajados
        }
      })
    ]);

    const tasasLegales = this.leerTasasLegales(configVigente?.tasas_legales);

    const salariosPorEmpleado = new Map<number, Salario>();
    for (const salario of salarios) {
      if (!salariosPorEmpleado.has(salario.empleado_id)) {
        salariosPorEmpleado.set(salario.empleado_id, salario);
      }
    }

    const movimientosPorEmpleado = new Map<number, typeof movimientos[number]>();
    for (const movimiento of movimientos) {
      movimientosPorEmpleado.set(movimiento.empleado_id, movimiento);
    }

    const totalDiasPorDni = new Map<string, number>();
    for (const registro of tareoEmpleados) {
      // Días que cuentan para el pago: todo excepto F, P, LSGH y S
      const diasPago =
        (registro.dias_trabajados ?? 0) +
        (registro.dias_doble_turno ?? 0) +
        (registro.dias_descanso_medico ?? 0) +
        (registro.dias_descanso_laboral ?? 0) +
        (registro.dias_vacaciones ?? 0) +
        (registro.dias_cesado ?? 0) +
        (registro.dias_licencia_paternidad ?? 0);
      totalDiasPorDni.set(
        registro.dni,
        (totalDiasPorDni.get(registro.dni) ?? 0) + diasPago
      );
    }

    const afpNombres = empleados
      .map((empleado) => empleado.fondos_pension?.afp_nombre?.toUpperCase())
      .filter((nombre): nombre is string => Boolean(nombre));

    const afpTasas = await this.obtenerAfpTasas(afpNombres, fechaPago);
    const afpTasaPorNombre = new Map<string, typeof afpTasas[number]>();
    for (const tasa of afpTasas) {
      afpTasaPorNombre.set(tasa.afp_nombre.toUpperCase(), tasa);
    }

    const incidencias: PagosIncidencia[] = [];
    if (!configVigente) {
      incidencias.push({ mensaje: 'No existe configuracion payroll vigente para el periodo.' });
    }
    const totalDiasMes = this.obtenerDiasDelMes(anio, mes);

    const operaciones = empleados.map((empleado) => {
      const movimiento = movimientosPorEmpleado.get(empleado.id);
      const salario = salariosPorEmpleado.get(empleado.id);
      const totalDias = totalDiasPorDni.get(empleado.dni) ?? 0;

      if (!salario) {
        incidencias.push({
          empleado_id: empleado.id,
          dni: empleado.dni,
          mensaje: 'Sin salario vigente para el periodo.'
        });
      }

      const sueldoBasico = salario?.sueldo_basico ? Number(salario.sueldo_basico) : 0;
      const asigFamiliar = salario?.asignacion_familiar ? Number(salario.asignacion_familiar) : 0;

      const feriados = movimiento?.feriados ? Number(movimiento.feriados) : 0;
      const horasExtras = movimiento?.horas_extras ? Number(movimiento.horas_extras) : 0;
      const grati = movimiento?.grati ? Number(movimiento.grati) : 0;
      const gratiTruncas = movimiento?.grati_truncas ? Number(movimiento.grati_truncas) : 0;
      const vacac = movimiento?.vacac ? Number(movimiento.vacac) : 0;
      const vacacTruncas = movimiento?.vacac_truncas ? Number(movimiento.vacac_truncas) : 0;

      const bonifExtraRemun = this.round2(grati * tasasLegales.bonificacion_gratificacion);
      const bonifExtraTrunca = this.round2(gratiTruncas * tasasLegales.bonificacion_gratificacion);

      const remunBasico = sueldoBasico > 0
        ? this.round2((sueldoBasico / totalDiasMes) * totalDias)
        : 0;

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

      let basePrevisional = totalRemun - grati - gratiTruncas - bonifExtraRemun - bonifExtraTrunca;
      basePrevisional = Math.max(0, basePrevisional);

      const quintaCategoria = movimiento?.quinta_categoria ? Number(movimiento.quinta_categoria) : 0;
      const dsctoJudicial = movimiento?.dscto_judicial
        ? Number(movimiento.dscto_judicial)
        : (empleado.informacion_bancaria?.descuento_judicial ? Number(empleado.informacion_bancaria.descuento_judicial) : 0);
      const desctoInasist = movimiento?.descto_inasist
        ? Number(movimiento.descto_inasist)
        : (salario?.descuento_faltas ? Number(salario.descuento_faltas) : 0);
      const prestamos = movimiento?.prestamos
        ? Number(movimiento.prestamos)
        : (salario?.prestamos_empresa ? Number(salario.prestamos_empresa) : 0);
      const tardanzas = movimiento?.tardanzas
        ? Number(movimiento.tardanzas)
        : (salario?.descuento_tardanzas ? Number(salario.descuento_tardanzas) : 0);

      let afp = 0;
      let fp = 0;
      let seguro = 0;
      let comisRemun = 0;
      let comisMixta = 0;
      let afpTotal = 0;

      const tipoPension = empleado.fondos_pension?.tipo_pension?.toUpperCase() ?? '';
      const afpNombre = empleado.fondos_pension?.afp_nombre?.toUpperCase();

      if (tipoPension.includes('SNP') || tipoPension.includes('ONP')) {
        afpTotal = this.round2(basePrevisional * tasasLegales.snp_onp);
        afp = afpTotal;
      } else if (afpNombre) {
        const tasa = afpTasaPorNombre.get(afpNombre);
        if (!tasa) {
          incidencias.push({
            empleado_id: empleado.id,
            dni: empleado.dni,
            mensaje: `No se encontro tasa AFP vigente para ${afpNombre}.`
          });
        } else {
          fp = this.round2(basePrevisional * Number(tasa.fp));
          seguro = this.round2(basePrevisional * Number(tasa.seguro));
          comisRemun = this.round2(basePrevisional * Number(tasa.comision_ra));
          comisMixta = this.round2(basePrevisional * Number(tasa.comision_mixta));
          afpTotal = this.round2(fp + seguro + comisRemun + comisMixta);
          afp = afpTotal;
        }
      } else if (empleado.fondos_pension) {
        incidencias.push({
          empleado_id: empleado.id,
          dni: empleado.dni,
          mensaje: 'Pension registrada sin tipo/AFP.'
        });
      }

      const totalDscto = this.round2(
        quintaCategoria +
        afpTotal +
        dsctoJudicial +
        desctoInasist +
        prestamos +
        tardanzas
      );

      const netoPagar = this.round2(totalRemun - totalDscto);
      const essalud = this.round2(basePrevisional * tasasLegales.essalud);
      const totalAportes = this.round2(essalud);

      return prisma.remuneracionMensual.updateMany({
        where: { dni: empleado.dni, mes, anio },
        data: {
          empleado_id: empleado.id,
          apellido_paterno: empleado.apellido_paterno,
          apellido_materno: empleado.apellido_materno,
          nombres: empleado.nombres,
          apellidos_nombres: this.formatearNombreCompleto(empleado),
          tipo_pension: empleado.fondos_pension?.tipo_pension ?? null,
          fecha_pago: fechaPago,
          total_dias: totalDias,
          remun_basico: remunBasico,
          asig_familiar: asigFamiliar,
          feriados,
          horas_extras: horasExtras,
          grati,
          grati_truncas: gratiTruncas,
          vacac,
          vacac_truncas: vacacTruncas,
          bonific_extraord_remun: bonifExtraRemun,
          bonific_extraord_trunca: bonifExtraTrunca,
          total_remun: totalRemun,
          quinta_categoria: quintaCategoria,
          afp,
          fp,
          seguro,
          comis_remun: comisRemun,
          comis_mixta: comisMixta,
          afp_total: afpTotal,
          dscto_judicial: dsctoJudicial,
          descto_inasist: desctoInasist,
          prestamos,
          tardanzas,
          total_dscto: totalDscto,
          neto_pagar: netoPagar,
          essalud,
          total_aportes: totalAportes
        }
      });
    });

    const resultados = await prisma.$transaction(operaciones);
    const actualizados = resultados.reduce((acc, result) => acc + result.count, 0);

    const totalDiasActualizados = empleados.reduce((acc, empleado) => {
      return acc + (totalDiasPorDni.get(empleado.dni) ?? 0);
    }, 0);

    return {
      actualizados,
      omitidos: empleados.length - actualizados,
      totalDias: totalDiasActualizados,
      incidencias
    };
  }

  private static async obtenerConfigVigente(fecha: Date) {
    return prisma.payrollConfig.findFirst({
      where: {
        vigente_desde: { lte: fecha },
        OR: [{ vigente_hasta: null }, { vigente_hasta: { gte: fecha } }]
      },
      orderBy: { vigente_desde: 'desc' }
    });
  }

  private static leerTasasLegales(tasas: unknown): Required<TasasLegales> {
    const parsed = (tasas ?? {}) as TasasLegales;
    return {
      snp_onp: typeof parsed.snp_onp === 'number' ? parsed.snp_onp : 0,
      essalud: typeof parsed.essalud === 'number' ? parsed.essalud : 0,
      bonificacion_gratificacion: typeof parsed.bonificacion_gratificacion === 'number' ? parsed.bonificacion_gratificacion : 0
    };
  }

  private static async obtenerSalariosVigentes(empleadoIds: number[], fecha: Date): Promise<Salario[]> {
    return prisma.salario.findMany({
      where: {
        empleado_id: { in: empleadoIds },
        estado: 'VIGENTE',
        fecha_vigencia_desde: { lte: fecha },
        OR: [{ fecha_vigencia_hasta: null }, { fecha_vigencia_hasta: { gte: fecha } }]
      },
      orderBy: { fecha_vigencia_desde: 'desc' }
    });
  }

  private static async obtenerAfpTasas(afpNombres: string[], fecha: Date) {
    if (afpNombres.length === 0) {
      return [];
    }

    return prisma.afpTasa.findMany({
      where: {
        afp_nombre: { in: afpNombres },
        vigencia_desde: { lte: fecha },
        OR: [{ vigencia_hasta: null }, { vigencia_hasta: { gte: fecha } }]
      },
      orderBy: { vigencia_desde: 'desc' }
    });
  }

  private static obtenerDiasDelMes(anio: number, mes: number): number {
    return new Date(anio, mes, 0).getDate();
  }

  private static round2(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  private static formatearNombreCompleto(empleado: Empleado): string {
    return `${empleado.apellido_paterno} ${empleado.apellido_materno} ${empleado.nombres}`.trim();
  }
}

export type { PagosModoProceso } from '../types/pagos.types';
