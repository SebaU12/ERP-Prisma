import jsPDF from 'jspdf';
import type { BoletaPago } from '@/lib/api';

// ─── Page constants (mm) ──────────────────────────────────────────────────────
const ML  = 15;        // margin left
const MT  = 12;        // margin top
const PW  = 180;       // printable width  (210 − 15×2)
const XR  = ML + PW;  // right edge = 195

// ─── Table column layout ──────────────────────────────────────────────────────
// C1: SUELDO labels | C2: SUELDO amounts | C3: APORT./DSCTO labels | C4: APORTES | C5: DSCTOS
const C1W = 52; const C1X = ML;
const C2W = 28; const C2X = C1X + C1W;  // 67
const C3W = 50; const C3X = C2X + C2W;  // 95
const C4W = 25; const C4X = C3X + C3W;  // 145
const C5W = 25; const C5X = C4X + C4W;  // 170  (C5X + C5W = 195 = XR ✓)

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtCur(v: number | null | undefined): string {
  const n = v ?? 0;
  return `S/ ${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

function fmtAmt(v: number | null | undefined): string {
  // Line-item amounts: no S/ prefix, keeps columns narrow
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
const n = (doc: jsPDF) => doc.setFont('helvetica', 'normal');

// ─── Block A: DATOS DEL EMPLEADOR ────────────────────────────────────────────
function renderEmpleador(doc: jsPDF, boleta: BoletaPago, y0: number): number {
  const e   = boleta.datos_empleador;
  const PAD = 2;
  const TH  = 6;   // title row height
  const RH  = 5;   // data row height
  const BP  = 2;   // bottom padding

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
  tL(doc, 'DATOS DEL EMPLEADOR', ML + PAD, y0 + 4.5);

  doc.setFontSize(9);
  const LW = 43; // label column width
  let ry = y0 + TH;
  for (const [label, value] of rows) {
    const ty = ry + 3.6;
    b(doc); tL(doc, `${label} :`, ML + PAD, ty);
    n(doc);
    // clip long values to one line
    const lines = doc.splitTextToSize(value, PW - PAD * 2 - LW - 2);
    tL(doc, lines[0] as string, ML + PAD + LW, ty);
    ry += RH;
  }
  return y0 + boxH;
}

// ─── Block B: DATOS DEL TRABAJADOR ───────────────────────────────────────────
function renderTrabajador(doc: jsPDF, boleta: BoletaPago, y0: number): number {
  const t      = boleta.datos_trabajador;
  const PAD    = 2;
  const TH     = 6;
  const NH     = 5;    // name row height
  const BP     = 2;
  const LLW    = 32;   // left-label column width
  const RLW    = 38;   // right-label column width
  const LINE_H = 4.0;  // additional line spacing for 9pt wrapped text
  const halfX  = ML + PW / 2;

  // Width available for the value text in each column
  const leftMaxW  = halfX - (ML + PAD + LLW) - PAD - 1;
  const rightMaxW = XR   - (halfX + PAD + RLW) - PAD - 1;

  // Set font size before splitTextToSize so metrics are correct
  doc.setFontSize(9);

  const leftEntries = [
    { label: 'D.N.I.',     value: safe(t.dni)            },
    { label: 'OCUPACION',  value: safe(t.ocupacion)      },
    { label: 'AFP/SNP',    value: safe(t.afp_snp)        },
    { label: 'SCTR - SPP', value: safe(t.sctr_spp)       },
  ].map(({ label, value }) => {
    const lines = doc.splitTextToSize(value, leftMaxW) as string[];
    return { label, lines, rowH: 5 + (lines.length - 1) * LINE_H };
  });

  const rightEntries = [
    { label: 'FECHA DE INGRESO', value: safe(t.fecha_ingreso)            },
    { label: 'DIAS TRABAJADOS',  value: String(t.dias_trabajados ?? '-') },
  ].map(({ label, value }) => {
    const lines = doc.splitTextToSize(value, rightMaxW) as string[];
    return { label, lines, rowH: 5 + (lines.length - 1) * LINE_H };
  });

  const leftBodyH  = leftEntries.reduce((s, e) => s + e.rowH, 0);
  const rightBodyH = rightEntries.reduce((s, e) => s + e.rowH, 0);
  const boxH = TH + NH + Math.max(leftBodyH, rightBodyH) + BP;

  // ── Structure ─────────────────────────────────────────────────────────────
  box(doc, ML, y0, PW, boxH);
  hl(doc, ML,    y0 + TH,      XR);
  hl(doc, ML,    y0 + TH + NH, XR);
  vl(doc, halfX, y0 + TH + NH, y0 + boxH);

  // ── Title ─────────────────────────────────────────────────────────────────
  doc.setFontSize(10); b(doc);
  tL(doc, 'DATOS DEL TRABAJADOR', ML + PAD, y0 + 4.5);

  // ── Name row ──────────────────────────────────────────────────────────────
  doc.setFontSize(9);
  b(doc); tL(doc, 'APELLIDOS Y NOMBRES :', ML + PAD, y0 + TH + 3.6);
  n(doc); tL(doc, safe(t.apellidos_y_nombres), ML + PAD + 54, y0 + TH + 3.6);

  // ── Left data rows ────────────────────────────────────────────────────────
  let ry = y0 + TH + NH;
  for (const { label, lines, rowH } of leftEntries) {
    const ty = ry + 3.6;
    b(doc); tL(doc, `${label} :`, ML + PAD, ty);
    n(doc);
    lines.forEach((line, li) => tL(doc, line, ML + PAD + LLW, ty + li * LINE_H));
    ry += rowH;
  }

  // ── Right data rows ───────────────────────────────────────────────────────
  ry = y0 + TH + NH;
  for (const { label, lines, rowH } of rightEntries) {
    const ty = ry + 3.6;
    b(doc); tL(doc, `${label} :`, halfX + PAD, ty);
    n(doc);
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
  const HEAD = 10; // header height (split into two sub-rows of 5)
  const RH   = 5;
  const TOT1 = 5;  // "TOTAL BRUTO / TOTAL APORTES" row
  const TOT2 = 5;  // "TOTAL DSCTOS" row
  const NETO = 7;  // NETO row (slightly taller)

  const incomeItems: [string, number][] = [
    ['HABER BASICO',          s.haber_basico],
    ['ASIG.FAM.',             s.asig_familiar],
    ['GRATIFICACION',         s.gratificacion],
    ['GRATIF. TRUNCA',        s.gratif_trunca],
    ['VACACIONES',            s.vacaciones],
    ['VAC. TRUNCAS',          s.vac_truncas],
    ['BONIF. EXTRAORD',       s.bonif_extraord],
    ['BONIF. EXTRAORD. TRUNCA', s.bonif_extraord_trunca],
    ['FERIADO',               s.feriado],
    ['HORAS EXTRAS',          s.horas_extras],
  ];

  // col: 'a' = APORTES, 'd' = DSCTOS
  const rightItems: [string, number, 'a' | 'd'][] = [
    ['ESSALUD',       d.essalud,          'a'],
    ['O.N.P (S.N.P)', d.onp_snp,          'd'],
    ['5TA CATEG',     d.quinta_categoria, 'd'],
    ['A.F.P (S.P.P)', d.afp_spp,          'd'],
    ['DSCTO. JUDICIAL', d.dscto_judicial, 'd'],
    ['INASIST.',      d.inasistencias,    'd'],
    ['PRESTAMOS',     d.prestamos,        'd'],
    ['TARDANZAS',     d.tardanzas,        'd'],
  ];

  const numDataRows = Math.max(incomeItems.length, rightItems.length); // 10
  const tableH = HEAD + numDataRows * RH + TOT1 + TOT2 + NETO;

  // ── Outer box & column lines ──────────────────────────────────────────────
  box(doc, ML, y0, PW, tableH);
  const bodyEnd = y0 + tableH - NETO;

  // Vertical dividers (full body height)
  vl(doc, C2X, y0,           bodyEnd);
  vl(doc, C3X, y0,           bodyEnd);
  // Sub-columns only below the second header row
  vl(doc, C4X, y0 + HEAD / 2, bodyEnd);
  vl(doc, C5X, y0 + HEAD / 2, bodyEnd);

  // ── Header ────────────────────────────────────────────────────────────────
  hl(doc, ML,  y0 + HEAD,     XR);
  hl(doc, C3X, y0 + HEAD / 2, XR);  // sub-header divider

  doc.setFontSize(10); b(doc);
  // SUELDO (vertically centered in full header height)
  tC(doc, 'SUELDO', C1X + C1W / 2, y0 + HEAD - 2.5);
  // Period
  tC(doc, `${fl.mes} ${fl.anio}`, C2X + C2W / 2, y0 + HEAD - 2.5);
  // Group label "APORT. Y DSCTOS" in top sub-row
  tC(doc, 'APORT. Y DSCTOS', C3X + (C3W + C4W + C5W) / 2, y0 + HEAD / 2 - 1.5);

  doc.setFontSize(9); b(doc);
  tC(doc, 'APORTES', C4X + C4W / 2, y0 + HEAD - 2.5);
  tC(doc, 'DSCTOS',  C5X + C5W / 2, y0 + HEAD - 2.5);

  // ── Data rows ─────────────────────────────────────────────────────────────
  doc.setFontSize(9); n(doc);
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

  // ── Totals row 1: TOTAL BRUTO  +  TOTAL APORTES ───────────────────────────
  {
    const ty = ry + 3.6;
    b(doc);
    tL(doc, 'TOTAL BRUTO S/.', C1X + PAD,       ty);
    tR(doc, fmtCur(s.total_bruto), C2X + C2W - PAD, ty);
    tL(doc, 'TOTAL APORTES',   C3X + PAD,       ty);
    tR(doc, fmtCur(tot.total_aportes), C4X + C4W - PAD, ty);
    ry += TOT1;
    hl(doc, ML, ry, XR);
  }

  // ── Totals row 2: TOTAL DSCTOS ────────────────────────────────────────────
  {
    const ty = ry + 3.6;
    b(doc);
    tL(doc, 'TOTAL DSCTOS', C3X + PAD, ty);
    tR(doc, fmtCur(tot.total_descuentos), C5X + C5W - PAD, ty);
    ry += TOT2;
    hl(doc, ML, ry, XR);
  }

  // ── NETO A RECIBIR ────────────────────────────────────────────────────────
  {
    const ty = ry + 4.5;
    doc.setFontSize(10); b(doc);
    tL(doc, 'NETO A RECIBIR S/.', C3X + PAD,   ty);
    tR(doc, fmtCur(tot.neto_a_recibir), XR - PAD, ty);
  }

  return y0 + tableH;
}

// ─── Block D: Footer ──────────────────────────────────────────────────────────
function renderFooter(doc: jsPDF, boleta: BoletaPago, y0: number): number {
  const fl   = boleta.fecha_lugar;
  const boxH = 32;

  box(doc, ML, y0, PW, boxH);

  // Date
  doc.setFontSize(9); n(doc);
  const dateStr = `${safe(fl.lugar)}, ${fl.dia} DE ${fl.mes} DEL ${fl.anio}`;
  tC(doc, dateStr, ML + PW / 2, y0 + 7);

  // Signature lines
  const sigY  = y0 + 24;
  const sigW  = 55;
  const leftC  = ML + PW * 0.25;
  const rightC = ML + PW * 0.75;

  hl(doc, leftC  - sigW / 2, sigY, leftC  + sigW / 2);
  hl(doc, rightC - sigW / 2, sigY, rightC + sigW / 2);

  doc.setFontSize(9); b(doc);
  tC(doc, 'EMPLEADOR',  leftC,  sigY + 4.5);
  tC(doc, 'TRABAJADOR', rightC, sigY + 4.5);

  return y0 + boxH;
}

// ─── Render one full A4 page ──────────────────────────────────────────────────
function renderPage(doc: jsPDF, boleta: BoletaPago): void {
  let y = MT;
  y = renderEmpleador(doc, boleta, y)  + 3;
  y = renderTrabajador(doc, boleta, y) + 3;
  y = renderSalaryTable(doc, boleta, y) + 3;
  renderFooter(doc, boleta, y);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Generate a jsPDF with one page per boleta */
export function generateBoletasPdf(boletas: BoletaPago[]): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  boletas.forEach((boleta, i) => {
    if (i > 0) doc.addPage();
    renderPage(doc, boleta);
  });
  return doc;
}

/** Open a single boleta preview in a new browser tab */
export function previewBoleta(boleta: BoletaPago): void {
  const doc = generateBoletasPdf([boleta]);
  const blob = doc.output('blob');
  const url  = URL.createObjectURL(blob);
  window.open(url, '_blank');
  // Revoke after a delay to allow the tab to load
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Download all boletas as a single multi-page PDF */
export function downloadAllBoletas(
  boletas: BoletaPago[],
  mesNombre: string,
  anio: number
): void {
  const doc = generateBoletasPdf(boletas);
  doc.save(`Boletas_${mesNombre}_${anio}.pdf`);
}

/**
 * Open boletas PDF in a new tab with the browser print dialog triggered
 * automatically via the PDF's autoPrint instruction.
 */
export function printBoletas(boletas: BoletaPago[]): void {
  const doc = generateBoletasPdf(boletas);
  doc.autoPrint();
  const blob = doc.output('blob');
  const url  = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
