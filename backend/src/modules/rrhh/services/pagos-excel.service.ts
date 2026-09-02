import ExcelJS from 'exceljs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// AFP code mapping: 0=SNP, 1=HABITAT, 2=INTEGRA, 3=PROFUTURO, 4=PRIMA
const AFP_CODIGOS: Record<string, number> = {
  HABITAT:   1,
  INTEGRA:   2,
  PROFUTURO: 3,
  PRIMA:     4,
};

// AFP tasa column in the tasas section (rows 6-18)
// U = labels, V = HABITAT, W = INTEGRA, X = PROFUTURO, Y = PRIMA
const AFP_TASA_COL: Record<number, string> = {
  1: 'V',
  2: 'W',
  3: 'X',
  4: 'Y',
};

// Row layout constants
const FILA_TASAS_SNP       = 8;
const FILA_TASAS_FP        = 11;
const FILA_TASAS_SEGURO    = 13;
const FILA_TASAS_COMIS_MIX = 14;
const FILA_TASAS_COMIS_RA  = 15;
const FILA_TASAS_TOTAL_M   = 17;
const FILA_TASAS_LEGALES   = 21;  // R21 = SNP rate, AG21 = ESSALUD rate
const FILA_CAB_1           = 22;  // first detalle header row
const FILA_INICIO_DATOS    = 26;  // data starts here

export class PagosExcelService {

  static async generarPlanillaExcel(mes: number, anio: number): Promise<Buffer> {
    const fechaRef = new Date(anio, mes, 0);

    const [registros, configVigente, afpTasas] = await Promise.all([
      prisma.remuneracionMensual.findMany({
        where: { mes, anio },
        orderBy: [{ apellido_paterno: 'asc' }, { apellido_materno: 'asc' }, { nombres: 'asc' }]
      }),
      prisma.payrollConfig.findFirst({
        where: {
          vigente_desde: { lte: fechaRef },
          OR: [{ vigente_hasta: null }, { vigente_hasta: { gte: fechaRef } }]
        },
        orderBy: { vigente_desde: 'desc' }
      }),
      prisma.afpTasa.findMany({
        where: {
          vigencia_desde: { lte: fechaRef },
          OR: [{ vigencia_hasta: null }, { vigencia_hasta: { gte: fechaRef } }]
        },
        orderBy: { vigencia_desde: 'desc' }
      })
    ]);

    if (registros.length === 0) {
      throw new Error(`No se encontraron registros de planilla para ${mes}/${anio}`);
    }

    const empleadoIds = registros
      .map(r => r.empleado_id)
      .filter((id): id is number => id !== null);

    const [fondosPensionList, infoLaboralList] = await Promise.all([
      prisma.fondosPension.findMany({ where: { empleado_id: { in: empleadoIds } } }),
      prisma.informacionLaboral.findMany({ where: { empleado_id: { in: empleadoIds } } })
    ]);

    const fondosMap = new Map(fondosPensionList.map(f => [f.empleado_id, f]));
    const laboralMap = new Map(infoLaboralList.map(l => [l.empleado_id, l]));

    // Build AFP tasas map (latest rate per AFP, case-insensitive)
    const afpTasaMap = new Map<string, typeof afpTasas[number]>();
    for (const tasa of afpTasas) {
      const key = tasa.afp_nombre.toUpperCase();
      if (!afpTasaMap.has(key)) afpTasaMap.set(key, tasa);
    }

    const tasasLegales = (configVigente?.tasas_legales ?? {}) as Record<string, unknown>;
    const tasaSnp     = typeof tasasLegales['snp_onp'] === 'number' ? tasasLegales['snp_onp'] : 0.13;
    const tasaEssalud = typeof tasasLegales['essalud'] === 'number' ? tasasLegales['essalud'] : 0.09;
    const mesNombre   = this.obtenerNombreMes(mes);

    const workbook  = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Hoja1');

    // ── Título ────────────────────────────────────────────────────────────────
    worksheet.mergeCells('A1:AN1');
    const titulo = worksheet.getCell('A1');
    titulo.value     = `PLANILLA DE REMUNERACIONES - ${mesNombre.toUpperCase()} ${anio}`;
    titulo.font      = { size: 14, bold: true };
    titulo.alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(1).height = 28;

    // ── Sección tasas AFP (filas 6-18, columnas U-Y) ──────────────────────────
    this.escribirSeccionAfpTasas(worksheet, afpTasaMap);

    // ── Tasas legales en fila 21 (usadas por fórmulas) ────────────────────────
    worksheet.getCell(`R${FILA_TASAS_LEGALES}`).value  = tasaSnp;
    worksheet.getCell(`R${FILA_TASAS_LEGALES}`).numFmt = '0.00%';
    worksheet.getCell(`AG${FILA_TASAS_LEGALES}`).value  = tasaEssalud;
    worksheet.getCell(`AG${FILA_TASAS_LEGALES}`).numFmt = '0.00%';

    // ── Cabeceras tabla detalle (filas 22-24, columnas A-AI) ──────────────────
    this.escribirCabecerasDetalle(worksheet);

    // ── Cabeceras tabla resumen (fila 24, columnas AL-AW) ─────────────────────
    this.escribirCabecerasResumen(worksheet);

    // ── Filas de datos (desde fila 26) ────────────────────────────────────────
    registros.forEach((registro, i) => {
      const fila   = FILA_INICIO_DATOS + i;
      const fondos = registro.empleado_id ? (fondosMap.get(registro.empleado_id) ?? null) : null;
      const laboral = registro.empleado_id ? (laboralMap.get(registro.empleado_id) ?? null) : null;

      // Si tiene nombre AFP → es AFP (código 1-4); si no → SNP (código 0)
      const afpNombre = fondos?.afp_nombre?.toUpperCase() ?? '';
      const afpCodigo = afpNombre ? (AFP_CODIGOS[afpNombre] ?? 0) : 0;

      this.escribirFilaDetalle(worksheet, fila, i + 1, registro, afpCodigo);
      this.escribirFilaResumen(worksheet, fila, registro, fondos, laboral);
    });

    // ── Fila de totales ───────────────────────────────────────────────────────
    const filaTotal = FILA_INICIO_DATOS + registros.length;
    this.escribirFilaTotales(worksheet, filaTotal, FILA_INICIO_DATOS, registros.length);

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: FILA_INICIO_DATOS - 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  // ── Sección de tasas AFP ──────────────────────────────────────────────────

  private static escribirSeccionAfpTasas(
    worksheet: ExcelJS.Worksheet,
    afpTasaMap: Map<string, { fp: unknown; seguro: unknown; comision_ra: unknown; comision_mixta: unknown }>
  ): void {
    const AFP_COLS  = ['V', 'W', 'X', 'Y'] as const;
    const AFP_NAMES = ['HABITAT', 'INTEGRA', 'PROFUTURO', 'PRIMA'] as const;

    const borde = {
      top: { style: 'thin' as const }, left: { style: 'thin' as const },
      bottom: { style: 'thin' as const }, right: { style: 'thin' as const }
    };
    const estCab = (bold = false) => ({
      font: { size: 9, bold },
      alignment: { vertical: 'middle' as const, horizontal: 'center' as const },
      border: borde,
      fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: bold ? 'BDD7EE' : 'DDEBF7' } }
    });

    // Fila 6: encabezado de sección + nombres AFP
    const hdr = worksheet.getCell('U6');
    hdr.value = 'SISTEMA PENSIONARIO';
    Object.assign(hdr, estCab(true));

    AFP_NAMES.forEach((nombre, j) => {
      const c = worksheet.getCell(`${AFP_COLS[j]}6`);
      c.value = nombre;
      Object.assign(c, estCab(true));
    });

    // Fila 8: SNP (tasa de referencia en V8)
    const snpLabel = worksheet.getCell('U8');
    snpLabel.value = 'SNP';
    Object.assign(snpLabel, estCab(false));
    const snpVal = worksheet.getCell('V8');
    snpVal.value  = 0.13;
    snpVal.numFmt = '0.00%';
    Object.assign(snpVal, estCab(false));

    // Filas 11-18: tasas individuales de cada AFP
    const FILAS_TASA: { fila: number; label: string; campo: string | null; bold?: boolean }[] = [
      { fila: FILA_TASAS_FP,        label: 'F.P.',       campo: 'fp' },
      { fila: 12,                    label: 'I.P.S.S.',   campo: null },
      { fila: FILA_TASAS_SEGURO,    label: 'SEGURO',     campo: 'seguro' },
      { fila: FILA_TASAS_COMIS_MIX, label: 'COMIS MIX',  campo: 'comision_mixta' },
      { fila: FILA_TASAS_COMIS_RA,  label: 'COMIS R.A.', campo: 'comision_ra' },
      { fila: 16,                    label: 'TOTAL',      campo: '_total_ra', bold: true },
      { fila: FILA_TASAS_TOTAL_M,   label: 'TOTAL M.',   campo: '_total_m',  bold: true },
      { fila: 18,                    label: 'TOTAL R.',   campo: '_total_r',  bold: true },
    ];

    for (const ft of FILAS_TASA) {
      const labelCell = worksheet.getCell(`U${ft.fila}`);
      labelCell.value = ft.label;
      Object.assign(labelCell, estCab(ft.bold ?? false));

      AFP_NAMES.forEach((nombre, j) => {
        const col  = AFP_COLS[j];
        const tasa = afpTasaMap.get(nombre);
        let valor  = 0;

        if (ft.campo !== null && tasa) {
          const fp  = Number(tasa.fp);
          const seg = Number(tasa.seguro);
          const ra  = Number(tasa.comision_ra);
          const mix = Number(tasa.comision_mixta);
          switch (ft.campo) {
            case 'fp':            valor = fp; break;
            case 'seguro':        valor = seg; break;
            case 'comision_mixta': valor = mix; break;
            case 'comision_ra':   valor = ra; break;
            case '_total_ra':     valor = fp + seg + ra; break;
            case '_total_m':      valor = fp + seg + mix; break;
            case '_total_r':      valor = fp + seg + ra; break;
          }
        }

        const c = worksheet.getCell(`${col}${ft.fila}`);
        c.value  = valor;
        c.numFmt = '0.0000';
        Object.assign(c, estCab(ft.bold ?? false));
      });
    }
  }

  // ── Cabeceras tabla detalle ───────────────────────────────────────────────

  private static escribirCabecerasDetalle(worksheet: ExcelJS.Worksheet): void {
    const est = {
      font: { bold: true, size: 9 },
      alignment: { vertical: 'middle' as const, horizontal: 'center' as const, wrapText: true },
      border: {
        top: { style: 'thin' as const }, left: { style: 'thin' as const },
        bottom: { style: 'thin' as const }, right: { style: 'thin' as const }
      },
      fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'D9E1F2' } }
    };

    // Columnas de una sola fila (solo fila 22)
    const unaFila: Array<{ col: string; label: string; width: number }> = [
      { col: 'A',  label: 'ITEM',                width: 6  },
      { col: 'B',  label: 'APELLIDOS Y NOMBRES', width: 35 },
      { col: 'C',  label: 'SISTEMA PENSIONARIO', width: 16 },
      { col: 'I',  label: 'FERIADOS',            width: 11 },
      { col: 'J',  label: 'HORAS EXTRAS',        width: 12 },
      { col: 'K',  label: 'GRATIF',              width: 11 },
      { col: 'N',  label: 'VACAC.',              width: 11 },
      { col: 'R',  label: 'F.PENS',              width: 12 },
      { col: 'T',  label: '5ta categ',           width: 11 },
      { col: 'U',  label: 'A.F.P.',              width: 12 },
      { col: 'V',  label: 'F.P.',                width: 11 },
      { col: 'W',  label: 'SEGURO',              width: 11 },
      { col: 'AC', label: 'PRESTAMOS',           width: 11 },
      { col: 'AD', label: 'TARDANZAS',           width: 11 },
      { col: 'AG', label: 'ESSALUD',             width: 12 },
      { col: 'AH', label: 'REINTEGROS',          width: 12 },
      { col: 'AJ', label: 'SUELDO BASE',         width: 13 },
      { col: 'AK', label: 'DSCTO. DIAS',         width: 13 },
      { col: 'AL', label: 'BONO VUELTAS',        width: 13 },
      { col: 'AM', label: 'SUELDO REAL',         width: 13 },
      { col: 'AN', label: 'DIAS DOBLE T.',       width: 13 },
    ];

    // Columnas que fusionan filas 22-23
    const dosFila: Array<{ col: string; label: string; width: number }> = [
      { col: 'D',  label: '0=SNP / 1=AFP',       width: 11 },
      { col: 'E',  label: 'FECHA PAGO',           width: 12 },
      { col: 'F',  label: 'TOTAL DIAS',           width: 11 },
      { col: 'G',  label: 'REMUN. BASICO',        width: 13 },
      { col: 'H',  label: 'ASIG. FAMIL.',         width: 12 },
      { col: 'L',  label: 'GRAT TRUNCAS',         width: 13 },
      { col: 'M',  label: 'VACAC. TRUNCAS',       width: 14 },
      { col: 'P',  label: 'BONIFIC. EXTRAORD.',   width: 14 },
      { col: 'Q',  label: 'TOTAL REMUN.',         width: 13 },
      { col: 'X',  label: 'COMIS REMUN',          width: 12 },
      { col: 'Y',  label: 'COMIS MIXTA',          width: 12 },
      { col: 'Z',  label: 'AFP TOTAL',            width: 12 },
      { col: 'AA', label: 'DSCTO. JUDICIAL',      width: 13 },
      { col: 'AB', label: 'DESCTO INASIST.',      width: 14 },
      { col: 'AE', label: 'TOTAL DSCTO',          width: 13 },
      { col: 'AF', label: 'NETO A PAGAR',         width: 13 },
      { col: 'AI', label: 'TOTAL APORTES',        width: 13 },
    ];

    // Columna que fusiona filas 22-24
    const tresFila: Array<{ col: string; label: string; width: number }> = [
      { col: 'O', label: 'BONIFIC. EXTRAORD. TRUNCA', width: 14 },
    ];

    for (const h of unaFila) {
      const cell = worksheet.getCell(`${h.col}${FILA_CAB_1}`);
      cell.value = h.label;
      Object.assign(cell, est);
      worksheet.getColumn(h.col).width = h.width;
    }

    for (const h of dosFila) {
      worksheet.mergeCells(`${h.col}${FILA_CAB_1}:${h.col}${FILA_CAB_1 + 1}`);
      const cell = worksheet.getCell(`${h.col}${FILA_CAB_1}`);
      cell.value = h.label;
      Object.assign(cell, est);
      worksheet.getColumn(h.col).width = h.width;
    }

    for (const h of tresFila) {
      worksheet.mergeCells(`${h.col}${FILA_CAB_1}:${h.col}${FILA_CAB_1 + 2}`);
      const cell = worksheet.getCell(`${h.col}${FILA_CAB_1}`);
      cell.value = h.label;
      Object.assign(cell, est);
      worksheet.getColumn(h.col).width = h.width;
    }

    worksheet.getRow(FILA_CAB_1).height     = 30;
    worksheet.getRow(FILA_CAB_1 + 1).height = 15;
    worksheet.getRow(FILA_CAB_1 + 2).height = 15;
  }

  // ── Cabeceras tabla resumen ───────────────────────────────────────────────

  private static escribirCabecerasResumen(worksheet: ExcelJS.Worksheet): void {
    const est = {
      font: { bold: true, size: 9 },
      alignment: { vertical: 'middle' as const, horizontal: 'center' as const, wrapText: true },
      border: {
        top: { style: 'thin' as const }, left: { style: 'thin' as const },
        bottom: { style: 'thin' as const }, right: { style: 'thin' as const }
      },
      fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'E2EFDA' } }
    };

    const cabeceras: Array<{ col: string; label: string; width: number }> = [
      { col: 'AO', label: 'F. INGRESO',   width: 13 },
      { col: 'AP', label: 'OCUPACION',    width: 24 },
      { col: 'AQ', label: 'VACACIONES',   width: 12 },
      { col: 'AR', label: 'VACACIONES',   width: 12 },
      { col: 'AS', label: 'AFP',          width: 12 },
      { col: 'AT', label: 'DNI',          width: 10 },
      { col: 'AU', label: 'SCUI - SPP',   width: 14 },
      { col: 'AV', label: 'NETO A PAGAR', width: 14 },
      { col: 'AW', label: 'F. CESE',      width: 13 },
      { col: 'AX', label: 'Comision',     width: 12 },
      { col: 'AY', label: 'F.I SPP',      width: 13 },
      { col: 'AZ', label: 'AREA',         width: 24 },
    ];

    const FILA_CAB_RESUMEN = FILA_CAB_1 + 2; // fila 24
    for (const h of cabeceras) {
      const cell = worksheet.getCell(`${h.col}${FILA_CAB_RESUMEN}`);
      cell.value = h.label;
      Object.assign(cell, est);
      worksheet.getColumn(h.col).width = h.width;
    }
  }

  // ── Fila de datos — tabla detalle ─────────────────────────────────────────

  private static escribirFilaDetalle(
    worksheet: ExcelJS.Worksheet,
    fila: number,
    item: number,
    registro: {
      apellidos_nombres: string;
      tipo_pension: string | null;
      fecha_pago: Date | null;
      total_dias: number | null;
      remun_basico: unknown; asig_familiar: unknown; feriados: unknown;
      horas_extras: unknown; grati: unknown; grati_truncas: unknown;
      vacac: unknown; vacac_truncas: unknown;
       bonific_extraord_remun: unknown; bonific_extraord_trunca: unknown;
       total_remun: unknown; afp: unknown; fp: unknown; seguro: unknown;
       comis_remun: unknown; comis_mixta: unknown; afp_total: unknown;
       quinta_categoria: unknown; dscto_judicial: unknown;
       descto_inasist: unknown; prestamos: unknown; tardanzas: unknown; reintegros: unknown; reintegros_bonificacion: unknown;
       total_dscto: unknown; neto_pagar: unknown; essalud: unknown;
       total_aportes: unknown; sueldo_base: unknown; sueldo_real: unknown;
       descuento_dias: unknown; bono_vueltas: unknown; tipo_unidad_tareo: string | null;
    },
    afpCodigo: number
  ): void {
    const row    = worksheet.getRow(fila);
    const esSNP  = afpCodigo === 0;
    const base   = `AJ${fila}`;

    const n = (v: unknown) => Number(v) || 0;

    // --- Identificación ---
    row.getCell('A').value = item;
    row.getCell('B').value = registro.apellidos_nombres;
    row.getCell('C').value = registro.tipo_pension || '';
    row.getCell('D').value = afpCodigo;
    if (registro.fecha_pago) {
      const fp = new Date(registro.fecha_pago);
      const d  = String(fp.getUTCDate()).padStart(2, '0');
      const m  = String(fp.getUTCMonth() + 1).padStart(2, '0');
      const y  = fp.getUTCFullYear();
      row.getCell('E').value = `${d}/${m}/${y}`;
    }
    row.getCell('F').value = registro.total_dias ?? 0;

    // --- Ingresos ---
    row.getCell('G').value = { formula: `=ROUND((AJ${fila}/30)*F${fila},2)`, result: n(registro.remun_basico) };
    row.getCell('H').value = n(registro.asig_familiar);
    row.getCell('I').value = n(registro.feriados);
    row.getCell('J').value = n(registro.horas_extras);
    row.getCell('K').value = n(registro.grati);
    row.getCell('L').value = n(registro.grati_truncas);
    row.getCell('M').value = n(registro.vacac_truncas);
    row.getCell('N').value = n(registro.vacac);

    // O: BONIFIC. EXTRAORD. TRUNCA = GRAT TRUNCAS * 0.09
    row.getCell('O').value = { formula: `=ROUND(L${fila}*0.09,2)`, result: n(registro.bonific_extraord_trunca) };

    // P: BONIFIC. EXTRAORD. = GRATIF * 0.09
    row.getCell('P').value = {
      formula: `=ROUND(K${fila}*0.09,2)+AO${fila}`,
      result: n(registro.bonific_extraord_remun) + n(registro.reintegros_bonificacion)
    };

    // Q: TOTAL REMUN. = SUM(G:P)
    row.getCell('Q').value = { formula: `=SUM(G${fila}:P${fila})`, result: n(registro.total_remun) };

    // --- Descuentos previsionales ---
    // R: F.PENS (SNP/ONP)
    row.getCell('R').value = {
      formula: `=ROUND(IF(D${fila}=0,AJ${fila}*$R$${FILA_TASAS_LEGALES},0),2)`,
      result:  esSNP ? n(registro.afp) : 0
    };

    // T: 5ta categoría
    row.getCell('T').value = n(registro.quinta_categoria);

    // U: A.F.P. total (basado en TOTAL M. del AFP correspondiente)
    row.getCell('U').value = {
      formula: `=IF(D${fila}=1,$V$${FILA_TASAS_TOTAL_M}*${base},IF(D${fila}=2,$W$${FILA_TASAS_TOTAL_M}*${base},IF(D${fila}=3,$X$${FILA_TASAS_TOTAL_M}*${base},IF(D${fila}=4,$Y$${FILA_TASAS_TOTAL_M}*${base},0))))`,
      result:  esSNP ? 0 : n(registro.afp_total)
    };

    // V: F.P. (fondo de pensión)
    row.getCell('V').value = {
      formula: `=ROUND(IF(D${fila}=1,$V$${FILA_TASAS_FP}*${base},IF(D${fila}=2,$W$${FILA_TASAS_FP}*${base},IF(D${fila}=3,$X$${FILA_TASAS_FP}*${base},IF(D${fila}=4,$Y$${FILA_TASAS_FP}*${base},0)))),2)`,
      result:  esSNP ? 0 : n(registro.fp)
    };

    // W: SEGURO
    row.getCell('W').value = {
      formula: `=ROUND(IF(D${fila}=1,$V$${FILA_TASAS_SEGURO}*${base},IF(D${fila}=2,$W$${FILA_TASAS_SEGURO}*${base},IF(D${fila}=3,$X$${FILA_TASAS_SEGURO}*${base},IF(D${fila}=4,$Y$${FILA_TASAS_SEGURO}*${base},0)))),2)`,
      result:  esSNP ? 0 : n(registro.seguro)
    };

    // X: COMIS REMUN (comisión remuneración variable)
    row.getCell('X').value = {
      formula: `=ROUND(IF(D${fila}=1,$V$${FILA_TASAS_COMIS_RA}*${base},IF(D${fila}=2,$W$${FILA_TASAS_COMIS_RA}*${base},IF(D${fila}=3,$X$${FILA_TASAS_COMIS_RA}*${base},IF(D${fila}=4,$Y$${FILA_TASAS_COMIS_RA}*${base},0)))),2)`,
      result:  esSNP ? 0 : n(registro.comis_remun)
    };

    // Y: COMIS MIXTA
    row.getCell('Y').value = {
      formula: `=ROUND(IF(D${fila}=1,$V$${FILA_TASAS_COMIS_MIX}*${base},IF(D${fila}=2,$W$${FILA_TASAS_COMIS_MIX}*${base},IF(D${fila}=3,$X$${FILA_TASAS_COMIS_MIX}*${base},IF(D${fila}=4,$Y$${FILA_TASAS_COMIS_MIX}*${base},0)))),2)`,
      result:  esSNP ? 0 : n(registro.comis_mixta)
    };

    // Z: AFP TOTAL = F.P + SEGURO + COMIS REMUN + COMIS MIXTA
    row.getCell('Z').value = {
      formula: `=V${fila}+W${fila}+X${fila}+Y${fila}`,
      result:  esSNP ? 0 : n(registro.afp_total)
    };

    row.getCell('AA').value = n(registro.dscto_judicial);
    row.getCell('AB').value = n(registro.descto_inasist);
    row.getCell('AC').value = n(registro.prestamos);
    row.getCell('AD').value = n(registro.tardanzas);
    row.getCell('AH').value = n(registro.reintegros);

    // AE: TOTAL DSCTO = F.PENS + 5ta categ + AFP TOTAL + judicial + inasist + préstamos + tardanzas
    row.getCell('AE').value = {
      formula: `=R${fila}+T${fila}+Z${fila}+AA${fila}+AB${fila}+AC${fila}+AD${fila}+AH${fila}`,
      result:  n(registro.total_dscto)
    };

    // AF: NETO A PAGAR
    row.getCell('AF').value = {
      formula: `=Q${fila}-AA${fila}-AB${fila}-Z${fila}-R${fila}-T${fila}-AC${fila}-AD${fila}-AH${fila}`,
      result:  n(registro.neto_pagar)
    };

    // AG: ESSALUD (aporte empleador)
    row.getCell('AG').value = {
      formula: `=ROUND(IF(AJ${fila}>0,AJ${fila}*$AG$${FILA_TASAS_LEGALES},0),2)`,
      result:  n(registro.essalud)
    };

    // AI: TOTAL APORTES = ESSALUD
    row.getCell('AI').value = { formula: `=AG${fila}`, result: n(registro.total_aportes) };

    // AJ: SUELDO BASE (base para cálculos previsionales AFP/SNP/ESSALUD)
    row.getCell('AJ').value = n(registro.sueldo_base);

    const tasaVuelta = registro.tipo_unidad_tareo?.toUpperCase() === 'COMPACTADOR'
      ? 65
      : registro.tipo_unidad_tareo?.toUpperCase() === 'BARANDA'
        ? 60
        : 40;

    row.getCell('AK').value = {
      formula: `=ROUND(MAX(0,(AJ${fila}/30)*(30-F${fila}-AN${fila})),2)`,
      result: n(registro.descuento_dias)
    };
    row.getCell('AL').value = {
      formula: `=ROUND(AN${fila}*${tasaVuelta},2)`,
      result: n(registro.bono_vueltas)
    };
    row.getCell('AM').value = { formula: `=AJ${fila}-AK${fila}+AL${fila}`, result: n(registro.sueldo_real) };
    row.getCell('AN').value = {
      formula: `=ROUND(IF(${tasaVuelta}>0,AL${fila}/${tasaVuelta},0),0)`,
      result: tasaVuelta > 0 ? Math.round((n(registro.bono_vueltas) / tasaVuelta) || 0) : 0
    };
    row.getCell('AO').value = n(registro.reintegros_bonificacion);

    // Formato numérico monetario
    const colsNum = ['G','H','I','J','K','L','M','N','O','P','Q','R','T','U','V','W','X','Y','Z',
                     'AA','AB','AC','AD','AE','AF','AG','AH','AI','AJ','AK','AL','AM','AO'];
    for (const col of colsNum) {
      row.getCell(col).numFmt = '#,##0.00';
    }

    row.height = 18;
  }

  // ── Fila de datos — tabla resumen ─────────────────────────────────────────

  private static escribirFilaResumen(
    worksheet: ExcelJS.Worksheet,
    fila: number,
    registro: { dni: string; neto_pagar: unknown },
    fondos: { afp_nombre: string | null; numero_cuspp: string | null; fecha_afiliacion: Date | null; comision_porcentaje: unknown } | null,
    laboral: { cargo_ocupacion: string; ubicacion: string; fecha_ingreso: Date; fecha_ceses: Date | null } | null
  ): void {
    const row = worksheet.getRow(fila);

    if (laboral?.fecha_ingreso) {
      row.getCell('AO').value  = new Date(laboral.fecha_ingreso);
      row.getCell('AO').numFmt = 'dd/mm/yyyy';
    }

    row.getCell('AP').value = laboral?.cargo_ocupacion || '';
    row.getCell('AQ').value = ''; // vacaciones (ingreso manual)
    row.getCell('AR').value = ''; // vacaciones (ingreso manual)
    row.getCell('AS').value = fondos?.afp_nombre || '';
    row.getCell('AT').value = registro.dni || '';
    row.getCell('AU').value = fondos?.numero_cuspp || '';

    // AS: NETO A PAGAR = TOTAL REMUN - F.PENS - AFP TOTAL
    row.getCell('AV').value  = { formula: `=Q${fila}-R${fila}-Z${fila}`, result: Number(registro.neto_pagar) || 0 };
    row.getCell('AV').numFmt = '#,##0.00';

    if (laboral?.fecha_ceses) {
      row.getCell('AW').value  = new Date(laboral.fecha_ceses);
      row.getCell('AW').numFmt = 'dd/mm/yyyy';
    }

    if (fondos?.comision_porcentaje !== null && fondos?.comision_porcentaje !== undefined) {
      row.getCell('AX').value  = Number(fondos.comision_porcentaje);
      row.getCell('AX').numFmt = '0.0000';
    }

    if (fondos?.fecha_afiliacion) {
      row.getCell('AY').value  = new Date(fondos.fecha_afiliacion);
      row.getCell('AY').numFmt = 'dd/mm/yyyy';
    }

    row.getCell('AZ').value = laboral?.ubicacion || '';
  }

  // ── Fila de totales ───────────────────────────────────────────────────────

  private static escribirFilaTotales(
    worksheet: ExcelJS.Worksheet,
    filaTotal: number,
    filaInicio: number,
    cantRegistros: number
  ): void {
    const filaFin = filaInicio + cantRegistros - 1;
    const row     = worksheet.getRow(filaTotal);

    row.getCell('B').value     = 'TOTALES';
    row.getCell('B').font      = { bold: true };
    row.getCell('B').alignment = { horizontal: 'right' };

    const colsSuma = ['F','G','H','I','J','K','L','M','N','O','P','Q','R','T','U','V','W','X','Y',
                      'Z','AA','AB','AC','AD','AE','AF','AG','AI','AJ','AK'];
    for (const col of colsSuma) {
      const cell    = row.getCell(col);
      cell.value    = { formula: `=SUM(${col}${filaInicio}:${col}${filaFin})`, result: 0 };
      cell.numFmt   = '#,##0.00';
      cell.font     = { bold: true };
      cell.fill     = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E7E6E6' } };
    }

    row.height = 22;
  }

  // ── Utilidades ────────────────────────────────────────────────────────────

  private static obtenerNombreMes(mes: number): string {
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return meses[mes - 1] ?? 'Desconocido';
  }
}
