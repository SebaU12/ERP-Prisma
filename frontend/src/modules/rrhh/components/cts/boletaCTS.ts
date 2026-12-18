import jsPDF from 'jspdf'
import type { CTSEmpleado, CTSPeriodo } from '@/modules/rrhh/types/cts.types'

// ─── Page constants (mm) ──────────────────────────────────────────────────────
const ML = 15       // margin left
const MT = 15       // margin top
const PW = 180      // printable width  (210 − 15×2)
const XR = ML + PW  // right edge = 195

// ─── Empresa (hardcoded) ──────────────────────────────────────────────────────
const EMPRESA = {
  nombre: 'TECNOLOGIAS ECOLOGICAS PRISMAS S.A.C',
  ruc: '20502221796',
  direccion: 'Av. Mariscal Castilla 819 - Urb. Montagne - Stgo. de Surco',
  gerente: 'Cuadrado Suasnabar, Luis Alberto',
  dniGerente: '06562913',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getLabelPeriodo(semestre: 'MAYO' | 'NOVIEMBRE', anio: number): string {
  return semestre === 'MAYO' ? `Periodo ${anio}-I` : `Periodo ${anio}-II`
}

function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}

function formatMonto(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

// Helpers de dibujo — línea y texto
function hl(doc: jsPDF, x1: number, y: number, x2: number): void {
  doc.setDrawColor(0)
  doc.setLineWidth(0.3)
  doc.line(x1, y, x2, y)
}

function box(doc: jsPDF, x: number, y: number, w: number, h: number): void {
  doc.setDrawColor(0)
  doc.setLineWidth(0.3)
  doc.rect(x, y, w, h, 'S')
}

function tL(doc: jsPDF, text: string, x: number, y: number): void {
  doc.text(text, x, y)
}

function tR(doc: jsPDF, text: string, x: number, y: number): void {
  doc.text(text, x, y, { align: 'right' })
}

function tC(doc: jsPDF, text: string, cx: number, y: number): void {
  doc.text(text, cx, y, { align: 'center' })
}

const bold = (doc: jsPDF) => doc.setFont('helvetica', 'bold')
const normal = (doc: jsPDF) => doc.setFont('helvetica', 'normal')

// ─── Image loader ─────────────────────────────────────────────────────────────
async function loadImageDataUrl(url: string): Promise<string> {
  try {
    const res = await fetch(url)
    if (!res.ok) return ''
    const blob = await res.blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = () => resolve('')
      reader.readAsDataURL(blob)
    })
  } catch {
    return ''
  }
}

// ─── BLOCK 0: Header ──────────────────────────────────────────────────────────
function renderHeader(doc: jsPDF, logoDataUrl: string, y0: number): number {
  const H = 22

  box(doc, ML, y0, PW, H)
  // Divisor vertical entre logo y título
  doc.setDrawColor(0)
  doc.setLineWidth(0.3)
  doc.line(ML + 60, y0, ML + 60, y0 + H)

  // Logo
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', ML + 2, y0 + 2, 54, 18)
    } catch {
      doc.setFontSize(8)
      bold(doc)
      tL(doc, 'T.E. PRISMA', ML + 4, y0 + 12)
    }
  } else {
    doc.setFontSize(8)
    bold(doc)
    tL(doc, 'T.E. PRISMA', ML + 4, y0 + 12)
  }

  // Título centrado en la parte derecha
  const titleCX = ML + 60 + (PW - 60) / 2
  doc.setFontSize(12)
  bold(doc)
  tC(doc, 'LIQUIDACIÓN DE DEPOSITO SEMESTRAL DE CTS', titleCX, y0 + 13)

  return y0 + H
}

// ─── BLOCK 1: Párrafo legal ────────────────────────────────────────────────────
function renderParagrafoLegal(
  doc: jsPDF,
  empleado: CTSEmpleado,
  periodo: CTSPeriodo,
  y0: number
): number {
  const PAD = 3
  const lineH = 5.5
  const maxW = PW - PAD * 2

  doc.setFontSize(9.5)
  normal(doc)

  // Se construye el párrafo como líneas wrapeadas
  const textoPlano =
    `${EMPRESA.nombre}, con RUC N° ${EMPRESA.ruc}, domiciliada en ${EMPRESA.direccion}, ` +
    `representada por su Gerente General ${EMPRESA.gerente}, con DNI N° ${EMPRESA.dniGerente}, ` +
    `en aplicación del artículo 24° del TUO del D.Leg. N° 650, Ley de Compensación por Tiempo de Servicios ` +
    `aprobado mediante el D.S. N° 001-97-TR, otorga a ${empleado.nombres} con DNI/ CE N° ${empleado.dni} ` +
    `la presente constancia del depósito de su Compensación por Tiempo de Servicios abonado en la cuenta ` +
    `CTS N° ${empleado.cuenta_cts ?? '—'} del ${empleado.banco_cts ?? '—'}, ` +
    `por los siguientes motivo y períodos:`

  const lines = doc.splitTextToSize(textoPlano, maxW) as string[]
  const blockH = PAD + lines.length * lineH + PAD

  box(doc, ML, y0, PW, blockH)

  let ry = y0 + PAD + 4
  for (const line of lines) {
    tL(doc, line, ML + PAD, ry)
    ry += lineH
  }

  // Nota: negritas inline en texto wrapeado no son soportadas directamente por
  // splitTextToSize en jsPDF. El párrafo se renderiza en estilo uniforme (normal).
  normal(doc)

  return y0 + blockH
}

// ─── BLOCK 2: Período ─────────────────────────────────────────────────────────
function renderPeriodo(
  doc: jsPDF,
  empleado: CTSEmpleado,
  periodo: CTSPeriodo,
  y0: number
): number {
  const PAD = 3
  const lineH = 6
  const blockH = PAD + lineH * 3 + PAD + 2

  box(doc, ML, y0, PW, blockH)

  const labelPeriodo = getLabelPeriodo(periodo.semestre, periodo.anio)
  const fechaInicio = formatDate(periodo.fecha_inicio)
  const fechaFin = formatDate(periodo.fecha_fin)

  doc.setFontSize(9.5)
  bold(doc)
  tL(doc, '1.- Período que se liquida:', ML + PAD, y0 + PAD + 4)

  normal(doc)
  tL(doc, labelPeriodo, ML + PAD + 20, y0 + PAD + 4 + lineH)
  tL(
    doc,
    `Del ${fechaInicio} al ${fechaFin}    [ ${empleado.meses_computados.toFixed(2)} meses ]`,
    ML + PAD + 20,
    y0 + PAD + 4 + lineH * 2
  )

  return y0 + blockH
}

// ─── BLOCK 3: Remuneración Computable ─────────────────────────────────────────
function renderRemuneracion(
  doc: jsPDF,
  empleado: CTSEmpleado,
  y0: number,
  rcTotal?: number
): number {
  const PAD = 3
  const lineH = 6
  const indentLabel = ML + PAD + 10
  const colMonto = XR - PAD
  const colSimbolo = colMonto - 32

  const rows: [string, number][] = [
    ['Básico', empleado.sueldo_basico],
    ['Asignación Familiar', empleado.asig_familiar],
    ['Gratificaciones (sextos)', empleado.sexto_grati],
    ['Promedio de Feriados', empleado.promedio_feriados],
  ]

  const blockH = PAD + lineH + rows.length * lineH + lineH + PAD + 2

  box(doc, ML, y0, PW, blockH)

  doc.setFontSize(9.5)
  bold(doc)
  tL(doc, '2.- Remuneración Computable:', ML + PAD, y0 + PAD + 4)

  let ry = y0 + PAD + 4 + lineH
  normal(doc)

  for (const [label, monto] of rows) {
    tL(doc, `-   ${label}`, indentLabel, ry)
    tL(doc, 'S/.', colSimbolo, ry)
    tR(doc, formatMonto(monto), colMonto, ry)
    ry += lineH
  }

  // Línea separadora antes del total
  hl(doc, colSimbolo - 5, ry - 1, XR)

  // rc_mensual fallback: if stored as 0 (e.g. import parse failure), recompute from components
  const rcDisplay =
    rcTotal ??
    (empleado.rc_mensual > 0
      ? empleado.rc_mensual
      : empleado.sueldo_basico + empleado.asig_familiar + empleado.sexto_grati + empleado.promedio_feriados)

  bold(doc)
  tL(doc, 'TOTAL', colSimbolo - 30, ry + 2)
  tL(doc, 'S/.', colSimbolo, ry + 2)
  tR(doc, formatMonto(rcDisplay), colMonto, ry + 2)
  normal(doc)

  return y0 + blockH
}

// ─── BLOCK 4: Cálculo ─────────────────────────────────────────────────────────
function renderCalculo(
  doc: jsPDF,
  empleado: CTSEmpleado,
  y0: number,
  rcTotal?: number
): number {
  const PAD = 3
  const lineH = 6
  const colMonto = XR - PAD
  const colSimbolo = colMonto - 32
  const indentLabel = ML + PAD + 10

  const intereses =
    empleado.monto_con_intereses != null
      ? empleado.monto_con_intereses - empleado.monto_cts
      : 0

  const totalConIntereses = empleado.monto_con_intereses ?? empleado.monto_cts

  const blockH = PAD + lineH + lineH + lineH + lineH + lineH + PAD + 2

  box(doc, ML, y0, PW, blockH)

  doc.setFontSize(9.5)
  bold(doc)
  tL(doc, 'CÁLCULO:', ML + PAD, y0 + PAD + 4)

  normal(doc)
  let ry = y0 + PAD + 4 + lineH

  tL(doc, 'Por los meses completos:', indentLabel, ry)
  ry += lineH

  // Fórmula: RC/12 × meses (use rcTotal fallback if rc_mensual is 0)
  const rcForFormula =
    rcTotal ??
    (empleado.rc_mensual > 0
      ? empleado.rc_mensual
      : empleado.sueldo_basico + empleado.asig_familiar + empleado.sexto_grati + empleado.promedio_feriados)
  const formula = `S/. ${formatMonto(rcForFormula)} / 12  x  ${empleado.meses_computados.toFixed(2)}`
  tL(doc, formula, indentLabel, ry)
  tL(doc, 'S/.', colSimbolo, ry)
  tR(doc, formatMonto(empleado.monto_cts), colMonto, ry)
  ry += lineH

  tL(doc, 'Intereses', colSimbolo - 30, ry)
  tL(doc, 'S/.', colSimbolo, ry)
  tR(doc, formatMonto(intereses), colMonto, ry)
  ry += lineH

  // Línea antes del total
  hl(doc, colSimbolo - 5, ry - 1, XR)

  bold(doc)
  tL(doc, 'TOTAL', colSimbolo - 30, ry + 2)
  tL(doc, 'S/.', colSimbolo, ry + 2)
  tR(doc, formatMonto(totalConIntereses), colMonto, ry + 2)
  normal(doc)

  return y0 + blockH
}

// ─── BLOCK 5: Monto depositado y firmas ───────────────────────────────────────
function renderMontoYFirmas(
  doc: jsPDF,
  empleado: CTSEmpleado,
  firmaDataUrl: string,
  y0: number
): number {
  const PAD = 3
  const blockH = 50

  box(doc, ML, y0, PW, blockH)

  const montoDepositado =
    empleado.monto_depositado ??
    empleado.monto_con_intereses ??
    empleado.monto_cts

  doc.setFontSize(10)
  bold(doc)
  tL(doc, 'MONTO DEPOSITADO :', ML + PAD, y0 + PAD + 6)
  tL(doc, 'S/.', ML + 80, y0 + PAD + 6)
  tR(doc, formatMonto(montoDepositado), ML + 130, y0 + PAD + 6)

  // Firma del representante (lado derecho)
  const rightSigX = ML + PW * 0.75
  const leftSigX = ML + PW * 0.25
  const sigY = y0 + 36
  const sigW = 55

  // Firma del representante — centrada entre el monto y la línea de firma
  if (firmaDataUrl) {
    try {
      doc.addImage(firmaDataUrl, 'PNG', rightSigX - 25, y0 + 13, 50, 20)
    } catch {
      // firma not shown if image fails
    }
  }

  normal(doc)
  doc.setFontSize(8.5)

  // Líneas de firma
  hl(doc, leftSigX - sigW / 2, sigY, leftSigX + sigW / 2)
  hl(doc, rightSigX - sigW / 2, sigY, rightSigX + sigW / 2)

  doc.setFontSize(9)
  bold(doc)
  tC(doc, 'Firma del Trabajador', leftSigX, sigY + 5)
  tC(doc, 'Firma del Representante', rightSigX, sigY + 5)

  // Centro de costo
  normal(doc)
  doc.setFontSize(8.5)
  tL(doc, `CENTRO DE COSTO  [ ${empleado.centro_costo ?? '—'} ]`, ML + PAD, y0 + blockH - 4)

  return y0 + blockH
}

// ─── Render one page onto an existing doc ─────────────────────────────────────

function renderPaginaCTS(
  doc: jsPDF,
  empleado: CTSEmpleado,
  periodo: CTSPeriodo,
  logoDataUrl: string,
  firmaDataUrl: string
): void {
  const rcTotal =
    empleado.rc_mensual > 0
      ? empleado.rc_mensual
      : empleado.sueldo_basico + empleado.asig_familiar + empleado.sexto_grati + empleado.promedio_feriados

  let y = MT
  y = renderHeader(doc, logoDataUrl, y) + 3
  y = renderParagrafoLegal(doc, empleado, periodo, y) + 3
  y = renderPeriodo(doc, empleado, periodo, y) + 3
  y = renderRemuneracion(doc, empleado, y, rcTotal) + 3
  y = renderCalculo(doc, empleado, y, rcTotal) + 3
  renderMontoYFirmas(doc, empleado, firmaDataUrl, y)
}

// ─── Multi-page PDF (all employees in one doc) ─────────────────────────────────

export async function generarBoletasCTSPdf(
  empleados: CTSEmpleado[],
  periodo: CTSPeriodo
): Promise<jsPDF> {
  const [logoDataUrl, firmaDataUrl] = await Promise.all([
    loadImageDataUrl('/imgs/prisma_logo.png'),
    loadImageDataUrl('/imgs/firma.png'),
  ])

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  empleados.forEach((emp, i) => {
    if (i > 0) doc.addPage()
    renderPaginaCTS(doc, emp, periodo, logoDataUrl, firmaDataUrl)
  })

  return doc
}

// ─── Public helpers ────────────────────────────────────────────────────────────

export async function previewBoletaCTS(
  empleado: CTSEmpleado,
  periodo: CTSPeriodo
): Promise<void> {
  const doc = await generarBoletasCTSPdf([empleado], periodo)
  const url = URL.createObjectURL(doc.output('blob'))
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function printBoletasCTS(
  empleados: CTSEmpleado[],
  periodo: CTSPeriodo
): Promise<void> {
  const doc = await generarBoletasCTSPdf(empleados, periodo)
  doc.autoPrint()
  const url = URL.createObjectURL(doc.output('blob'))
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function downloadAllBoletasCTS(
  empleados: CTSEmpleado[],
  periodo: CTSPeriodo
): Promise<void> {
  const doc = await generarBoletasCTSPdf(empleados, periodo)
  doc.save(`CTS_${periodo.semestre}_${periodo.anio}_boletas.pdf`)
}

// ─── Función individual (backward compat) ─────────────────────────────────────

export async function generarBoletaCTS(
  empleado: CTSEmpleado,
  periodo: CTSPeriodo
): Promise<Blob> {
  const doc = await generarBoletasCTSPdf([empleado], periodo)
  return doc.output('blob')
}
