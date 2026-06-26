'use strict';

/**
 * Script de importación masiva de empleados desde Excel real.
 *
 * Uso:
 *   cd backend
 *   node prisma/seed/import-real-data.js <ruta-al-excel.xlsx>
 *
 * Estructura del Excel esperada:
 *   - Fila 7 (row index 6): cabeceras de columna (B7:BT7)
 *   - Filas 8–867 (row index 7–866): datos de empleados
 *
 * Reporta OK/FALLA por DNI y un resumen de fallos al final.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const xlsx = require('xlsx');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({ log: ['error'] });

// ─── Configuración ────────────────────────────────────────────────────────────

const EXCEL_PATH = process.argv[2];
if (!EXCEL_PATH) {
  console.error('Uso: node import-real-data.js <ruta-al-excel.xlsx>');
  process.exit(1);
}

const HEADER_ROW_IDX = 5;  // Fila 6 en Excel (0-indexed)
const DATA_START_IDX = 6;  // Fila 7 en Excel (0-indexed)
const DATA_END_IDX   = 866; // Fila 867 en Excel (0-indexed)

// ─── Utilidades de fecha ──────────────────────────────────────────────────────

const ANIO_MIN = 1900;
const ANIO_MAX = 2100;

function fechaValida(d) {
  if (!(d instanceof Date) || isNaN(d.getTime())) return false;
  const y = d.getFullYear();
  return y >= ANIO_MIN && y <= ANIO_MAX;
}

/**
 * Parsea fecha en formato M/D/YYYY o M/D/YY (estilo americano).
 * Usado para: fecha_nacimiento, fecha_ingreso, ante_policiales, contratos.
 */
function parseFechaMDY(val) {
  if (!val) return null;
  if (val instanceof Date) return fechaValida(val) ? val : null;
  const s = String(val).trim();
  if (!s || s === '-' || /^(falta|no registra|pendiente)$/i.test(s)) return null;

  const primero = s.split(/\s*[-–]\s*/)[0].trim();
  const partes = primero.split('/');
  if (partes.length === 3) {
    const mes  = parseInt(partes[0], 10);
    const dia  = parseInt(partes[1], 10);
    let   anio = parseInt(partes[2], 10);
    if (anio < 100) anio += anio < 30 ? 2000 : 1900;
    if (!isNaN(mes) && !isNaN(dia) && !isNaN(anio)
        && mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31
        && anio >= ANIO_MIN && anio <= ANIO_MAX) {
      return new Date(anio, mes - 1, dia);
    }
  }
  return null;
}

/**
 * Parsea fecha en formato DD/MM/YYYY o DD/MM/YY (estilo europeo).
 * Usado para: fecha_ingreso_planilla, fecha_vencimiento_brevete.
 */
function parseFechaDMY(val) {
  if (!val) return null;
  if (val instanceof Date) return fechaValida(val) ? val : null;
  const s = String(val).trim();
  if (!s || s === '-' || /^(falta|no registra|pendiente)$/i.test(s)) return null;

  const primero = s.split(/\s*[-–]\s*/)[0].trim();
  const partes = primero.split('/');
  if (partes.length === 3) {
    const dia  = parseInt(partes[0], 10);
    const mes  = parseInt(partes[1], 10);
    let   anio = parseInt(partes[2], 10);
    if (anio < 100) anio += anio < 30 ? 2000 : 1900;
    if (!isNaN(mes) && !isNaN(dia) && !isNaN(anio)
        && mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31
        && anio >= ANIO_MIN && anio <= ANIO_MAX) {
      return new Date(anio, mes - 1, dia);
    }
  }
  return null;
}

/**
 * Intenta parsear una fecha con ambos formatos.
 * Heurística: si el primer número > 12 → DD/MM.
 */
function parseFechaAuto(val) {
  if (!val) return null;
  if (val instanceof Date) return fechaValida(val) ? val : null;
  const s = String(val).trim();
  if (!s || s === '-' || /^(falta|no registra|pendiente)$/i.test(s)) return null;

  const primero = s.split(/\s*[-–]\s*/)[0].trim();
  const partes = primero.split('/');
  if (partes.length === 3) {
    const n1 = parseInt(partes[0], 10);
    if (n1 > 12) return parseFechaDMY(primero);
    return parseFechaMDY(primero);
  }
  return null;
}

/** Convierte valor de celda a string limpio, o null si está vacío / es "FALTA" */
function toStr(val) {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) return null; // dates in doc fields → don't store as text
  const s = String(val).trim();
  if (!s || s === '-' || /^(falta|no registra)$/i.test(s)) return null;
  return s;
}

/** Convierte valor a número decimal, o null */
function toDecimal(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return val;
  const n = parseFloat(String(val).replace(/,/g, '').trim());
  return isNaN(n) ? null : n;
}

/** Limpia un DNI: quita espacios y ceros a la izquierda excedentes, valida 7-8 dígitos */
function limpiarDni(val) {
  if (!val) return null;
  let s = String(val).trim().replace(/\s+/g, '');
  // Solo dígitos
  if (!/^\d+$/.test(s)) return null;
  // Quitar ceros iniciales si es mayor a 8 dígitos
  while (s.length > 8 && s.startsWith('0')) {
    s = s.slice(1);
  }
  if (s.length < 7 || s.length > 8) return null;
  return s;
}

// ─── Detección de columnas ────────────────────────────────────────────────────

function normHeader(h) {
  if (h instanceof Date) return 'FECHA_' + h.getFullYear();
  return String(h)
    .trim()
    .toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

// Mapeo de cabecera normalizada → nombre de campo interno
// Para BANCO (aparece dos veces) se maneja por posición más abajo
const HEADER_MAP = {
  'ESTADO':                                    'estado_excel',
  'NACIONALIDAD':                              'nacionalidad',
  'SEXO':                                      'sexo',
  'DNI / CE':                                  'dni',
  'DNI/CE':                                    'dni',
  'APELLIDO PATERNO':                          'apellido_paterno',
  'APELLIDO MATERNO':                          'apellido_materno',
  'NOMBRES':                                   'nombres',
  'CARGO U OCUPACION':                         'cargo_ocupacion',
  'CARGO U OCUPACION':                         'cargo_ocupacion',
  'FECHA DE NACIMIENTO':                       'fecha_nacimiento',
  'ESTADO CIVIL':                              'estado_civil',
  'BASE':                                      'ubicacion',
  'CENTRO DE COSTO':                           'area',
  'TURNO':                                     'turno',
  'FECHA DE INGRESO':                          'fecha_ingreso',
  'FECHA DE INGRESO A PLANILLA':               'fecha_ingreso_planilla',
  'DIRECCION':                                 'direccion',
  'MOVIL':                                     'movil',
  'F-16 FICHA REGISTRAL':                      'f16',
  'DECL. JURADA DOMICILIO':                    'decl_jurada',
  'COPIA DE DNI':                              'copia_dni',
  'COPIA DE BREVETE':                          'copia_brevete',
  'FECHA DE VENCIMIENTO BREVETE':              'fecha_venc_brevete',
  'CARNET DE SANIDAD':                         'carnet_sanidad',
  'ANTE. POLICIALES  FECHA DE EMISION':        'ante_policiales',
  'ANTE. POLICIALES FECHA DE EMISION':         'ante_policiales',
  'ANTE. PENALES  FECHA DE EMISION':           'ante_penales',
  'ANTE. PENALES FECHA DE EMISION':            'ante_penales',
  'ANTE. JUDICIALES  FECHA DE EMISION':        'ante_judiciales',
  'ANTE. JUDICIALES FECHA DE EMISION':         'ante_judiciales',
  'CURRICULUM VITAE':                          'curriculum',
  'ALTA SUNAT':                                'alta_sunat',
  'DNI HIJOS':                                 'dni_hijos',
  'CERTFICADOS':                               'certificados',
  'CERTIFICADOS':                              'certificados',
  'ANEXO II-CONTRATO (SOLO CONDUCTORES)':      'anexo_ii',
  'CARGO DE POLITICA SALARIAL':                'cargo_politica',
  'TIPO DE CONTRATO':                          'tipo_contrato_header',
  'VENCIMIENTO DE CONTRATO':                   'vencimiento_contrato',
  '1 CONTRATO':                                'contrato_1',
  '2 CONTRATO':                                'contrato_2',
  '3 CONTRATO':                                'contrato_3',
  '4 CONTRATO':                                'contrato_4',
  '5 CONTRATO':                                'contrato_5',
  '6 CONTRATO':                                'contrato_6',
  '7 CONTRATO':                                'contrato_7',
  '8 CONTRATO':                                'contrato_8',
  '9 CONTRATO':                                'contrato_9',
  '10 CONTRATO':                               'contrato_10',
  '11 CONTRATO':                               'contrato_11',
  '12 CONTRATO':                               'contrato_12',
  '13 CONTRATO':                               'contrato_13',
  '14 CONTRATO':                               'contrato_14',
  '15 CONTRATO':                               'contrato_15',
  '16 CONTRATO':                               'contrato_16',
  '17 CONTRATO':                               'contrato_17',
  '18 CONTRATO':                               'contrato_18',
  'OBSERVACION':                               'observaciones',
  'OBSERVACIONES':                             'observaciones',
  '0-3':                                       'rango_0_3',
  '3-6':                                       'rango_3_6',
  '6-9':                                       'rango_6_9',
  '9-12':                                      'rango_9_12',
  'FECHA DE CESE':                             'fecha_cese',
  'SUELDO':                                    'sueldo',
  'ASIGNACION FAMILIAR':                       'asignacion_familiar',
  'AFP':                                       'afp',
  'ONP':                                       'onp',
  'SCUI - SPP':                                'cuspp',
  'COMISION':                                  'tipo_comision',
  'F.I  SPP':                                  'fi_spp',
  'F.I SPP':                                   'fi_spp',
  'CUENTA SUELDO':                             'cuenta_sueldo',
  'CCI CUENTA SUELDO':                         'cci_sueldo',
  'CUENTA CTS':                                'cuenta_cts',
};

/**
 * Construye el mapa de índice de columna → campo interno.
 * Para la cabecera "BANCO" (duplicada) asigna banco_sueldo la primera vez y banco_cts la segunda.
 */
function buildColMap(headerRow) {
  const colMap = {};
  let bancoCount = 0;
  for (let i = 0; i < headerRow.length; i++) {
    const raw = headerRow[i];
    if (raw === null || raw === undefined) continue;
    const h = normHeader(raw);

    // Cabecera "BANCO" duplicada
    if (h === 'BANCO') {
      bancoCount++;
      colMap[i] = bancoCount === 1 ? 'banco_sueldo' : 'banco_cts';
      continue;
    }

    // Contratos: "1° CONTRATO", "1º CONTRATO", etc. → normalizar
    const matchContrato = h.match(/^(\d+)[°º]?\s*CONTRATO$/);
    if (matchContrato) {
      const n = parseInt(matchContrato[1], 10);
      colMap[i] = `contrato_${n}`;
      continue;
    }

    const campo = HEADER_MAP[h];
    if (campo) {
      colMap[i] = campo;
    }
    // La columna "1/1/2026" (especial) se ignora implícitamente
  }
  return colMap;
}

/** Extrae un objeto de datos de una fila usando el mapa de columnas */
function extractRow(row, colMap) {
  const data = {};
  for (const [colIdx, campo] of Object.entries(colMap)) {
    data[campo] = row[parseInt(colIdx, 10)] ?? null;
  }
  return data;
}

// ─── Lógica de inserción ──────────────────────────────────────────────────────

/**
 * Cuando un DNI ya existe Y la fila tiene fecha_cese, es un periodo histórico (reintegro).
 * Crea los periodos_laborales (histórico + activo) y agrega los contratos de ese periodo.
 */
async function insertarPeriodoHistorico(d) {
  const dni = limpiarDni(d.dni);

  const fechaCese = parseFechaMDY(d.fecha_cese) || parseFechaDMY(d.fecha_cese);
  const fechaIngresoHistorico = parseFechaMDY(d.fecha_ingreso) || parseFechaDMY(d.fecha_ingreso) || new Date();
  const ubicacionRawH = toStr(d.ubicacion) ?? '';
  const esAdminH = ubicacionRawH.trim().toUpperCase().includes('ADMINISTRACION') ||
                   ubicacionRawH.trim().toUpperCase().includes('ADMINISTRACIÓN');
  const tipoEmpleadoHistorico = esAdminH ? 'ADMINISTRATIVO' : 'OPERATIVO';

  const empleado = await prisma.empleado.findUnique({
    where: { dni },
    include: {
      informacion_laboral: true,
      periodos_laborales: { orderBy: { numero_periodo: 'desc' }, take: 1 },
      contratos: { orderBy: { numero_contrato: 'desc' }, take: 1 },
    },
  });

  if (!empleado) {
    return { ok: false, tipo: 'reintegro', dni, error: 'Empleado no encontrado al procesar periodo histórico' };
  }

  try {
    // Solo crear periodos si el empleado aún no los tiene (migrate-periodos los crea después,
    // pero aquí necesitamos crearlos para poder numerar correctamente).
    if (empleado.periodos_laborales.length === 0) {
      // Periodo 1: el histórico (cesado)
      await prisma.periodoLaboral.create({
        data: {
          empleado_id:    empleado.id,
          numero_periodo: 1,
          tipo_periodo:   'INICIAL',
          tipo_empleado:  tipoEmpleadoHistorico,
          fecha_inicio:   fechaIngresoHistorico,
          fecha_fin:      fechaCese,
        },
      });

      // Periodo 2: el activo actual (datos ya guardados en informacion_laboral al importar la primera fila)
      if (empleado.informacion_laboral) {
        await prisma.periodoLaboral.create({
          data: {
            empleado_id:    empleado.id,
            numero_periodo: 2,
            tipo_periodo:   'REINGRESO',
            tipo_empleado:  'OPERATIVO',
            fecha_inicio:   empleado.informacion_laboral.fecha_ingreso,
            fecha_fin:      null,
          },
        });
      }
    }

    // Agregar contratos del periodo histórico después de los ya existentes
    const maxContrato = empleado.contratos[0]?.numero_contrato ?? 0;
    const tipoContratoGeneral = toStr(d.tipo_contrato_header) || 'PLAZO FIJO';
    let contratoOffset = maxContrato;

    for (let n = 1; n <= 18; n++) {
      const val = d[`contrato_${n}`];
      if (!val) continue;
      const valStr = String(val).trim();
      if (!valStr) continue;

      const esIndet = /^indeterminado$/i.test(valStr);
      const fechaInicio = esIndet
        ? fechaIngresoHistorico
        : (parseFechaMDY(valStr) || parseFechaDMY(valStr));
      if (!fechaInicio) continue;

      contratoOffset++;
      await prisma.contrato.create({
        data: {
          empleado_id:      empleado.id,
          numero_contrato:  contratoOffset,
          tipo_contrato:    esIndet ? 'INDETERMINADO' : tipoContratoGeneral,
          fecha_inicio:     fechaInicio,
          fecha_vencimiento: null,
          estado:           'VENCIDO',
        },
      });
    }

    const nombre = `${empleado.apellido_paterno} ${empleado.apellido_materno}, ${empleado.nombres}`;
    return { ok: true, tipo: 'reintegro', dni, nombre };

  } catch (err) {
    return { ok: false, tipo: 'reintegro', dni, error: err.message };
  }
}

async function insertarEmpleado(d, tipoIds) {
  const dni = limpiarDni(d.dni);
  if (!dni) {
    return { ok: false, tipo: 'nuevo', dni: String(d.dni || '').trim(), error: 'DNI inválido o vacío' };
  }

  // Verificar duplicado
  const existe = await prisma.empleado.findUnique({ where: { dni } });
  if (existe) {
    // Si tiene fecha_cese → es un periodo histórico de un reintegrado → procesar aparte
    const fechaCese = parseFechaMDY(d.fecha_cese) || parseFechaDMY(d.fecha_cese);
    if (fechaCese) return insertarPeriodoHistorico(d);
    return { ok: false, tipo: 'nuevo', dni, error: 'DNI ya existe en la base de datos' };
  }

  // Determinar si es cesado
  const fechaCese = parseFechaMDY(d.fecha_cese) || parseFechaDMY(d.fecha_cese);
  const esCesado  = fechaCese != null;

  // Base "ADMINISTRACION" → ADMINISTRATIVO; cualquier otra (o vacía) → OPERATIVO
  const ubicacionRaw = toStr(d.ubicacion) ?? '';
  const esAdministrativo = ubicacionRaw.trim().toUpperCase().includes('ADMINISTRACION') ||
                           ubicacionRaw.trim().toUpperCase().includes('ADMINISTRACIÓN');
  const tipoEmpleadoId = esCesado
    ? (tipoIds.CESADO ?? 3)
    : esAdministrativo ? (tipoIds.ADMINISTRATIVO ?? 2) : (tipoIds.OPERATIVO ?? 1);
  const estadoLaboral  = esCesado ? 'CESADO' : 'PLANILLA';

  // Fechas principales
  const fechaNacimiento     = parseFechaMDY(d.fecha_nacimiento) || new Date('1990-01-01');
  const fechaIngreso        = parseFechaMDY(d.fecha_ingreso) || new Date();
  const fechaIngresoPlanilla = parseFechaDMY(d.fecha_ingreso_planilla) || fechaIngreso;

  try {
    // 1. Empleado base
    const empleado = await prisma.empleado.create({
      data: {
        dni,
        apellido_paterno:  String(d.apellido_paterno || '').trim().toUpperCase(),
        apellido_materno:  String(d.apellido_materno || '').trim().toUpperCase(),
        nombres:           String(d.nombres || '').trim().toUpperCase(),
        fecha_nacimiento:  fechaNacimiento,
        sexo:              toStr(d.sexo) || null,
        nacionalidad:      toStr(d.nacionalidad) || 'PERUANA',
        estado_civil:      toStr(d.estado_civil) || null,
      },
    });

    // 2. Información laboral
    await prisma.informacionLaboral.create({
      data: {
        empleado_id:             empleado.id,
        tipo_empleado_id:        tipoEmpleadoId,
        cargo_ocupacion:         toStr(d.cargo_ocupacion) || 'SIN ESPECIFICAR',
        area:                    toStr(d.area) || 'SIN ESPECIFICAR',
        ubicacion:               toStr(d.ubicacion) || 'SIN ESPECIFICAR',
        turno:                   toStr(d.turno) || null,
        fecha_ingreso:           fechaIngreso,
        fecha_ingreso_planilla:  fechaIngresoPlanilla,
        estado:                  estadoLaboral,
        cargo_politica_salarial: toStr(d.cargo_politica) || null,
        fecha_ceses:             fechaCese || null,
      },
    });

    // 3. Contacto
    // Limpiar teléfono: tomar solo el primer número si hay varios (ej: "982807967-960626108")
    let telefonoMovil = toStr(d.movil);
    if (telefonoMovil) {
      telefonoMovil = telefonoMovil.split(/[-/,\s]+/)[0].trim().substring(0, 15);
    }

    await prisma.contacto.create({
      data: {
        empleado_id:    empleado.id,
        direccion:      toStr(d.direccion) || 'SIN ESPECIFICAR',
        telefono_movil: telefonoMovil || null,
      },
    });

    // 4. Documentación
    const fechaVencBrevete = parseFechaDMY(d.fecha_venc_brevete);
    const antePoliciales   = parseFechaMDY(d.ante_policiales);
    const antePenales      = parseFechaMDY(d.ante_penales);
    const anteJudiciales   = parseFechaMDY(d.ante_judiciales);

    await prisma.documentacion.create({
      data: {
        empleado_id:                   empleado.id,
        f16_ficha_registral:           toStr(d.f16) || null,
        decl_jurada_domicilio:         toStr(d.decl_jurada) || null,
        copia_dni:                     toStr(d.copia_dni) || null,
        copia_brevete:                 toStr(d.copia_brevete) || null,
        fecha_vencimiento_brevete:     fechaVencBrevete || null,
        carnet_sanidad:                toStr(d.carnet_sanidad) || null,
        ante_policiales_fecha_emision: antePoliciales || null,
        ante_penales_fecha_emision:    antePenales || null,
        ante_judiciales_fecha_emision: anteJudiciales || null,
        curriculum_vitae:              toStr(d.curriculum) || null,
        alta_sunat:                    toStr(d.alta_sunat) || null,
        dni_hijos:                     toStr(d.dni_hijos) || null,
        certificados:                  toStr(d.certificados) || null,
        anexo_ii_contrato:             toStr(d.anexo_ii) || null,
      },
    });

    // 5. Contratos (hasta 18)
    const tipoContratoGeneral = toStr(d.tipo_contrato_header) || 'PLAZO FIJO';
    for (let n = 1; n <= 18; n++) {
      const val = d[`contrato_${n}`];
      if (!val) continue;
      const valStr = String(val).trim();
      if (!valStr) continue;

      const esIndet = /^indeterminado$/i.test(valStr);
      let fechaInicio;
      if (esIndet) {
        fechaInicio = fechaIngreso; // fallback al ingreso
      } else {
        fechaInicio = parseFechaMDY(valStr) || parseFechaDMY(valStr);
      }
      if (!fechaInicio) continue;

      const tipoContrato = esIndet ? 'INDETERMINADO' : tipoContratoGeneral;
      await prisma.contrato.create({
        data: {
          empleado_id:      empleado.id,
          numero_contrato:  n,
          tipo_contrato:    tipoContrato,
          fecha_inicio:     fechaInicio,
          fecha_vencimiento: null,
          estado:           'VIGENTE',
        },
      });
    }

    // 6. Información de hijos
    const rango03  = parseInt(d.rango_0_3  || 0, 10) || 0;
    const rango36  = parseInt(d.rango_3_6  || 0, 10) || 0;
    const rango69  = parseInt(d.rango_6_9  || 0, 10) || 0;
    const rango912 = parseInt(d.rango_9_12 || 0, 10) || 0;

    // Si tiene asignación familiar pero no tiene rangos, asumir 1 hijo sin rango definido
    const asignacion = toDecimal(d.asignacion_familiar) || 0;
    const totalHijosCalc = rango03 + rango36 + rango69 + rango912;

    await prisma.informacionHijos.create({
      data: {
        empleado_id:         empleado.id,
        rango_0_3:           rango03,
        rango_3_6:           rango36,
        rango_6_9:           rango69,
        rango_9_12:          rango912,
        total_hijos:         totalHijosCalc,
        fecha_actualizacion: new Date(),
      },
    });

    // 7. Salario
    const sueldo = toDecimal(d.sueldo) || 0;
    await prisma.salario.create({
      data: {
        empleado_id:          empleado.id,
        sueldo_basico:        sueldo,
        asignacion_familiar:  asignacion,
        bonificacion_especial: 0,
        horas_extra_autorizadas: 0,
        bonificacion_movilidad: 0,
        bonificacion_alimentacion: 0,
        otros_ingresos: 0,
        descuento_tardanzas: 0,
        descuento_faltas: 0,
        prestamos_empresa: 0,
        otros_descuentos: 0,
        fecha_vigencia_desde: fechaIngresoPlanilla,
        fecha_vigencia_hasta: null,
        estado: 'VIGENTE',
      },
    });

    // 8. Fondos de pensión
    const afpNombre    = toStr(d.afp);
    const onpVal       = toStr(d.onp);
    const esSPP        = afpNombre && !/^(snp|onp|-|)$/i.test(afpNombre);
    const tipoPension  = esSPP ? 'SPP' : 'SNP';
    const cuspp        = toStr(d.cuspp);
    const tipoComision = toStr(d.tipo_comision);
    const fiSpp        = toStr(d.fi_spp); // almacenado como texto

    await prisma.fondosPension.create({
      data: {
        empleado_id:         empleado.id,
        tipo_pension:        tipoPension,
        afp_nombre:          esSPP ? afpNombre : null,
        numero_cuspp:        cuspp || null,
        fecha_afiliacion:    fechaIngresoPlanilla,
        fondo_tipo:          tipoComision || null,
        fondo_inversion_spp: fiSpp || null,
        aporte_voluntario:   0,
        estado:              'ACTIVO',
      },
    });

    // 9. Información bancaria
    const bancoSueldo  = toStr(d.banco_sueldo)  || 'SIN ESPECIFICAR';
    const cuentaSueldo = toStr(d.cuenta_sueldo) || '0000000000';
    const cciSueldo    = toStr(d.cci_sueldo)    || '00000000000000000000';
    const bancoCts     = toStr(d.banco_cts)     || null;
    const cuentaCts    = toStr(d.cuenta_cts)    || null;

    await prisma.informacionBancaria.create({
      data: {
        empleado_id:   empleado.id,
        banco:         bancoSueldo,
        numero_cuenta: cuentaSueldo,
        cci:           cciSueldo,
        banco_cts:     bancoCts,
        cuenta_cts:    cuentaCts,
        cci_cts:       null,
        estado:        'ACTIVO',
      },
    });

    const nombre = `${empleado.apellido_paterno} ${empleado.apellido_materno}, ${empleado.nombres}`;
    return { ok: true, tipo: 'nuevo', dni, nombre };

  } catch (err) {
    // Intentar limpiar el registro parcial si el empleado fue creado
    try {
      await prisma.empleado.delete({ where: { dni } });
    } catch (_) {}
    return { ok: false, tipo: 'nuevo', dni, error: err.message };
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  // Cargar tipo_empleado IDs
  const tipos = await prisma.tipoEmpleado.findMany({ select: { id: true, nombre: true } });
  const tipoIds = {};
  for (const t of tipos) tipoIds[t.nombre] = t.id;

  if (!tipoIds.OPERATIVO || !tipoIds.CESADO) {
    console.error('ERROR: No se encontraron los tipos de empleado OPERATIVO/CESADO en la BD.');
    console.error('Ejecuta primero: node prisma/seed/seed.js');
    process.exit(1);
  }

  // Leer Excel
  console.log(`\nLeyendo Excel: ${EXCEL_PATH}`);
  // cellDates: false evita que xlsx convierta seriales de fecha a objetos Date con años inválidos.
  // raw: false formatea los valores según el formato de celda (fechas quedan como "M/D/YYYY").
  const wb = xlsx.readFile(EXCEL_PATH, { cellDates: false, raw: false });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];

  const allRows = xlsx.utils.sheet_to_json(ws, {
    header: 1,
    defval: null,
    raw: false,
    dateNF: 'mm/dd/yyyy',
  });

  if (allRows.length <= HEADER_ROW_IDX) {
    console.error(`El archivo tiene menos de ${HEADER_ROW_IDX + 1} filas.`);
    process.exit(1);
  }

  // Auto-detectar fila de cabeceras buscando "DNI" en las primeras 15 filas
  let headerRowIdx = HEADER_ROW_IDX;
  let colMap = buildColMap(allRows[HEADER_ROW_IDX]);

  if (!Object.values(colMap).includes('dni')) {
    console.log('Cabecera no encontrada en fila configurada. Buscando en filas 1-15...');
    let encontrado = false;
    for (let ri = 0; ri < Math.min(15, allRows.length); ri++) {
      const cm = buildColMap(allRows[ri]);
      if (Object.values(cm).includes('dni')) {
        headerRowIdx = ri;
        colMap = cm;
        encontrado = true;
        console.log(`  -> Cabeceras encontradas en fila ${ri + 1}`);
        break;
      }
    }
    if (!encontrado) {
      console.error('\nNo se encontró la columna DNI / CE en ninguna de las primeras 15 filas.');
      console.error('Contenido de las primeras 10 filas (columnas B en adelante):');
      for (let ri = 0; ri < Math.min(10, allRows.length); ri++) {
        const celdas = (allRows[ri] || []).slice(1, 10).map(v =>
          v == null ? '(vacío)' : String(v).substring(0, 20)
        );
        console.error(`  Fila ${ri + 1}: ${celdas.join(' | ')}`);
      }
      process.exit(1);
    }
  }

  const dataStartIdx = headerRowIdx + 1;

  console.log(`Columnas detectadas: ${Object.keys(colMap).length}`);
  console.log(`Filas a procesar: ${dataStartIdx + 1} a ${DATA_END_IDX + 1}\n`);
  console.log('─'.repeat(70));

  const fallos = [];
  let ok = 0;
  let reintegros = 0;
  let omitidos = 0;

  for (let rowIdx = dataStartIdx; rowIdx <= Math.min(DATA_END_IDX, allRows.length - 1); rowIdx++) {
    const row  = allRows[rowIdx];
    const data = extractRow(row, colMap);

    // Omitir fila si no hay DNI
    const dniRaw = data.dni;
    if (!dniRaw || String(dniRaw).trim() === '') {
      omitidos++;
      continue;
    }

    const resultado = await insertarEmpleado(data, tipoIds);
    const filaExcel = rowIdx + 1;

    if (resultado.ok) {
      if (resultado.tipo === 'reintegro') {
        reintegros++;
        console.log(`[REINT] Fila ${filaExcel} | DNI: ${resultado.dni} | ${resultado.nombre}`);
      } else {
        ok++;
        console.log(`[OK]    Fila ${filaExcel} | DNI: ${resultado.dni} | ${resultado.nombre}`);
      }
    } else {
      fallos.push({ fila: filaExcel, dni: resultado.dni, error: resultado.error });
      console.log(`[FALLA] Fila ${filaExcel} | DNI: ${resultado.dni} | ${resultado.error}`);
    }
  }

  // ─── Resumen ───────────────────────────────────────────────────────────────
  console.log('\n' + '═'.repeat(70));
  console.log('RESUMEN DE IMPORTACIÓN');
  console.log('═'.repeat(70));
  console.log(`  Insertados con éxito  : ${ok}`);
  console.log(`  Reintegros procesados : ${reintegros}`);
  console.log(`  Fallidos              : ${fallos.length}`);
  console.log(`  Filas omitidas (sin DNI): ${omitidos}`);

  if (fallos.length > 0) {
    console.log('\nDETALLE DE FALLOS:');
    console.log('─'.repeat(70));
    for (const f of fallos) {
      console.log(`  Fila ${String(f.fila).padStart(4)} | DNI: ${String(f.dni).padEnd(10)} | ${f.error}`);
    }
  }
  console.log('═'.repeat(70) + '\n');
}

main()
  .catch(err => {
    console.error('\nError fatal:', err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
