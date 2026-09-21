import jsPDF from 'jspdf';
import type { BoletaPago } from '@/lib/api';

// ─── Page constants (mm) ──────────────────────────────────────────────────────
const ML  = 15;       // margin left
const MT  = 8;        // margin top
const PW  = 180;      // printable width  (210 − 15×2)
const XR  = ML + PW; // right edge = 195

// ─── Table column layout ──────────────────────────────────────────────────────
// C1: SUELDO labels | C2: SUELDO amounts | C3: APORT./DSCTO labels | C4: APORTES | C5: DSCTOS
const C1W = 52; const C1X = ML;
const C2W = 28; const C2X = C1X + C1W;
const C3W = 50; const C3X = C2X + C2W;
const C4W = 25; const C4X = C3X + C3W;
const C5W = 25; const C5X = C4X + C4W;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtCur(v: number | null | undefined): string {
  const n = v ?? 0;
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fmtAmt(v: number | null | undefined): string {
  const n = v ?? 0;
  return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function safe(v: string | null | undefined): string {
  return v || '-';
}

function box(doc: jsPDF, x: number, y: number, w: number, h: number): void {
  doc.setDrawColor(0); doc.setLineWidth(0.3);
  doc.rect(x, y, w, h, 'S');
}

function hl(doc: jsPDF, x1: number, y: number, x2: number): void {
  doc.setDrawColor(0); doc.setLineWidth(0.2);
  doc.line(x1, y, x2, y);
}

function vl(doc: jsPDF, x: number, y1: number, y2: number): void {
  doc.setDrawColor(0); doc.setLineWidth(0.2);
  doc.line(x, y1, x, y2);
}

function tL(doc: jsPDF, text: string, x: number, y: number): void {
  doc.text(text, x, y);
}

function tR(doc: jsPDF, text: string, x: number, y: number): void {
  doc.text(text, x, y, { align: 'right' });
}

function tC(doc: jsPDF, text: string, cx: number, y: number): void {
  doc.text(text, cx, y, { align: 'center' });
}

const b = (doc: jsPDF) => doc.setFont('helvetica', 'bold');
const nr = (doc: jsPDF) => doc.setFont('helvetica', 'normal');

// ─── Image loader ─────────────────────────────────────────────────────────────
async function loadImageDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// ─── Block 0: Header — logo + title ──────────────────────────────────────────
function renderHeader(
  doc: jsPDF,
  logoDataUrl: string,
  y0: number
): number {
  const H = 22; // header block height

  box(doc, ML, y0, PW, H);
  // Vertical divider separating logo area from title area
  vl(doc, ML + 65, y0, y0 + H);

  // Logo (left side)
  try {
    doc.addImage(logoDataUrl, 'PNG', ML + 2, y0 + 2, 58, 17);
  } catch {
    // fallback: just show text
    doc.setFontSize(9); b(doc);
    tL(doc, 'TECNOLOGÍAS ECOLÓGICAS PRISMA', ML + 3, y0 + 10);
  }

  // Title (right side, centered in the remaining width)
  const titleX = ML + 65 + (PW - 65) / 2;
  doc.setFontSize(13); b(doc);
  tC(doc, 'B O L E T A  D E  P A G O', titleX, y0 + 9);
  doc.setFontSize(9); nr(doc);
  tC(doc, 'D.S.  001-98 TR', titleX, y0 + 16);

  return y0 + H;
}

// ─── Block A: DATOS DEL EMPLEADOR ────────────────────────────────────────────
function renderEmpleador(doc: jsPDF, boleta: BoletaPago, y0: number): number {
  const e   = boleta.datos_empleador;
  const PAD = 2;
  const TH  = 6;
  const RH  = 5;
  const BP  = 2;

  const rows: [string, string][] = [
    ['RAZON SOCIAL', safe(e.razon_social)],
    ['RUC',          safe(e.ruc)],
    ['DIRECCION',    safe(e.direccion)],
    ['TELEF',        safe(e.telefono)],
    ['AREA',         safe(e.area)],
  ];

  const boxH = TH + rows.length * RH + BP;
  box(doc, ML, y0, PW, boxH);
  hl(doc, ML, y0 + TH, XR);

  doc.setFontSize(10); b(doc);
  tL(doc, 'DATOS  DEL  EMPLEADOR', ML + PAD, y0 + 4.5);

  doc.setFontSize(9);
  const LW = 43;
  let ry = y0 + TH;
  for (const [label, value] of rows) {
    const ty = ry + 3.6;
    b(doc); tL(doc, `${label} :`, ML + PAD, ty);
    nr(doc);
    const lines = doc.splitTextToSize(value, PW - PAD * 2 - LW - 2);
    tL(doc, lines[0] as string, ML + PAD + LW, ty);
    ry += RH;
  }
  return y0 + boxH;
}

// ─── Block B: DATOS DEL TRABAJADOR ───────────────────────────────────────────
function renderTrabajador(doc: jsPDF, boleta: BoletaPago, y0: number): number {
  const t      = boleta.datos_trabajador;
  const fl     = boleta.fecha_lugar;
  const PAD    = 2;
  const TH     = 6;
  const NH     = 5;
  const BP     = 2;
  const LLW    = 32;
  const RLW    = 38;
  const LINE_H = 4.0;
  const halfX  = ML + PW / 2;

  const leftMaxW  = halfX - (ML + PAD + LLW) - PAD - 1;
  const rightMaxW = XR   - (halfX + PAD + RLW) - PAD - 1;

  doc.setFontSize(9);

  const leftEntries = [
    { label: 'D.N.I.',     value: safe(t.dni)       },
    { label: 'OCUPACION',  value: safe(t.ocupacion) },
    { label: 'AFP/S.N.P.', value: safe(t.afp_snp)  },
    { label: 'SCUI - SPP', value: safe(t.sctr_spp) },
  ].map(({ label, value }) => {
    const lines = doc.splitTextToSize(value, leftMaxW) as string[];
    return { label, lines, rowH: 5 + (lines.length - 1) * LINE_H };
  });

  const rightEntries = [
    { label: 'FECHA DE INGRESO',   value: safe(t.fecha_ingreso)                   },
    { label: 'FECHA DE CESE',      value: safe(t.fecha_cese)                      },
    { label: 'DIAS TRABAJADOS',    value: String(Math.min(t.dias_trabajados ?? 0, 30))          },
    { label: 'TOTAL HORAS TRAB.', value: String(Math.min(t.total_horas_trabajadas ?? 0, 240))  },
  ].map(({ label, value }) => {
    const lines = doc.splitTextToSize(value, rightMaxW) as string[];
    return { label, lines, rowH: 5 + (lines.length - 1) * LINE_H };
  });

  const leftBodyH  = leftEntries.reduce((s, e) => s + e.rowH, 0);
  const rightBodyH = rightEntries.reduce((s, e) => s + e.rowH, 0);
  const boxH = TH + NH + Math.max(leftBodyH, rightBodyH) + BP;

  // Structure
  box(doc, ML, y0, PW, boxH);
  hl(doc, ML,    y0 + TH,      XR);
  hl(doc, ML,    y0 + TH + NH, XR);
  vl(doc, halfX, y0 + TH + NH, y0 + boxH);

  // Title + employee item number on right
  doc.setFontSize(10); b(doc);
  tL(doc, 'DATOS  DEL  TRABAJADOR', ML + PAD, y0 + 4.5);
  // Item number (correlativo) right-aligned — use mes/anio as reference
  doc.setFontSize(8); nr(doc);
  tR(doc, `${fl.mes.toUpperCase()} ${fl.anio}`, XR - PAD, y0 + 4.5);

  // Name row
  doc.setFontSize(9);
  b(doc); tL(doc, 'APELLIDOS Y NOMBRES :', ML + PAD, y0 + TH + 3.6);
  nr(doc); tL(doc, safe(t.apellidos_y_nombres), ML + PAD + 54, y0 + TH + 3.6);

  // Left data rows
  let ry = y0 + TH + NH;
  for (const { label, lines, rowH } of leftEntries) {
    const ty = ry + 3.6;
    b(doc); tL(doc, `${label} :`, ML + PAD, ty);
    nr(doc);
    lines.forEach((line, li) => tL(doc, line, ML + PAD + LLW, ty + li * LINE_H));
    ry += rowH;
  }

  // Right data rows
  ry = y0 + TH + NH;
  for (const { label, lines, rowH } of rightEntries) {
    const ty = ry + 3.6;
    b(doc); tL(doc, `${label} :`, halfX + PAD, ty);
    nr(doc);
    lines.forEach((line, li) => tL(doc, line, halfX + PAD + RLW, ty + li * LINE_H));
    ry += rowH;
  }

  return y0 + boxH;
}

// ─── Block C: Main Salary Table ───────────────────────────────────────────────
function renderSalaryTable(doc: jsPDF, boleta: BoletaPago, y0: number): number {
  const s   = boleta.detalle_sueldo;
  const d   = boleta.detalle_aportes_descuentos;
  const tot = boleta.totales;
  const fl  = boleta.fecha_lugar;

  const PAD  = 1.5;
  const HEAD = 10;
  const RH   = 5;
  const TOT1 = 5;
  const TOT2 = 5;
  const NETO = 7;

  const incomeItems: [string, number][] = [
    ['HABER BASICO',             s.haber_basico],
    ['ASIG.FAM.',                s.asig_familiar],
    ['GRATIFICACION',            s.gratificacion],
    ['GRATIF. TRUNCA',           s.gratif_trunca],
    ['VACACIONES',               s.vacaciones],
    ['VAC. TRUNCAS',             s.vac_truncas],
    ['BONIF. EXTRAORD',          s.bonif_extraord],
    ['BONIF. EXTRAORD. TRUNCA',  s.bonif_extraord_trunca],
    ['FERIADO',                  s.feriado],
    ['HORAS EXTRAS',             s.horas_extras],
  ];

  const rightItems: [string, number, 'a' | 'd'][] = [
    ['ESSALUD',         d.essalud,          'a'],
    ['O.N.P (S.N.P)',   d.onp_snp,          'd'],
    ['5TA CATEG',       d.quinta_categoria, 'd'],
    ['A.F.P (S.P.P)',   d.afp_spp,          'd'],
    ['DSCTO. JUDICIAL', d.dscto_judicial,   'd'],
    ['INASIST.',        d.inasistencias,    'd'],
    ['PRESTAMOS',       d.prestamos,        'd'],
    ['TARDANZAS',       d.tardanzas,        'd'],
  ];

  const numDataRows = Math.max(incomeItems.length, rightItems.length);
  const tableH = HEAD + numDataRows * RH + TOT1 + TOT2 + NETO;

  // Outer box & column lines
  box(doc, ML, y0, PW, tableH);
  const bodyEnd = y0 + tableH - NETO;

  vl(doc, C2X, y0,           bodyEnd);
  vl(doc, C3X, y0,           bodyEnd);
  vl(doc, C4X, y0 + HEAD / 2, bodyEnd);
  vl(doc, C5X, y0 + HEAD / 2, bodyEnd);

  // Header
  hl(doc, ML,  y0 + HEAD,     XR);
  hl(doc, C3X, y0 + HEAD / 2, XR);

  doc.setFontSize(10); b(doc);
  tC(doc, 'SUELDO', C1X + C1W / 2, y0 + HEAD - 2.5);
  tC(doc, `${fl.mes}`, C2X + C2W / 2, y0 + HEAD / 2 - 1);
  tC(doc, `${fl.anio}`, C2X + C2W / 2, y0 + HEAD - 2.5);
  tC(doc, 'APORT. Y DSCTOS', C3X + (C3W + C4W + C5W) / 2, y0 + HEAD / 2 - 1.5);

  doc.setFontSize(9); b(doc);
  tC(doc, 'APORTES', C4X + C4W / 2, y0 + HEAD - 2.5);
  tC(doc, 'DSCTOS',  C5X + C5W / 2, y0 + HEAD - 2.5);

  // Data rows
  doc.setFontSize(9); nr(doc);
  let ry = y0 + HEAD;

  for (let i = 0; i < numDataRows; i++) {
    const ty = ry + 3.6;

    if (i < incomeItems.length) {
      const [label, val] = incomeItems[i]!;
      tL(doc, label,       C1X + PAD,       ty);
      tR(doc, fmtAmt(val), C2X + C2W - PAD, ty);
    }
    if (i < rightItems.length) {
      const [label, val, col] = rightItems[i]!;
      tL(doc, label, C3X + PAD, ty);
      if (col === 'a') tR(doc, fmtAmt(val), C4X + C4W - PAD, ty);
      else             tR(doc, fmtAmt(val), C5X + C5W - PAD, ty);
    }

    ry += RH;
    hl(doc, ML, ry, XR);
  }

  // Totals row 1: TOTAL BRUTO + TOTAL APORTES
  {
    const ty = ry + 3.6;
    b(doc);
    tL(doc, 'TOTAL BRUTO S/.', C1X + PAD,         ty);
    tR(doc, fmtCur(s.total_bruto),  C2X + C2W - PAD,  ty);
    tR(doc, fmtCur(tot.total_aportes), C4X + C4W - PAD, ty);
    tR(doc, fmtCur(tot.total_descuentos), C5X + C5W - PAD, ty);
    ry += TOT1;
    hl(doc, ML, ry, XR);
  }

  // Totals row 2: label spacer
  {
    ry += TOT2;
    hl(doc, ML, ry, XR);
  }

  // NETO A RECIBIR
  {
    const ty = ry + 4.5;
    doc.setFontSize(10); b(doc);
    tL(doc, 'NETO A RECIBIR   S/.', C3X + PAD, ty);
    tR(doc, fmtCur(tot.neto_a_recibir), XR - PAD, ty);
  }

  return y0 + tableH;
}

// ─── Block D: Footer ──────────────────────────────────────────────────────────
function renderFooter(
  doc: jsPDF,
  boleta: BoletaPago,
  firmaDataUrl: string,
  y0: number
): number {
  const fl   = boleta.fecha_lugar;
  const boxH = 34;

  box(doc, ML, y0, PW, boxH);

  // Date
  doc.setFontSize(9); nr(doc);
  const dateStr = `${safe(fl.lugar)},  ${fl.dia}  DE  ${fl.mes}  DEL  ${fl.anio}`;
  tC(doc, dateStr, ML + PW / 2, y0 + 8);

  // Signature image (EMPLEADOR side)
  const leftC  = ML + PW * 0.25;
  const rightC = ML + PW * 0.75;
  const sigY   = y0 + 26;
  const sigW   = 55;

  try {
    const imgW = 38;
    const imgH = 14;
    doc.addImage(firmaDataUrl, 'PNG', leftC - imgW / 2, y0 + 11, imgW, imgH);
  } catch {
    // no image
  }

  // Signature lines
  hl(doc, leftC  - sigW / 2, sigY, leftC  + sigW / 2);
  hl(doc, rightC - sigW / 2, sigY, rightC + sigW / 2);

  doc.setFontSize(9); b(doc);
  tC(doc, 'EMPLEADOR',  leftC,  sigY + 4.5);
  tC(doc, 'TRABAJADOR', rightC, sigY + 4.5);

  return y0 + boxH;
}

// ─── Render one full A4 page ──────────────────────────────────────────────────
function renderPage(
  doc: jsPDF,
  boleta: BoletaPago,
  logoDataUrl: string,
  firmaDataUrl: string
): void {
  let y = MT;
  y = renderHeader(doc, logoDataUrl, y)      + 2;
  y = renderEmpleador(doc, boleta, y)        + 2;
  y = renderTrabajador(doc, boleta, y)       + 2;
  y = renderSalaryTable(doc, boleta, y)      + 2;
  renderFooter(doc, boleta, firmaDataUrl, y);
}

// ─── Public API (async) ───────────────────────────────────────────────────────

export async function generateBoletasPdf(boletas: BoletaPago[]): Promise<jsPDF> {
  const [logoDataUrl, firmaDataUrl] = await Promise.all([
    loadImageDataUrl('/imgs/prisma_logo.png'),
    loadImageDataUrl('/imgs/firma.png'),
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  boletas.forEach((boleta, i) => {
    if (i > 0) doc.addPage();
    renderPage(doc, boleta, logoDataUrl, firmaDataUrl);
  });
  return doc;
}

export async function previewBoleta(boleta: BoletaPago): Promise<void> {
  const doc = await generateBoletasPdf([boleta]);
  const blob = doc.output('blob');
  const url  = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadAllBoletas(
  boletas: BoletaPago[],
  mesNombre: string,
  anio: number
): Promise<void> {
  const doc = await generateBoletasPdf(boletas);
  doc.save(`Boletas_${mesNombre}_${anio}.pdf`);
}

export async function printBoletas(boletas: BoletaPago[]): Promise<void> {
  const doc = await generateBoletasPdf(boletas);
  doc.autoPrint();
  const blob = doc.output('blob');
  const url  = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
