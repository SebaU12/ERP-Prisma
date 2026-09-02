import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const XlsxPopulate = require('xlsx-populate');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const archiver = require('archiver') as typeof import('archiver');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

const MESES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

const BANCOS_DIR = path.resolve(process.cwd(), '../bancos');

function decimalToNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : Number(value);
}

/**
 * Monto a acreditar en cuenta bancaria:
 *   sueldo_real (sueldo_base ± bonos/descuentos de vueltas) − total_dscto (AFP/SNP, judiciales, etc.)
 * Si sueldo_real no fue calculado aún (valor 0), cae al neto_pagar clásico como fallback.
 */
function netoDeposito(rem: { sueldo_real: unknown; total_dscto: unknown; neto_pagar: unknown }): number {
  const sueldoReal = decimalToNumber(rem.sueldo_real);
  if (sueldoReal > 0) {
    return Math.max(0, sueldoReal - decimalToNumber(rem.total_dscto));
  }
  return decimalToNumber(rem.neto_pagar);
}

/** Converts "GARCIA LOPEZ JUAN CARLOS" → "Garcia Lopez Juan Carlos" */
function toTitleCase(str: string): string {
  return str.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function esPeruano(nacionalidad: string | null | undefined): boolean {
  if (!nacionalidad) return true;
  return (
    nacionalidad.trim().toUpperCase().includes('PERUANA') ||
    nacionalidad.trim().toUpperCase() === 'PERU' ||
    nacionalidad.trim().toUpperCase() === 'PERÚ'
  );
}

/** Style properties to copy when duplicating a template row */
const STYLE_PROPS = [
  'bold', 'italic', 'underline', 'strikethrough',
  'fontSize', 'fontFamily', 'fontColor',
  'horizontalAlignment', 'verticalAlignment', 'wrapText',
  'fill',
  'leftBorder', 'rightBorder', 'topBorder', 'bottomBorder',
  'leftBorderColor', 'rightBorderColor', 'topBorderColor', 'bottomBorderColor',
  'numberFormat',
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function copyRowStyles(sheet: any, fromRow: number, toRow: number, numCols: number): void {
  for (let c = 1; c <= numCols; c++) {
    const src = sheet.row(fromRow).cell(c);
    const dst = sheet.row(toRow).cell(c);
    for (const prop of STYLE_PROPS) {
      try {
        const val = src.style(prop);
        if (val !== null && val !== undefined) dst.style(prop, val);
      } catch {
        // ignore unsupported or unset style properties
      }
    }
  }
}

/**
 * Looks for the template in .xlsm first (recommended — preserves macros + styles),
 * then .xlsx (styles preserved, no macros).
 * NOTE: .xls (BIFF8) is NOT supported by xlsx-populate and will not be found.
 */
function resolveTemplatePath(basename: string): string | null {
  for (const ext of ['.xlsm', '.xlsx']) {
    const p = path.join(BANCOS_DIR, basename + ext);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

// ─── Scotiabank ───────────────────────────────────────────────────────────────

async function generarScotiabank(
  mes: number,
  anio: number
): Promise<{ buffer: Buffer; ext: string } | null> {
  const templatePath = resolveTemplatePath('Scotiabank de Sueldos_TBK');
  if (!templatePath) {
    console.warn(
      'Plantilla Scotiabank no encontrada. Coloque "Scotiabank de Sueldos_TBK.xlsm" en bancos/'
    );
    return null;
  }

  const remuneraciones = await prisma.remuneracionMensual.findMany({
    where: { mes, anio },
    include: {
      empleado: {
        include: { informacion_bancaria: true, informacion_laboral: true },
      },
    },
    orderBy: { apellidos_nombres: 'asc' },
  });

  const scotiaRows = remuneraciones.filter((r) =>
    (r.empleado?.informacion_bancaria?.banco ?? '').toUpperCase().includes('SCOTIABANK')
  );

  if (scotiaRows.length === 0) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wb: any = await XlsxPopulate.fromFileAsync(templatePath);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ws: any = wb.sheet(0);

  const mesNombre = MESES[mes - 1] as string;
  const FIRST_DATA_ROW = 8; // row 8 in Excel (1-indexed)
  let totalNeto = 0;

  scotiaRows.forEach((rem, idx) => {
    const row = FIRST_DATA_ROW + idx;

    // Copy styles from the template data row for every additional row
    if (idx > 0) copyRowStyles(ws, FIRST_DATA_ROW, row, 12);

    const neto = netoDeposito(rem);
    totalNeto += neto;

    const tipoDoc = esPeruano(rem.empleado?.nacionalidad) ? 'DNI' : 'CARNET EXTRANJERÍA';
    const cuenta = rem.empleado?.informacion_bancaria?.numero_cuenta ?? '';
    const ubicacion = rem.empleado?.informacion_laboral?.ubicacion ?? '';

    ws.row(row).cell(2).value(tipoDoc);                                   // B
    ws.row(row).cell(3).value(rem.dni);                                   // C
    ws.row(row).cell(4).value(rem.apellidos_nombres.substring(0, 60));   // D
    ws.row(row).cell(5).value('CTA. AHORRO SOLES SCOTIABANK');            // E
    ws.row(row).cell(6).value(cuenta);                                    // F
    // G (col 7): leave empty
    ws.row(row).cell(8).value('5° CATEGORIA');                            // H
    ws.row(row).cell(9).value(mesNombre.substring(0, 20));                // I
    ws.row(row).cell(10).value(neto);                                     // J
    // K (col 11): leave empty — filled by bank
    ws.row(row).cell(12).value(ubicacion);                                // L
  });

  // Update total in G5
  ws.cell('G5').value(Math.round(totalNeto * 100) / 100);

  const buffer = (await wb.outputAsync()) as Buffer;
  const ext = path.extname(templatePath).slice(1);
  return { buffer, ext };
}

// ─── BCP ─────────────────────────────────────────────────────────────────────

async function generarBCP(
  mes: number,
  anio: number
): Promise<{ buffer: Buffer; ext: string } | null> {
  const templatePath = resolveTemplatePath('Banco de Crédito');
  if (!templatePath) {
    console.warn(
      'Plantilla BCP no encontrada. Coloque "Banco de Crédito.xlsm" en bancos/'
    );
    return null;
  }

  const remuneraciones = await prisma.remuneracionMensual.findMany({
    where: { mes, anio },
    include: {
      empleado: {
        include: { informacion_bancaria: true, informacion_laboral: true },
      },
    },
    orderBy: { apellidos_nombres: 'asc' },
  });

  const bcpRows = remuneraciones.filter((r) => {
    const banco = r.empleado?.informacion_bancaria?.banco?.toUpperCase() ?? '';
    return banco.includes('BCP') || banco.includes('CREDITO') || banco.includes('CRÉDITO');
  });

  if (bcpRows.length === 0) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wb: any = await XlsxPopulate.fromFileAsync(templatePath);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ws: any = wb.sheet(0);

  const FIRST_DATA_ROW = 11; // row 11 in Excel (1-indexed)
  let totalNeto = 0;

  bcpRows.forEach((rem, idx) => {
    const row = FIRST_DATA_ROW + idx;

    if (idx > 0) copyRowStyles(ws, FIRST_DATA_ROW, row, 10);

    const neto = netoDeposito(rem);
    totalNeto += neto;

    const nombreCompleto = toTitleCase(
      `${rem.apellido_paterno} ${rem.apellido_materno} ${rem.nombres}`
    );

    ws.row(row).cell(1).value('A');
    ws.row(row).cell(2).value('A');
    ws.row(row).cell(3).value(rem.empleado?.informacion_bancaria?.numero_cuenta ?? '');
    ws.row(row).cell(4).value('1');
    ws.row(row).cell(5).value(rem.dni);
    ws.row(row).cell(6).value(nombreCompleto);
    ws.row(row).cell(7).value('S');
    ws.row(row).cell(8).value(neto);
    ws.row(row).cell(9).value('S');
    ws.row(row).cell(10).value(rem.empleado?.informacion_laboral?.ubicacion ?? '');
  });

  // Update header: B7 = count (6-digit padded), G7 = total
  ws.cell('B7').value(String(bcpRows.length).padStart(6, '0'));
  ws.cell('G7').value(Math.round(totalNeto * 100) / 100);

  const buffer = (await wb.outputAsync()) as Buffer;
  const ext = path.extname(templatePath).slice(1);
  return { buffer, ext };
}

// ─── BanBif ──────────────────────────────────────────────────────────────────

async function generarBanBif(
  mes: number,
  anio: number
): Promise<{ buffer: Buffer; ext: string } | null> {
  const templatePath = resolveTemplatePath('Banco BanBif1');
  if (!templatePath) {
    console.warn(
      'Plantilla BanBif no encontrada. Coloque "Banco BanBif1.xlsm" en bancos/'
    );
    return null;
  }

  const remuneraciones = await prisma.remuneracionMensual.findMany({
    where: { mes, anio },
    include: {
      empleado: {
        include: { informacion_bancaria: true, informacion_laboral: true },
      },
    },
    orderBy: { apellidos_nombres: 'asc' },
  });

  const banbifRows = remuneraciones.filter((r) => {
    const banco = r.empleado?.informacion_bancaria?.banco?.toUpperCase() ?? '';
    return banco.includes('BANBIF') || banco.includes('BAN BIF');
  });

  if (banbifRows.length === 0) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wb: any = await XlsxPopulate.fromFileAsync(templatePath);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ws: any = wb.sheet(0);

  const FIRST_DATA_ROW = 11;

  banbifRows.forEach((rem, idx) => {
    const row = FIRST_DATA_ROW + idx;

    if (idx > 0) copyRowStyles(ws, FIRST_DATA_ROW, row, 11);

    const tipoDoc = esPeruano(rem.empleado?.nacionalidad) ? 'DNI' : 'Carnet de Extranjería';
    const cuenta = rem.empleado?.informacion_bancaria?.numero_cuenta ?? '';
    const ubicacion = rem.empleado?.informacion_laboral?.ubicacion ?? '';
    const neto = netoDeposito(rem);

    ws.row(row).cell(2).value(tipoDoc);                         // B
    ws.row(row).cell(3).value(rem.dni);                         // C
    ws.row(row).cell(4).value(toTitleCase(rem.apellido_paterno)); // D
    ws.row(row).cell(5).value(toTitleCase(rem.apellido_materno)); // E
    ws.row(row).cell(6).value(toTitleCase(rem.nombres));          // F
    ws.row(row).cell(7).value('BanBif');                        // G
    ws.row(row).cell(8).value(cuenta);                          // H
    ws.row(row).cell(9).value(neto);                            // I
    // J (col 10): leave empty
    ws.row(row).cell(11).value(ubicacion);                      // K
  });

  const buffer = (await wb.outputAsync()) as Buffer;
  const ext = path.extname(templatePath).slice(1);
  return { buffer, ext };
}

// ─── BBVA ─────────────────────────────────────────────────────────────────────

/** Returns 'B' (11:00), 'C' (15:00) or 'D' (19:00) depending on which batch hour is closest */
function getHoraBatch(): 'B' | 'C' | 'D' {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const distB = Math.abs(mins - 11 * 60);
  const distC = Math.abs(mins - 15 * 60);
  const distD = Math.abs(mins - 19 * 60);
  if (distB <= distC && distB <= distD) return 'B';
  if (distC <= distD) return 'C';
  return 'D';
}

async function generarBBVA(
  mes: number,
  anio: number
): Promise<{ buffer: Buffer; ext: string } | null> {
  const templatePath = resolveTemplatePath('Banco Continental BBVA');
  if (!templatePath) {
    console.warn('Plantilla BBVA no encontrada. Coloque "Banco Continental BBVA.xlsx" en bancos/');
    return null;
  }

  const remuneraciones = await prisma.remuneracionMensual.findMany({
    where: { mes, anio },
    include: {
      empleado: {
        include: { informacion_bancaria: true, informacion_laboral: true },
      },
    },
    orderBy: { apellidos_nombres: 'asc' },
  });

  const bbvaRows = remuneraciones.filter((r) => {
    const banco = r.empleado?.informacion_bancaria?.banco?.toUpperCase() ?? '';
    return banco.includes('BBVA') || banco.includes('CONTINENTAL');
  });

  if (bbvaRows.length === 0) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wb: any = await XlsxPopulate.fromFileAsync(templatePath);

  // ── Hoja Cabecera ──────────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wsCab: any = wb.sheet('Cabecera');
  if (wsCab) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    wsCab.cell('C21').value(`${yyyy}${mm}${dd}`);          // fecha AAAAMMDD
    wsCab.cell('C25').value(getHoraBatch());                 // hora batch B/C/D
    wsCab.cell('C29').value((MESES[mes - 1] as string).toLowerCase()); // mes en minúsculas
  }

  // ── Hoja Detalle ───────────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wsDet: any = wb.sheet('Detalle') ?? wb.sheet('Detale');
  if (wsDet) {
    const FIRST_DATA_ROW = 6;

    bbvaRows.forEach((rem, idx) => {
      const row = FIRST_DATA_ROW + idx;

      if (idx > 0) copyRowStyles(wsDet, FIRST_DATA_ROW, row, 9);

      const cuenta = rem.empleado?.informacion_bancaria?.numero_cuenta ?? '';
      const ubicacion = rem.empleado?.informacion_laboral?.ubicacion ?? '';
      const neto = netoDeposito(rem);

      wsDet.row(row).cell(3).value('L');                               // C
      wsDet.row(row).cell(4).value(rem.dni);                           // D
      wsDet.row(row).cell(5).value('P');                               // E
      wsDet.row(row).cell(6).value(cuenta);                            // F
      wsDet.row(row).cell(7).value(toTitleCase(rem.apellidos_nombres)); // G
      wsDet.row(row).cell(8).value(neto);                              // H
      wsDet.row(row).cell(9).value(ubicacion);                         // I
    });
  }

  const buffer = (await wb.outputAsync()) as Buffer;
  const ext = path.extname(templatePath).slice(1);
  return { buffer, ext };
}

// ─── Interbank ────────────────────────────────────────────────────────────────

async function generarInterbank(
  mes: number,
  anio: number
): Promise<{ buffer: Buffer; ext: string } | null> {
  const templatePath = resolveTemplatePath('Interbank');
  if (!templatePath) {
    console.warn('Plantilla Interbank no encontrada. Coloque "Interbank.xlsx" en bancos/');
    return null;
  }

  const remuneraciones = await prisma.remuneracionMensual.findMany({
    where: { mes, anio },
    include: {
      empleado: {
        include: {
          informacion_bancaria: true,
          informacion_laboral: true,
          contacto: true,
        },
      },
    },
    orderBy: { apellidos_nombres: 'asc' },
  });

  const interbankRows = remuneraciones.filter((r) => {
    const banco = r.empleado?.informacion_bancaria?.banco?.toUpperCase() ?? '';
    return banco.includes('INTERBANK') || banco.includes('INTER BANK');
  });

  if (interbankRows.length === 0) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wb: any = await XlsxPopulate.fromFileAsync(templatePath);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ws: any = wb.sheet(0);

  const FIRST_DATA_ROW = 8;

  interbankRows.forEach((rem, idx) => {
    const row = FIRST_DATA_ROW + idx;

    if (idx > 0) copyRowStyles(ws, FIRST_DATA_ROW, row, 17);

    const tipoDoc = esPeruano(rem.empleado?.nacionalidad) ? '1' : '2';
    const cuenta = rem.empleado?.informacion_bancaria?.numero_cuenta ?? '';
    const celular = rem.empleado?.contacto?.telefono_movil ?? '';
    const neto = netoDeposito(rem);

    ws.row(row).cell(3).value(rem.dni);                            // C - Código trabajador
    ws.row(row).cell(4).value(tipoDoc);                            // D - Tipo de Documento
    ws.row(row).cell(5).value(rem.dni);                            // E - Número de Documento
    ws.row(row).cell(6).value(toTitleCase(rem.apellidos_nombres)); // F - Nombre del Beneficiario
    // G (7): Correo Electrónico — vacío
    ws.row(row).cell(8).value(celular);                            // H - N° Celular
    // I (9), J (10), K (11): doc. de pago / vencimiento — vacíos
    ws.row(row).cell(12).value('09');                              // L - Tipo de Abono
    ws.row(row).cell(13).value('002');                             // M - Tipo de Cuenta
    ws.row(row).cell(14).value('01');                              // N - Moneda de Cuenta
    ws.row(row).cell(15).value(cuenta);                            // O - N° Cuenta
    ws.row(row).cell(16).value('01');                              // P - Moneda de Abono
    ws.row(row).cell(17).value(neto);                              // Q - Monto de Abono
  });

  const buffer = (await wb.outputAsync()) as Buffer;
  const ext = path.extname(templatePath).slice(1);
  return { buffer, ext };
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface FormatoBancoResult {
  zipBuffer: Buffer;
  archivos: string[];
}

export class BancoFormatosService {
  static async generarFormatos(mes: number, anio: number): Promise<FormatoBancoResult> {
    const mesNombre = MESES[mes - 1] as string;
    const archivos: { nombre: string; buffer: Buffer }[] = [];

    const [scotiaResult, bcpResult, banbifResult, bbvaResult, interbankResult] = await Promise.all([
      generarScotiabank(mes, anio),
      generarBCP(mes, anio),
      generarBanBif(mes, anio),
      generarBBVA(mes, anio),
      generarInterbank(mes, anio),
    ]);

    if (scotiaResult) {
      archivos.push({
        nombre: `Scotiabank_Sueldos_${mesNombre}_${anio}.${scotiaResult.ext}`,
        buffer: scotiaResult.buffer,
      });
    }
    if (bcpResult) {
      archivos.push({
        nombre: `BCP_Haberes_${mesNombre}_${anio}.${bcpResult.ext}`,
        buffer: bcpResult.buffer,
      });
    }
    if (banbifResult) {
      archivos.push({
        nombre: `BanBif_Haberes_${mesNombre}_${anio}.${banbifResult.ext}`,
        buffer: banbifResult.buffer,
      });
    }
    if (bbvaResult) {
      archivos.push({
        nombre: `BBVA_Haberes_${mesNombre}_${anio}.${bbvaResult.ext}`,
        buffer: bbvaResult.buffer,
      });
    }
    if (interbankResult) {
      archivos.push({
        nombre: `Interbank_Haberes_${mesNombre}_${anio}.${interbankResult.ext}`,
        buffer: interbankResult.buffer,
      });
    }

    if (archivos.length === 0) {
      throw new Error(
        `No se encontraron empleados con cuentas bancarias registradas para ${mesNombre} ${anio}`
      );
    }

    // Build ZIP in memory
    const zipBuffer = await new Promise<Buffer>((resolve, reject) => {
      const archive = archiver('zip', { zlib: { level: 6 } });
      const chunks: Buffer[] = [];

      archive.on('data', (chunk: Buffer) => chunks.push(chunk));
      archive.on('end', () => resolve(Buffer.concat(chunks)));
      archive.on('error', reject);

      for (const archivo of archivos) {
        archive.append(archivo.buffer, { name: archivo.nombre });
      }

      archive.finalize();
    });

    return {
      zipBuffer,
      archivos: archivos.map((a) => a.nombre),
    };
  }
}
