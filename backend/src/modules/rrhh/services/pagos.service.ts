import type { Empleado, FondosPension, InformacionBancaria, InformacionLaboral, RemuneracionMensual, Salario } from '@prisma/client';
import type { PagosGenerarParams, PagosGenerarResultado, PagosIncidencia, PagosModoProceso, PagosResumenIncidencia } from '../types/pagos.types';
import config from '../../../config/config';
import { prisma } from './prisma';
import { QuintaCategoriaService } from '../../contabilidad/services/quinta-categoria.service';
import { appendPagosBlock, appendPagosLog } from '../utils/pagosLogger';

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
  private static readonly CODIGOS_DESCUENTO_REEMPLAZABLES = new Set([
    'FALTA',
    'LICENCIA_FALLECIMIENTO',
    'PERMISO',
    'LICENCIA_SIN_GOCE',
    'SUSPENSION',
  ]);

  private static normalizarMensajeIncidencia(mensaje: string): string {
    return mensaje.split(' | meses=')[0]?.trim() || mensaje.trim();
  }

  private static agruparIncidencias(incidencias: PagosIncidencia[]): PagosIncidencia[] {
    const grouped = new Map<string, { base: PagosIncidencia; meses: string[]; count: number }>();

    for (const incidencia of incidencias) {
      const key = `${incidencia.dni ?? 'SIN_DNI'}|${incidencia.empleado_id ?? 'SIN_ID'}|${incidencia.mensaje}`;
      const mesLabel =
        incidencia.mes && incidencia.anio
          ? `${incidencia.anio}-${String(incidencia.mes).padStart(2, '0')}`
          : null;

      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, {
          base: incidencia,
          meses: mesLabel ? [mesLabel] : [],
          count: 1,
        });
        continue;
      }

      existing.count += 1;
      if (mesLabel && !existing.meses.includes(mesLabel)) {
        existing.meses.push(mesLabel);
      }
    }

    return Array.from(grouped.values()).map(({ base, meses, count }) => ({
      ...base,
      mensaje:
        count > 1
          ? `${base.mensaje} | meses=${meses.join(', ')} | repeticiones=${count}`
          : base.mensaje,
    }));
  }

  private static resumirTiposIncidencia(incidencias: PagosIncidencia[]): string[] {
    const resumen = new Map<string, number>();

    for (const incidencia of incidencias) {
      const base = this.normalizarMensajeIncidencia(incidencia.mensaje);
      resumen.set(base, (resumen.get(base) ?? 0) + 1);
    }

    return Array.from(resumen.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([mensaje, total]) => `${mensaje}: ${total}`);
  }

  private static construirResumenIncidencias(incidencias: PagosIncidencia[]): PagosResumenIncidencia[] {
    const resumen = new Map<string, number>();

    for (const incidencia of incidencias) {
      const base = this.normalizarMensajeIncidencia(incidencia.mensaje);
      resumen.set(base, (resumen.get(base) ?? 0) + 1);
    }

    return Array.from(resumen.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tipo, total]) => ({ tipo, total }));
  }

  /**
   * Genera la planilla del mes solicitado recalculando primero todos los meses
   * anteriores del mismo año en orden (enero → mes-1 → mes). Esto garantiza que
   * el historial de `total_remun` usado por quinta categoría sea siempre correcto.
   */
  static async generarConCascadaAnual(params: PagosGenerarParams): Promise<PagosGenerarResultado> {
    const { mes, anio, empleado_id } = params;
    appendPagosLog(`Inicio generacion planilla | mes=${mes} | anio=${anio} | empleado_id=${empleado_id ?? 'TODOS'}`);

    const todasIncidencias: PagosIncidencia[] = [];
    let resultadoTarget!: PagosGenerarResultado;

    for (let m = 1; m <= mes; m++) {
      const resultado = await this.generarRemuneracionMensual({ mes: m, anio, empleado_id });
      todasIncidencias.push(...resultado.incidencias);
      if (m === mes) resultadoTarget = resultado;
    }

    const mesesNombres = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                          'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const mensajeCascada = mes > 1
      ? `Recalculado desde Enero hasta ${mesesNombres[mes - 1]} ${anio}. ${resultadoTarget.mensaje}`
      : resultadoTarget.mensaje;

    const incidenciasAgrupadas = this.agruparIncidencias(todasIncidencias);
    const resumenIncidencias = this.construirResumenIncidencias(incidenciasAgrupadas);
    const resultadoFinal = {
      ...resultadoTarget,
      incidencias: incidenciasAgrupadas,
      resumen_incidencias: resumenIncidencias,
      mensaje: mensajeCascada,
    };

    appendPagosBlock(
      `RESUMEN PLANILLA ${anio}-${String(mes).padStart(2, '0')}`,
      [
        `modo=${resultadoFinal.modo}`,
        `empleado_id=${empleado_id ?? 'TODOS'}`,
        `empleados_incluidos=${resultadoFinal.empleados_incluidos}`,
        `registros_creados=${resultadoFinal.registros_creados}`,
        `registros_actualizados=${resultadoFinal.registros_actualizados}`,
        `registros_omitidos=${resultadoFinal.registros_omitidos}`,
        `total_dias_actualizados=${resultadoFinal.total_dias_actualizados}`,
        `incidencias=${resultadoFinal.incidencias.length}`,
        ...this.resumirTiposIncidencia(resultadoFinal.incidencias).map((linea) => `tipo=${linea}`),
        ...resultadoFinal.incidencias.map((incidencia) =>
          `DNI ${incidencia.dni ?? 'SIN DNI'}${incidencia.empleado_id ? ` | empleado_id=${incidencia.empleado_id}` : ''} | ${incidencia.mensaje}`
        )
      ]
    );

    return resultadoFinal;
  }

  static async generarRemuneracionMensual(params: PagosGenerarParams): Promise<PagosGenerarResultado> {
    const { mes, anio, empleado_id } = params;

    const mesPadded = mes.toString().padStart(2, '0');
    const mesAnio = `${anio}-${mesPadded}`;
    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);
    const fechaReferenciaPago = this.obtenerFechaReferenciaPago(anio, mes, inicioMes, finMes);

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
      fechaReferenciaPago,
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

    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);

    const empleadoIds = empleados.map((empleado) => empleado.id);
    const dnis = empleados.map((empleado) => empleado.dni);
    const existentesMes = await prisma.remuneracionMensual.findMany({
      where: { mes, anio, dni: { in: dnis } },
      select: { dni: true, origen_datos: true },
    });
    const bloqueadosPorDni = new Set(
      existentesMes
        .filter((registro) => registro.origen_datos === 'IMPORTADO_HISTORICO')
        .map((registro) => registro.dni)
    );

    const [configVigente, salarios, movimientos, tareoEmpleados, tareoEmpleadosDia, descansosMedicos, prestamosActivos, reintegros, cuotasDelMes, descuentosJudiciales] = await Promise.all([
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
          tipo_unidad: true,
          vueltas: true,
          dias_trabajados: true,        // marca '1'  — día normal trabajado
          dias_doble_turno: true,       // marca '2'  — doble turno (bono)
          dias_descanso_medico: true,   // marca 'DM' — descanso médico (cuenta)
          dias_descanso_laboral: true,  // marca 'D'  — descanso laboral (cuenta)
          dias_vacaciones: true,        // marca 'VA' — vacaciones (cuenta)
          dias_cesado: true,            // marca 'C'  — días cesado en el mes (cuenta)
          dias_licencia_paternidad: true,// marca 'LP' — licencia paternidad (cuenta)
          dias_licencia_fallecimiento: true, // marca 'LF' — licencia por fallecimiento (descuenta)
          dias_faltas: true,            // marca 'F'  — falta (descuenta)
          dias_permisos: true,          // marca 'P'  — permiso (descuenta)
          dias_licencia_sin_goce: true, // marca 'LSGH' — licencia sin goce (descuenta)
          dias_suspension: true,        // marca 'S'  — suspensión (descuenta)
          feriados_trabajados: true     // días feriados donde marca '1' o '2' (calcula pago feriado)
        }
      }),
      prisma.tareoEmpleadoDia.findMany({
        where: {
          tareo_empleado: {
            dni: { in: dnis },
            tareo: { mes_anio: mesAnio }
          }
        },
        select: {
          dia: true,
          codigo_estado: true,
          tareo_empleado: {
            select: {
              dni: true,
            }
          }
        }
      }),
      prisma.descansoMedicoDetalle.findMany({
        where: {
          dni: { in: dnis },
          fecha_inicio_descanso: { lte: finMes },
          fecha_fin_descanso: { gte: inicioMes },
        },
        select: {
          dni: true,
          fecha_inicio_descanso: true,
          fecha_fin_descanso: true,
        }
      }),
      prisma.prestamo.findMany({
        where: { dni: { in: dnis }, estado: 'ACTIVO' },
        select: { id: true, dni: true, deuda_total: true, numero_cuotas: true, fecha_inicio: true }
      }),
      prisma.reintegroDetalle.findMany({
        where: {
          dni: { in: dnis },
          periodo: { mes, anio }
        },
        select: { dni: true, vueltas_descontar: true, tipo_movimiento: true }
      }),
      prisma.prestamoCuota.findMany({
        where: { anio, mes, prestamo: { dni: { in: dnis }, estado: 'ACTIVO' } },
        select: { prestamo_id: true, monto: true },
      }),
      prisma.descuentoJudicial.findMany({
        where: { dni: { in: dnis }, mes, anio, estado: 'ACTIVO' },
        select: { dni: true, tipo: true, monto: true, porcentaje: true },
      })
    ]);

    const dsctoJudicialPorDni = new Map<string, Array<{ tipo: string; monto: { toNumber(): number } | null; porcentaje: { toNumber(): number } | null }>>();
    for (const dj of descuentosJudiciales) {
      if (!dsctoJudicialPorDni.has(dj.dni)) dsctoJudicialPorDni.set(dj.dni, []);
      dsctoJudicialPorDni.get(dj.dni)!.push(dj);
    }

    // Usar cuota de BD (manual o auto) si existe para este mes, si no calcular
    const cuotasDelMesMap = new Map<number, number>();
    for (const cuota of cuotasDelMes) {
      cuotasDelMesMap.set(cuota.prestamo_id, (cuotasDelMesMap.get(cuota.prestamo_id) ?? 0) + Number(cuota.monto));
    }

    // Calcular cuota de cada préstamo activo para el mes/año que se está generando
    const cuotasPorDni = new Map<string, number>();
    for (const prestamo of prestamosActivos) {
      const startYear  = prestamo.fecha_inicio.getUTCFullYear();
      const startMonth = prestamo.fecha_inicio.getUTCMonth() + 1;
      const cuotaIndex = (anio - startYear) * 12 + (mes - startMonth);
      if (cuotaIndex < 0 || cuotaIndex >= prestamo.numero_cuotas) continue;

      let montoCuota: number;
      if (cuotasDelMesMap.has(prestamo.id)) {
        montoCuota = cuotasDelMesMap.get(prestamo.id)!;
      } else {
        const deudaTotal  = Number(prestamo.deuda_total);
        const cuotaBase   = Math.round((deudaTotal / prestamo.numero_cuotas) * 100) / 100;
        const isLast      = cuotaIndex === prestamo.numero_cuotas - 1;
        montoCuota = isLast
          ? Math.round((deudaTotal - cuotaBase * (prestamo.numero_cuotas - 1)) * 100) / 100
          : cuotaBase;
      }

      cuotasPorDni.set(prestamo.dni, (cuotasPorDni.get(prestamo.dni) ?? 0) + montoCuota);
    }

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

    const reintegrosPorDni = new Map<string, { descuento: number; bonificacion: number }>();
    for (const reintegro of reintegros) {
      const actual = reintegrosPorDni.get(reintegro.dni) ?? { descuento: 0, bonificacion: 0 };
      if (reintegro.tipo_movimiento === 'BONIFICACION') {
        actual.bonificacion += reintegro.vueltas_descontar;
      } else {
        actual.descuento += reintegro.vueltas_descontar;
      }
      reintegrosPorDni.set(reintegro.dni, actual);
    }

    const diasDescansoPorDni = new Map<string, Set<number>>();
    for (const descanso of descansosMedicos) {
      if (!descanso.fecha_inicio_descanso || !descanso.fecha_fin_descanso) continue;

      const cursor = new Date(descanso.fecha_inicio_descanso);
      const fin = new Date(descanso.fecha_fin_descanso);
      const dias = diasDescansoPorDni.get(descanso.dni) ?? new Set<number>();

      while (cursor <= fin) {
        if (cursor.getFullYear() === anio && cursor.getMonth() === mes - 1) {
          dias.add(cursor.getDate());
        }
        cursor.setDate(cursor.getDate() + 1);
      }

      diasDescansoPorDni.set(descanso.dni, dias);
    }

    const ajustesPorDni = new Map<string, {
      dias_dm_agregados: number;
      faltas: number;
      licencia_fallecimiento: number;
      permisos: number;
      licencia_sin_goce: number;
      suspension: number;
    }>();
    for (const diaTareo of tareoEmpleadosDia) {
      const dni = diaTareo.tareo_empleado.dni;
      const diasDescanso = diasDescansoPorDni.get(dni);
      if (!diasDescanso?.has(diaTareo.dia)) continue;
      if (!this.CODIGOS_DESCUENTO_REEMPLAZABLES.has(diaTareo.codigo_estado)) continue;

      const actual = ajustesPorDni.get(dni) ?? {
        dias_dm_agregados: 0,
        faltas: 0,
        licencia_fallecimiento: 0,
        permisos: 0,
        licencia_sin_goce: 0,
        suspension: 0,
      };
      actual.dias_dm_agregados += 1;

      if (diaTareo.codigo_estado === 'FALTA') actual.faltas += 1;
      if (diaTareo.codigo_estado === 'LICENCIA_FALLECIMIENTO') actual.licencia_fallecimiento += 1;
      if (diaTareo.codigo_estado === 'PERMISO') actual.permisos += 1;
      if (diaTareo.codigo_estado === 'LICENCIA_SIN_GOCE') actual.licencia_sin_goce += 1;
      if (diaTareo.codigo_estado === 'SUSPENSION') actual.suspension += 1;

      ajustesPorDni.set(dni, actual);
    }

    const totalCrucesAplicados = Array.from(ajustesPorDni.values()).reduce(
      (acc, ajuste) => acc + ajuste.dias_dm_agregados,
      0
    );

    if (totalCrucesAplicados > 0) {
      appendPagosLog(
        `Cruce descansos medicos aplicado | mes=${mesAnio} | empleados=${ajustesPorDni.size} | dias_corregidos=${totalCrucesAplicados}`
      );
    }

    type TareoAcumulado = {
      tipo_unidad: string | null;
      dias_trabajados: number;
      dias_doble_turno: number;
      dias_dm: number;
      dias_dl: number;
      dias_vac: number;
      dias_cesado: number;
      dias_lp: number;
      dias_lf: number;
      dias_faltas: number;
      dias_permisos: number;
      dias_lsgh: number;
      dias_suspension: number;
      feriados_trabajados: number;
    };

    const totalDiasPorDni = new Map<string, number>();
    const tareoPorDni = new Map<string, TareoAcumulado>();

    for (const registro of tareoEmpleados) {
      const ajuste = ajustesPorDni.get(registro.dni);
      const diasDescansoMedicoAjustados = (registro.dias_descanso_medico ?? 0) + (ajuste?.dias_dm_agregados ?? 0);
      const diasFaltasAjustados = Math.max(0, (registro.dias_faltas ?? 0) - (ajuste?.faltas ?? 0));
      const diasLicenciaFallecimientoAjustados = Math.max(0, (registro.dias_licencia_fallecimiento ?? 0) - (ajuste?.licencia_fallecimiento ?? 0));
      const diasPermisosAjustados = Math.max(0, (registro.dias_permisos ?? 0) - (ajuste?.permisos ?? 0));
      const diasLsghAjustados = Math.max(0, (registro.dias_licencia_sin_goce ?? 0) - (ajuste?.licencia_sin_goce ?? 0));
      const diasSuspensionAjustados = Math.max(0, (registro.dias_suspension ?? 0) - (ajuste?.suspension ?? 0));

      // Días que cuentan para el pago: todo excepto F, LF, P, LSGH y S
      const diasPago =
        (registro.dias_trabajados ?? 0) +
        (registro.dias_doble_turno ?? 0) +
        diasDescansoMedicoAjustados +
        (registro.dias_descanso_laboral ?? 0) +
        (registro.dias_vacaciones ?? 0) +
        (registro.dias_cesado ?? 0) +
        (registro.dias_licencia_paternidad ?? 0);
      totalDiasPorDni.set(
        registro.dni,
        (totalDiasPorDni.get(registro.dni) ?? 0) + diasPago
      );

      // Acumular datos de tareo para cálculo de sueldo real
      const prev = tareoPorDni.get(registro.dni);
      tareoPorDni.set(registro.dni, {
        tipo_unidad: prev?.tipo_unidad ?? registro.tipo_unidad ?? null,
        dias_trabajados:  (prev?.dias_trabajados  ?? 0) + (registro.dias_trabajados       ?? 0),
        dias_doble_turno: (prev?.dias_doble_turno ?? 0) + (registro.dias_doble_turno      ?? 0),
        dias_dm:          (prev?.dias_dm          ?? 0) + diasDescansoMedicoAjustados,
        dias_dl:          (prev?.dias_dl          ?? 0) + (registro.dias_descanso_laboral ?? 0),
        dias_vac:         (prev?.dias_vac         ?? 0) + (registro.dias_vacaciones       ?? 0),
        dias_cesado:      (prev?.dias_cesado      ?? 0) + (registro.dias_cesado           ?? 0),
        dias_lp:          (prev?.dias_lp          ?? 0) + (registro.dias_licencia_paternidad ?? 0),
        dias_lf:          (prev?.dias_lf          ?? 0) + diasLicenciaFallecimientoAjustados,
        dias_faltas:      (prev?.dias_faltas      ?? 0) + diasFaltasAjustados,
        dias_permisos:    (prev?.dias_permisos    ?? 0) + diasPermisosAjustados,
        dias_lsgh:           (prev?.dias_lsgh           ?? 0) + diasLsghAjustados,
        dias_suspension:     (prev?.dias_suspension     ?? 0) + diasSuspensionAjustados,
        feriados_trabajados: (prev?.feriados_trabajados ?? 0) + (registro.feriados_trabajados    ?? 0),
      });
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
      incidencias.push({ mensaje: 'No existe configuracion payroll vigente para el periodo.', mes, anio });
    }
    const totalDiasMes = this.obtenerDiasDelMes(anio, mes);

    const quintaPorDni = await this.precalcularQuinta(empleados, mes, anio, salariosPorEmpleado);

    const empleadosCalculables = empleados.filter((empleado) => !bloqueadosPorDni.has(empleado.dni));
    const operaciones = empleadosCalculables.map((empleado) => {
      const movimiento = movimientosPorEmpleado.get(empleado.id);
      const salario = salariosPorEmpleado.get(empleado.id);
      const totalDias = totalDiasPorDni.get(empleado.dni) ?? 0;
      const ajusteCruce = ajustesPorDni.get(empleado.dni);

      if (ajusteCruce && ajusteCruce.dias_dm_agregados > 0) {
        const partes: string[] = [];
        if (ajusteCruce.faltas > 0) partes.push(`F=${ajusteCruce.faltas}`);
        if (ajusteCruce.permisos > 0) partes.push(`P=${ajusteCruce.permisos}`);
        if (ajusteCruce.licencia_sin_goce > 0) partes.push(`LSGH=${ajusteCruce.licencia_sin_goce}`);
        if (ajusteCruce.suspension > 0) partes.push(`S=${ajusteCruce.suspension}`);

        incidencias.push({
          empleado_id: empleado.id,
          dni: empleado.dni,
          mensaje: `Cruce de descansos medicos aplicado: ${ajusteCruce.dias_dm_agregados} dia(s) reclasificados a DM (${partes.join(', ')})`,
          mes,
          anio,
        });
      }

      if (!salario) {
        incidencias.push({
          empleado_id: empleado.id,
          dni: empleado.dni,
          mensaje: 'Sin salario vigente para el periodo.',
          mes,
          anio,
        });
      }

      const sueldoBasico = salario?.sueldo_basico ? Number(salario.sueldo_basico) : 0;
      const asigFamiliar = salario?.asignacion_familiar ? Number(salario.asignacion_familiar) : 0;

      const { sueldoReal, bonusVueltas, descuentoDias, tipoUnidad } =
        this.calcularSueldoReal(sueldoBasico, tareoPorDni.get(empleado.dni));

      // Feriados calculados desde tareo: sueldo_basico / 30 * dias_feriado_trabajado.
      // Si el empleado hizo doble turno en un feriado, ese día cuenta como 1 feriado (el bono
      // de la segunda vuelta ya está incluido en bonusVueltas dentro de calcularSueldoReal).
      const feriadosTrabajados = tareoPorDni.get(empleado.dni)?.feriados_trabajados ?? 0;
      const feriados = feriadosTrabajados > 0
        ? this.round2((sueldoBasico / 30) * feriadosTrabajados)
        : (movimiento?.feriados ? Number(movimiento.feriados) : 0);
      const horasExtras = movimiento?.horas_extras ? Number(movimiento.horas_extras) : 0;
      const grati = movimiento?.grati ? Number(movimiento.grati) : 0;
      const gratiTruncas = movimiento?.grati_truncas ? Number(movimiento.grati_truncas) : 0;
      const vacacAutomatico = this.calcularVacacionesAniversario(
        empleado.informacion_laboral?.fecha_ingreso ?? null,
        sueldoBasico,
        mes,
        anio
      );
      const vacac = movimiento?.vacac != null ? Number(movimiento.vacac) : vacacAutomatico;
      const vacacTruncas = movimiento?.vacac_truncas ? Number(movimiento.vacac_truncas) : 0;

      const diasEfectivos = vacac > 0 ? 15 : totalDias;

      const bonifExtraRemun = this.round2(grati * tasasLegales.bonificacion_gratificacion);
      const bonifExtraTrunca = this.round2(gratiTruncas * tasasLegales.bonificacion_gratificacion);

      const remunBasico = sueldoBasico > 0
        ? (vacac > 0 ? this.round2(sueldoBasico / 2) : this.round2((sueldoBasico / 30) * Math.min(totalDias, 30)))
        : 0;

      const reintegroBonificacionMonto = this.round2(
        this.tasaVuelta(tipoUnidad) * (reintegrosPorDni.get(empleado.dni)?.bonificacion ?? 0)
      );

      const totalRemun = this.round2(
        remunBasico +
        asigFamiliar +
        feriados +
        horasExtras +
        grati +
        gratiTruncas +
        vacac +
        vacacTruncas +
        reintegroBonificacionMonto +
        bonifExtraRemun +
        bonifExtraTrunca
      );

      const basePrevisional = Math.max(
        0,
        totalRemun - grati - gratiTruncas - bonifExtraRemun - bonifExtraTrunca
      );

      const quintaCategoria = quintaPorDni.get(empleado.dni) ?? 0;
      let dsctoJudicial: number;
      if (movimiento?.dscto_judicial) {
        dsctoJudicial = Number(movimiento.dscto_judicial);
      } else {
        const registrosJudiciales = dsctoJudicialPorDni.get(empleado.dni) ?? [];
        if (registrosJudiciales.length > 0) {
          dsctoJudicial = this.round2(
            registrosJudiciales.reduce((sum, r) => {
              if (r.tipo === 'FIJO') return sum + (r.monto ? Number(r.monto) : 0);
              return sum + this.round2(totalRemun * (r.porcentaje ? Number(r.porcentaje) : 0) / 100);
            }, 0)
          );
        } else {
          dsctoJudicial = empleado.informacion_bancaria?.descuento_judicial
            ? Number(empleado.informacion_bancaria.descuento_judicial)
            : 0;
        }
      }
      const desctoInasist = movimiento?.descto_inasist
        ? Number(movimiento.descto_inasist)
        : (salario?.descuento_faltas ? Number(salario.descuento_faltas) : 0);
      const prestamos = cuotasPorDni.get(empleado.dni) ?? 0;
      const tardanzas = movimiento?.tardanzas
        ? Number(movimiento.tardanzas)
        : (salario?.descuento_tardanzas ? Number(salario.descuento_tardanzas) : 0);
      const reintegrosResumen = reintegrosPorDni.get(empleado.dni) ?? { descuento: 0, bonificacion: 0 };
      const reintegroMonto = this.round2(this.tasaVuelta(tipoUnidad) * reintegrosResumen.descuento);

      // AFP/SNP/ESSALUD se calculan sobre la remuneración computable (base_previsional).
      // Préstamos, descuentos judiciales y reintegros son deducciones del pago neto,
      // no reducciones de la remuneración asegurable.
      const baseAfpEfectiva = Math.max(0, basePrevisional);

      let afp = 0;
      let fp = 0;
      let seguro = 0;
      let comisRemun = 0;
      let comisMixta = 0;
      let afpTotal = 0;

      const tipoPension = empleado.fondos_pension?.tipo_pension?.toUpperCase() ?? '';
      const afpNombre = empleado.fondos_pension?.afp_nombre?.toUpperCase();

      if (tipoPension.includes('SNP') || tipoPension.includes('ONP')) {
        afpTotal = this.round2(baseAfpEfectiva * tasasLegales.snp_onp);
        afp = afpTotal;
      } else if (afpNombre) {
        const tasa = afpTasaPorNombre.get(afpNombre);
        if (!tasa) {
          incidencias.push({
            empleado_id: empleado.id,
            dni: empleado.dni,
            mensaje: `No se encontro tasa AFP vigente para ${afpNombre}.`,
            mes,
            anio,
          });
        } else {
          const tasaFp = Number(tasa.fp);
          const tasaSeguro = Number(tasa.seguro);
          const fondoTipo = empleado.fondos_pension?.fondo_tipo?.toUpperCase() ?? '';
          let tasaComisRa = 0;
          let tasaComisMixta = 0;
          if (fondoTipo === 'FLUJO') {
            tasaComisRa = Number(tasa.comision_ra);
          } else if (fondoTipo === 'MIXTA') {
            tasaComisMixta = Number(tasa.comision_mixta);
          }
          fp = this.round2(baseAfpEfectiva * tasaFp);
          seguro = this.round2(baseAfpEfectiva * tasaSeguro);
          comisRemun = this.round2(baseAfpEfectiva * tasaComisRa);
          comisMixta = this.round2(baseAfpEfectiva * tasaComisMixta);
          afpTotal = this.round2(baseAfpEfectiva * (tasaFp + tasaSeguro + tasaComisRa + tasaComisMixta));
          afp = afpTotal;
        }
      } else if (empleado.fondos_pension) {
        incidencias.push({
          empleado_id: empleado.id,
          dni: empleado.dni,
          mensaje: 'Pension registrada sin tipo/AFP.',
          mes,
          anio,
        });
      }

      const totalDscto = this.round2(
        quintaCategoria +
        afpTotal +
        dsctoJudicial +
        desctoInasist +
        prestamos +
        tardanzas +
        reintegroMonto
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
          total_dias: diasEfectivos,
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
          reintegros: reintegroMonto,
          reintegros_bonificacion: reintegroBonificacionMonto,
          total_dscto: totalDscto,
          neto_pagar: netoPagar,
          essalud,
          total_aportes: totalAportes,
          tipo_unidad_tareo: tipoUnidad,
          sueldo_base: sueldoBasico,
          bono_vueltas: bonusVueltas,
          descuento_dias: descuentoDias,
          sueldo_real: sueldoReal,
          origen_datos: 'CALCULADO'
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
      omitidos: empleados.length - empleadosCalculables.length + (empleadosCalculables.length - actualizados),
      totalDias: totalDiasActualizados,
      incidencias
    };
  }

  private static obtenerFechaReferenciaPago(anio: number, mes: number, inicioMes: Date, finMes: Date): Date {
    const now = new Date();
    const mismoMesActual = now.getFullYear() === anio && now.getMonth() === mes - 1;
    return mismoMesActual ? now : finMes > now ? now : finMes;
  }

  private static async precalcularQuinta(
    empleados: EmpleadoConInfo[],
    mes: number,
    anio: number,
    salariosPorEmpleado: Map<number, Salario>
  ): Promise<Map<string, number>> {
    const resultados = await Promise.allSettled(
      empleados.map(async (empleado) => {
        const salario = salariosPorEmpleado.get(empleado.id);
        const sueldoBasico = salario?.sueldo_basico ? Number(salario.sueldo_basico) : 0;
        const asigFamiliar = salario?.asignacion_familiar ? Number(salario.asignacion_familiar) : 0;
        const sueldoBase = sueldoBasico + asigFamiliar;
        const fechaIngreso = empleado.informacion_laboral?.fecha_ingreso;

        if (sueldoBase <= 0 || !fechaIngreso) {
          return { dni: empleado.dni, monto: 0 };
        }

        const fechaStr = fechaIngreso.toISOString().split('T')[0] ?? '';

        const resultado = await QuintaCategoriaService.calcular({
          dni_empleado: empleado.dni,
          mes_calculo: mes,
          anio,
          sueldo_base_mensual: sueldoBase,
          fecha_inicio_laboral: fechaStr,
          aplica_bono_hr: true,
          monto_bono_hr: sueldoBase / 2,
        });

        return { dni: empleado.dni, monto: resultado.retencion_mes_actual };
      })
    );

    const mapa = new Map<string, number>();
    for (const r of resultados) {
      if (r.status === 'fulfilled') {
        mapa.set(r.value.dni, r.value.monto);
      }
    }
    return mapa;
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
    const whereHistorico = {
      fecha_vigencia_desde: { lte: fecha },
      OR: [{ fecha_vigencia_hasta: null }, { fecha_vigencia_hasta: { gte: fecha } }]
    };

    return prisma.salario.findMany({
      where: {
        empleado_id: { in: empleadoIds },
        estado: 'VIGENTE',
        ...(config.rrhh.modoPruebas ? {} : whereHistorico)
      },
      orderBy: [
        { empleado_id: 'asc' },
        { fecha_vigencia_desde: 'desc' },
        { id: 'desc' }
      ]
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

  private static calcularVacacionesAniversario(
    fechaIngreso: Date | null,
    sueldoBasico: number,
    mesPago: number,
    anioPago: number
  ): number {
    if (!fechaIngreso || sueldoBasico <= 0) {
      return 0;
    }

    const anioIngreso = fechaIngreso.getUTCFullYear();
    const mesIngreso = fechaIngreso.getUTCMonth() + 1;

    const cumpleAnioLaboral = anioPago > anioIngreso;
    const mismoMesAniversario = mesPago === mesIngreso;

    if (!cumpleAnioLaboral || !mismoMesAniversario) {
      return 0;
    }

    return this.round2(sueldoBasico);
  }

  private static tasaVuelta(tipoUnidad: string | null): number {
    if (!tipoUnidad) return 40; // Sin tipo = AYUDANTE
    const tipo = tipoUnidad.toUpperCase();
    if (tipo === 'COMPACTADOR') return 65;
    if (tipo === 'BARANDA') return 60;
    return 40; // default AYUDANTE
  }

  /**
   * Calcula sueldo base, bono por vueltas dobles y sueldo real.
   * Reglas:
   *  - Base siempre 30 días.
   *  - Descuento = (sueldoBase / 30) × días_con_descuento (F + P + LSGH + S).
   *  - Bono     = tasa_tipo × días_doble_turno (capped: total días no supera 30).
   *  - sueldo_real = sueldoBase - descuento + bono.
   */
  private static calcularSueldoReal(
    sueldoBase: number,
    tareo: {
      tipo_unidad: string | null;
      dias_trabajados: number;
      dias_doble_turno: number;
      dias_dm: number;
      dias_dl: number;
      dias_vac: number;
      dias_cesado: number;
      dias_lp: number;
      dias_lf: number;
      dias_faltas: number;
      dias_permisos: number;
      dias_lsgh: number;
      dias_suspension: number;
    } | undefined
  ): { sueldoReal: number; bonusVueltas: number; descuentoDias: number; tipoUnidad: string | null } {
    if (!tareo || sueldoBase <= 0) {
      return { sueldoReal: sueldoBase, bonusVueltas: 0, descuentoDias: 0, tipoUnidad: null };
    }

    const tasa = this.tasaVuelta(tareo.tipo_unidad);

    // Días que generan descuento: F, LF, P, LSGH, S
    const diasDescuento = Math.min(30,
      tareo.dias_faltas + tareo.dias_lf + tareo.dias_permisos + tareo.dias_lsgh + tareo.dias_suspension
    );

    // Días base sin doble turno (para calcular cap del bono)
    const diasSinDoble =
      tareo.dias_trabajados + tareo.dias_dm + tareo.dias_dl +
      tareo.dias_vac + tareo.dias_cesado + tareo.dias_lp +
      tareo.dias_lf + tareo.dias_faltas + tareo.dias_permisos + tareo.dias_lsgh + tareo.dias_suspension;

    // Bono: solo días doble que quepan dentro de los 30 días base
    const diasDobleBono = Math.max(0, Math.min(tareo.dias_doble_turno, 30 - diasSinDoble));

    const descuentoDias = this.round2((sueldoBase / 30) * diasDescuento);
    const bonusVueltas  = this.round2(tasa * diasDobleBono);
    const sueldoReal    = this.round2(sueldoBase - descuentoDias + bonusVueltas);

    return { sueldoReal, bonusVueltas, descuentoDias, tipoUnidad: tareo.tipo_unidad };
  }

  private static round2(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  private static formatearNombreCompleto(empleado: Empleado): string {
    return `${empleado.apellido_paterno} ${empleado.apellido_materno} ${empleado.nombres}`.trim();
  }
}

export type { PagosModoProceso } from '../types/pagos.types';
