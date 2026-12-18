import * as xlsx from 'xlsx';
import { prisma } from './prisma';

// ---------------------------------------------------------------------------
// Tipos internos
// ---------------------------------------------------------------------------

interface CTSPeriodoResumen {
  id: number;
  semestre: string;
  anio: number;
  fecha_inicio: Date;
  fecha_fin: Date;
  fecha_deposito: Date | null;
  estado: string;
  origen_datos: string;
  observaciones: string | null;
  created_at: Date;
  updated_at: Date;
  total_empleados: number;
  total_cts: number;
}

interface CTSEmpleadoRow {
  periodo_id: number;
  empleado_id: number | null;
  dni: string;
  nombres: string;
  cargo: string | null;
  centro_costo: string | null;
  fecha_ingreso: Date | null;
  banco_cts: string | null;
  cuenta_cts: string | null;
  meses_computados: number;
  sueldo_basico: number;
  asig_familiar: number;
  sexto_grati: number;
  promedio_feriados: number;
  rc_mensual: number;
  monto_cts: number;
  tasa_interes: number | null;
  monto_con_intereses: number | null;
  monto_depositado: number | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseCellNumber(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  // Handle locale-formatted strings like "  3,641.83 " (remove thousands commas)
  const cleaned = String(value).trim().replace(/,/g, '');
  const n = Number(cleaned);
  return isNaN(n) ? 0 : n;
}

function parseCellString(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value).trim() || null;
}

function getRangoDates(semestre: 'MAYO' | 'NOVIEMBRE', anio: number): { inicio: Date; fin: Date } {
  if (semestre === 'MAYO') {
    return {
      inicio: new Date(Date.UTC(anio - 1, 10, 1)), // 01/11/(anio-1)
      fin: new Date(Date.UTC(anio, 3, 30)),          // 30/04/anio
    };
  }
  // NOVIEMBRE
  return {
    inicio: new Date(Date.UTC(anio, 4, 1)),   // 01/05/anio
    fin: new Date(Date.UTC(anio, 9, 31)),       // 31/10/anio
  };
}

function calcularMesesComputados(
  fechaIngreso: Date,
  inicioPeriodo: Date,
  finPeriodo: Date,
  fechaCese: Date | null
): number {
  const efectivoInicio = fechaIngreso > inicioPeriodo ? fechaIngreso : inicioPeriodo;
  const efectivoFin = fechaCese && fechaCese < finPeriodo ? fechaCese : finPeriodo;

  if (efectivoInicio > efectivoFin) return 0;

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDias = Math.round((efectivoFin.getTime() - efectivoInicio.getTime()) / msPerDay) + 1;
  return round2(totalDias / 30);
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class CTSService {

  // -------------------------------------------------------------------------
  // calcularSemestre
  // -------------------------------------------------------------------------

  static async calcularSemestre(semestre: 'MAYO' | 'NOVIEMBRE', anio: number): Promise<{
    periodo: { id: number; semestre: string; anio: number; estado: string };
    totalEmpleados: number;
    totalCTS: number;
  }> {
    // 1. Verificar que no exista ya el período
    const existente = await prisma.cTSPeriodo.findUnique({
      where: { semestre_anio: { semestre, anio } },
    });
    if (existente) {
      const error = new Error(`Ya existe un período CTS para ${semestre} ${anio}`) as Error & { statusCode?: number };
      error.statusCode = 409;
      throw error;
    }

    // 2. Determinar rango de fechas
    const { inicio: fechaInicio, fin: fechaFin } = getRangoDates(semestre, anio);

    // 3. Obtener empleados activos + cesados durante el semestre
    const empleados = await prisma.empleado.findMany({
      where: {
        informacion_laboral: {
          OR: [
            { estado: 'ACTIVO' },
            {
              fecha_ceses: {
                gte: fechaInicio,
                lte: fechaFin,
              },
            },
          ],
        },
      },
      include: {
        informacion_laboral: true,
        salarios: {
          orderBy: { fecha_vigencia_desde: 'desc' },
        },
        informacion_bancaria: true,
        remuneraciones_mensuales: {
          where: {
            OR:
              semestre === 'MAYO'
                ? [
                    { anio: anio - 1, mes: { in: [11, 12] } },
                    { anio: anio, mes: { in: [1, 2, 3, 4] } },
                  ]
                : [{ anio: anio, mes: { in: [5, 6, 7, 8, 9, 10] } }],
          },
          select: {
            mes: true,
            anio: true,
            feriados: true,
          },
        },
      },
    });

    // 4. Calcular CTS por empleado
    const detalles: CTSEmpleadoRow[] = [];

    for (const empleado of empleados) {
      const infoLaboral = empleado.informacion_laboral;
      if (!infoLaboral?.fecha_ingreso) continue;

      // Salario vigente al fin del semestre
      const salarioVigente = empleado.salarios.find(
        (s) =>
          s.estado === 'VIGENTE' &&
          s.fecha_vigencia_desde <= fechaFin
      );
      if (!salarioVigente) continue;

      const sueldoBasico = Number(salarioVigente.sueldo_basico);
      const asigFamiliar = salarioVigente.asignacion_familiar
        ? Number(salarioVigente.asignacion_familiar)
        : 0;

      // a. Meses computados
      const mesesComputados = calcularMesesComputados(
        infoLaboral.fecha_ingreso,
        fechaInicio,
        fechaFin,
        infoLaboral.fecha_ceses ?? null
      );

      if (mesesComputados <= 0) continue;

      // b. Sexto de gratificación
      const sextoGrati = round2((sueldoBasico + asigFamiliar) / 6);

      // c. Promedio feriados desde remuneraciones del semestre
      const remuneracionesSemestre = empleado.remuneraciones_mensuales;
      let promedioFeriados = 0;
      if (remuneracionesSemestre.length > 0) {
        const totalFeriados = remuneracionesSemestre.reduce(
          (acc, r) => acc + (r.feriados ? Number(r.feriados) : 0),
          0
        );
        promedioFeriados = round2(totalFeriados / 6);
      }

      // d. Remuneración computable mensual
      const rcMensual = round2(sueldoBasico + asigFamiliar + sextoGrati + promedioFeriados);

      // e. Monto CTS
      const montoCTS = round2((rcMensual * mesesComputados) / 6);

      // f. Banco y cuenta CTS
      const bancoCTS = empleado.informacion_bancaria?.banco_cts ?? null;
      const cuentaCTS = empleado.informacion_bancaria?.cuenta_cts ?? null;

      const nombreCompleto = `${empleado.apellido_paterno} ${empleado.apellido_materno} ${empleado.nombres}`.trim();

      detalles.push({
        periodo_id: 0, // se asigna después de crear el período
        empleado_id: empleado.id,
        dni: empleado.dni,
        nombres: nombreCompleto,
        cargo: infoLaboral.cargo_ocupacion,
        centro_costo: infoLaboral.area,
        fecha_ingreso: infoLaboral.fecha_ingreso,
        banco_cts: bancoCTS,
        cuenta_cts: cuentaCTS,
        meses_computados: mesesComputados,
        sueldo_basico: sueldoBasico,
        asig_familiar: asigFamiliar,
        sexto_grati: sextoGrati,
        promedio_feriados: promedioFeriados,
        rc_mensual: rcMensual,
        monto_cts: montoCTS,
        tasa_interes: null,
        monto_con_intereses: null,
        monto_depositado: null,
      });
    }

    // 5. Crear CTSPeriodo
    const periodo = await prisma.cTSPeriodo.create({
      data: {
        semestre,
        anio,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        estado: 'PENDIENTE',
        origen_datos: 'CALCULADO',
      },
    });

    // 6. createMany CTSEmpleado
    if (detalles.length > 0) {
      await prisma.cTSEmpleado.createMany({
        data: detalles.map((d) => ({
          periodo_id: periodo.id,
          empleado_id: d.empleado_id,
          dni: d.dni,
          nombres: d.nombres,
          cargo: d.cargo,
          centro_costo: d.centro_costo,
          fecha_ingreso: d.fecha_ingreso,
          banco_cts: d.banco_cts,
          cuenta_cts: d.cuenta_cts,
          meses_computados: d.meses_computados,
          sueldo_basico: d.sueldo_basico,
          asig_familiar: d.asig_familiar,
          sexto_grati: d.sexto_grati,
          promedio_feriados: d.promedio_feriados,
          rc_mensual: d.rc_mensual,
          monto_cts: d.monto_cts,
          tasa_interes: d.tasa_interes,
          monto_con_intereses: d.monto_con_intereses,
          monto_depositado: d.monto_depositado,
        })),
        skipDuplicates: true,
      });
    }

    const totalCTS = detalles.reduce((acc, d) => acc + d.monto_cts, 0);

    return {
      periodo: {
        id: periodo.id,
        semestre: periodo.semestre,
        anio: periodo.anio,
        estado: periodo.estado,
      },
      totalEmpleados: detalles.length,
      totalCTS: round2(totalCTS),
    };
  }

  // -------------------------------------------------------------------------
  // importarDesdeExcel
  // -------------------------------------------------------------------------

  static async importarDesdeExcel(
    buffer: Buffer,
    semestre: string,
    anio: number
  ): Promise<{
    periodo: { id: number; semestre: string; anio: number; estado: string };
    totalEmpleados: number;
    totalCTS: number;
  }> {
    // Verificar que no exista ya
    const existente = await prisma.cTSPeriodo.findUnique({
      where: { semestre_anio: { semestre, anio } },
    });
    if (existente) {
      const error = new Error(`Ya existe un período CTS para ${semestre} ${anio}`) as Error & { statusCode?: number };
      error.statusCode = 409;
      throw error;
    }

    // 1. Leer Excel
    const wb = xlsx.read(buffer);
    const sheetName = wb.SheetNames[0];
    if (!sheetName) throw new Error('El archivo Excel no contiene hojas');
    const ws = wb.Sheets[sheetName];
    if (!ws) throw new Error('El archivo Excel no contiene hojas');

    const rows: unknown[][] = xlsx.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];

    // 2. Detectar fila de header buscando 'DNI'
    let headerRowIndex = -1;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row && row.some((cell) => typeof cell === 'string' && cell.toString().trim().toUpperCase() === 'DNI')) {
        headerRowIndex = i;
        break;
      }
    }
    if (headerRowIndex === -1) throw new Error('No se encontró la fila de encabezado con "DNI" en el Excel');

    // 3. Iterar filas de datos
    const detalles: CTSEmpleadoRow[] = [];

    for (let i = headerRowIndex + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row) continue;

      // Saltar filas sin DNI o con ITEM null (índice 0 = ITEM, índice 2 = DNI)
      const itemVal = row[0];
      const dniVal = row[2];
      if (!dniVal || !itemVal) continue;

      const dni = String(dniVal).trim();
      if (!dni) continue;

      const nombres = parseCellString(row[3]) ?? '';
      const cargo = parseCellString(row[4]);
      const centroCosto = parseCellString(row[5]);
      const bancoCTS = parseCellString(row[7]);
      const cuentaCTS = parseCellString(row[8]);
      const mesesComputados = parseCellNumber(row[9]);
      const sueldoBasico = parseCellNumber(row[10]);
      const asigFamiliar = parseCellNumber(row[11]);
      const sextoGrati = parseCellNumber(row[12]);
      const promedioFeriados = parseCellNumber(row[13]);
      const rcMensual = parseCellNumber(row[14]);
      const montoCTS = parseCellNumber(row[15]);

      let tasaInteres: number | null = null;
      let montoConIntereses: number | null = null;
      if (row[16] !== null && row[16] !== undefined && row[16] !== '') {
        tasaInteres = parseCellNumber(row[16]);
      }
      if (row[17] !== null && row[17] !== undefined && row[17] !== '') {
        montoConIntereses = parseCellNumber(row[17]);
      }

      // Buscar empleado por DNI
      const empleadoBD = await prisma.empleado.findUnique({
        where: { dni },
        select: {
          id: true,
          informacion_laboral: { select: { fecha_ingreso: true } },
        },
      });

      detalles.push({
        periodo_id: 0,
        empleado_id: empleadoBD?.id ?? null,
        dni,
        nombres,
        cargo,
        centro_costo: centroCosto,
        fecha_ingreso: empleadoBD?.informacion_laboral?.fecha_ingreso ?? null,
        banco_cts: bancoCTS,
        cuenta_cts: cuentaCTS,
        meses_computados: mesesComputados,
        sueldo_basico: sueldoBasico,
        asig_familiar: asigFamiliar,
        sexto_grati: sextoGrati,
        promedio_feriados: promedioFeriados,
        rc_mensual: rcMensual,
        monto_cts: montoCTS,
        tasa_interes: tasaInteres,
        monto_con_intereses: montoConIntereses,
        monto_depositado: null,
      });
    }

    // Determinar rango de fechas para el semestre
    let fechaInicio: Date;
    let fechaFin: Date;
    if (semestre === 'MAYO') {
      fechaInicio = new Date(Date.UTC(anio - 1, 10, 1));
      fechaFin = new Date(Date.UTC(anio, 3, 30));
    } else {
      fechaInicio = new Date(Date.UTC(anio, 4, 1));
      fechaFin = new Date(Date.UTC(anio, 9, 31));
    }

    // 6. Crear CTSPeriodo
    const periodo = await prisma.cTSPeriodo.create({
      data: {
        semestre,
        anio,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        estado: 'PENDIENTE',
        origen_datos: 'IMPORTADO',
      },
    });

    // 7. createMany CTSEmpleado
    if (detalles.length > 0) {
      await prisma.cTSEmpleado.createMany({
        data: detalles.map((d) => ({
          periodo_id: periodo.id,
          empleado_id: d.empleado_id,
          dni: d.dni,
          nombres: d.nombres,
          cargo: d.cargo,
          centro_costo: d.centro_costo,
          fecha_ingreso: d.fecha_ingreso,
          banco_cts: d.banco_cts,
          cuenta_cts: d.cuenta_cts,
          meses_computados: d.meses_computados,
          sueldo_basico: d.sueldo_basico,
          asig_familiar: d.asig_familiar,
          sexto_grati: d.sexto_grati,
          promedio_feriados: d.promedio_feriados,
          rc_mensual: d.rc_mensual,
          monto_cts: d.monto_cts,
          tasa_interes: d.tasa_interes,
          monto_con_intereses: d.monto_con_intereses,
          monto_depositado: d.monto_depositado,
        })),
        skipDuplicates: true,
      });
    }

    const totalCTS = detalles.reduce((acc, d) => acc + d.monto_cts, 0);

    return {
      periodo: {
        id: periodo.id,
        semestre: periodo.semestre,
        anio: periodo.anio,
        estado: periodo.estado,
      },
      totalEmpleados: detalles.length,
      totalCTS: round2(totalCTS),
    };
  }

  // -------------------------------------------------------------------------
  // exportarExcel
  // -------------------------------------------------------------------------

  static async exportarExcel(periodoId: number): Promise<Buffer> {
    const periodo = await prisma.cTSPeriodo.findUnique({
      where: { id: periodoId },
      include: {
        detalle: {
          orderBy: { nombres: 'asc' },
        },
      },
    });

    if (!periodo) throw new Error(`Período CTS con id ${periodoId} no encontrado`);

    const MESES = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ];

    const mesInicio = MESES[periodo.fecha_inicio.getUTCMonth()];
    const anioInicio = periodo.fecha_inicio.getUTCFullYear();
    const mesFin = MESES[periodo.fecha_fin.getUTCMonth()];
    const anioFin = periodo.fecha_fin.getUTCFullYear();

    const headerRow = [
      'ITEM', '', 'DNI', 'TRABAJADOR', 'CARGO', 'CENTRO DE COSTO', '',
      'BANCO', 'CUENTA', 'MES.COMP.',
      'SUELDO', 'ASIG. FAMIL.', '1/6 GRATIF.', 'Promedio de feriados',
      'REMUNER. COMPUTAB', 'TOTAL C.T.S.', 'TASA DE INTERES', 'TOTAL C.T.S. con intereses',
    ];

    const aoa: unknown[][] = [
      ['TECNOLOGIAS ECOLOGICAS PRISMA SAC'],
      [],
      ['', `CALCULO CTS SEMESTRE ${mesInicio} ${anioInicio} - ${mesFin} ${anioFin}`],
      [],
      [],
      headerRow,
      [],
    ];

    let item = 1;
    let totalSueldoBasico = 0;
    let totalAsigFamiliar = 0;
    let totalSextoGrati = 0;
    let totalPromedioFeriados = 0;
    let totalRcMensual = 0;
    let totalMontoCTS = 0;
    let totalMontoConIntereses = 0;

    for (const emp of periodo.detalle) {
      const sueldoBasico = Number(emp.sueldo_basico);
      const asigFamiliar = Number(emp.asig_familiar);
      const sextoGrati = Number(emp.sexto_grati);
      const promedioFeriados = Number(emp.promedio_feriados);
      const rcMensual = Number(emp.rc_mensual);
      const montoCTS = Number(emp.monto_cts);
      const tasaInteres = emp.tasa_interes ? Number(emp.tasa_interes) : null;
      const montoConIntereses = emp.monto_con_intereses ? Number(emp.monto_con_intereses) : null;

      totalSueldoBasico += sueldoBasico;
      totalAsigFamiliar += asigFamiliar;
      totalSextoGrati += sextoGrati;
      totalPromedioFeriados += promedioFeriados;
      totalRcMensual += rcMensual;
      totalMontoCTS += montoCTS;
      if (montoConIntereses) totalMontoConIntereses += montoConIntereses;

      aoa.push([
        item++,
        '',
        emp.dni,
        emp.nombres,
        emp.cargo ?? '',
        emp.centro_costo ?? '',
        '',
        emp.banco_cts ?? '',
        emp.cuenta_cts ?? '',
        Number(emp.meses_computados),
        sueldoBasico,
        asigFamiliar,
        sextoGrati,
        promedioFeriados,
        rcMensual,
        montoCTS,
        tasaInteres,
        montoConIntereses,
      ]);
    }

    // Fila de totales
    aoa.push([
      'TOTAL', '', '', '', '', '', '', '', '',
      '',
      round2(totalSueldoBasico),
      round2(totalAsigFamiliar),
      round2(totalSextoGrati),
      round2(totalPromedioFeriados),
      round2(totalRcMensual),
      round2(totalMontoCTS),
      '',
      totalMontoConIntereses > 0 ? round2(totalMontoConIntereses) : null,
    ]);

    const ws = xlsx.utils.aoa_to_sheet(aoa);
    const wbOut = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wbOut, ws, 'CTS');

    const buffer = xlsx.write(wbOut, { type: 'buffer', bookType: 'xlsx' });
    return buffer as Buffer;
  }

  // -------------------------------------------------------------------------
  // getEmpleadosByPeriodo
  // -------------------------------------------------------------------------

  static async getEmpleadosByPeriodo(periodoId: number): Promise<{
    id: number;
    semestre: string;
    anio: number;
    fecha_inicio: Date;
    fecha_fin: Date;
    fecha_deposito: Date | null;
    estado: string;
    origen_datos: string;
    observaciones: string | null;
    detalle: {
      id: number;
      dni: string;
      nombres: string;
      cargo: string | null;
      centro_costo: string | null;
      fecha_ingreso: Date | null;
      banco_cts: string | null;
      cuenta_cts: string | null;
      meses_computados: number;
      sueldo_basico: number;
      asig_familiar: number;
      sexto_grati: number;
      promedio_feriados: number;
      rc_mensual: number;
      monto_cts: number;
      tasa_interes: number | null;
      monto_con_intereses: number | null;
      monto_depositado: number | null;
    }[];
  }> {
    const periodo = await prisma.cTSPeriodo.findUnique({
      where: { id: periodoId },
      include: {
        detalle: {
          orderBy: { nombres: 'asc' },
        },
      },
    });

    if (!periodo) throw new Error(`Período CTS con id ${periodoId} no encontrado`);

    return {
      id: periodo.id,
      semestre: periodo.semestre,
      anio: periodo.anio,
      fecha_inicio: periodo.fecha_inicio,
      fecha_fin: periodo.fecha_fin,
      fecha_deposito: periodo.fecha_deposito,
      estado: periodo.estado,
      origen_datos: periodo.origen_datos,
      observaciones: periodo.observaciones,
      detalle: periodo.detalle.map((emp) => ({
        id: emp.id,
        dni: emp.dni,
        nombres: emp.nombres,
        cargo: emp.cargo,
        centro_costo: emp.centro_costo,
        fecha_ingreso: emp.fecha_ingreso,
        banco_cts: emp.banco_cts,
        cuenta_cts: emp.cuenta_cts,
        meses_computados: Number(emp.meses_computados),
        sueldo_basico: Number(emp.sueldo_basico),
        asig_familiar: Number(emp.asig_familiar),
        sexto_grati: Number(emp.sexto_grati),
        promedio_feriados: Number(emp.promedio_feriados),
        rc_mensual: Number(emp.rc_mensual),
        monto_cts: Number(emp.monto_cts),
        tasa_interes: emp.tasa_interes ? Number(emp.tasa_interes) : null,
        monto_con_intereses: emp.monto_con_intereses ? Number(emp.monto_con_intereses) : null,
        monto_depositado: emp.monto_depositado ? Number(emp.monto_depositado) : null,
      })),
    };
  }

  // -------------------------------------------------------------------------
  // getPeriodos
  // -------------------------------------------------------------------------

  static async getPeriodos(): Promise<CTSPeriodoResumen[]> {
    const periodos = await prisma.cTSPeriodo.findMany({
      orderBy: [{ anio: 'desc' }, { semestre: 'asc' }],
      include: {
        detalle: {
          select: {
            id: true,
            monto_cts: true,
          },
        },
      },
    });

    return periodos.map((p) => ({
      id: p.id,
      semestre: p.semestre,
      anio: p.anio,
      fecha_inicio: p.fecha_inicio,
      fecha_fin: p.fecha_fin,
      fecha_deposito: p.fecha_deposito,
      estado: p.estado,
      origen_datos: p.origen_datos,
      observaciones: p.observaciones,
      created_at: p.created_at,
      updated_at: p.updated_at,
      total_empleados: p.detalle.length,
      total_cts: round2(p.detalle.reduce((acc, d) => acc + Number(d.monto_cts), 0)),
    }));
  }

  // -------------------------------------------------------------------------
  // deletePeriodo
  // -------------------------------------------------------------------------

  static async deletePeriodo(periodoId: number): Promise<{ mensaje: string }> {
    const periodo = await prisma.cTSPeriodo.findUnique({
      where: { id: periodoId },
      select: { id: true, estado: true, semestre: true, anio: true },
    });

    if (!periodo) throw new Error(`Período CTS con id ${periodoId} no encontrado`);

    if (periodo.estado !== 'PENDIENTE') {
      const error = new Error(
        `No se puede eliminar el período ${periodo.semestre} ${periodo.anio} porque su estado es "${periodo.estado}". Solo se pueden eliminar períodos en estado PENDIENTE.`
      ) as Error & { statusCode?: number };
      error.statusCode = 400;
      throw error;
    }

    await prisma.cTSPeriodo.delete({ where: { id: periodoId } });

    return { mensaje: `Período CTS ${periodo.semestre} ${periodo.anio} eliminado correctamente.` };
  }
}

