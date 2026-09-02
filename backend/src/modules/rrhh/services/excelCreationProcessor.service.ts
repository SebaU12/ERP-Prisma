import * as XLSX from 'xlsx';
import type { EmpleadoCreacionMasiva } from '../types/empleado.types';
import { esDniValido, normalizarDni } from './empleado/helpers';

export interface ResultadoProcesamientoCreacion {
  success: boolean;
  empleados: EmpleadoCreacionMasiva[];
  errores: string[];
  advertencias: string[];
  totalFilas: number;
  filasValidas: number;
  dni_duplicados_en_archivo: string[];
}

type CreationSheetRow = Array<string | number | boolean | null>;

interface CreationRowIssue {
  row: number;
  rawDni: string;
  normalizedDni: string;
  reason: string;
}

export class ExcelCreationProcessorService {
  private static getCellRawText(value: unknown): string {
    return String(value ?? '').trim();
  }

  private static isCsvBuffer(buffer: Buffer): boolean {
    const sample = buffer.toString('utf-8', 0, Math.min(buffer.length, 256));
    return sample.includes(',') && !sample.includes('PK\x03\x04');
  }

  private static normalizeWorksheetFromCsv(worksheet: XLSX.WorkSheet): XLSX.WorkSheet {
    if (!worksheet['!ref']) {
      return worksheet;
    }

    const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(worksheet, {
      header: 1,
      blankrows: true,
      raw: false,
      defval: '',
    });

    const normalizedRows = rows.map((row) => row.slice(1));
    return XLSX.utils.aoa_to_sheet(normalizedRows);
  }

  private static worksheetToRows(worksheet: XLSX.WorkSheet): CreationSheetRow[] {
    return XLSX.utils.sheet_to_json<CreationSheetRow>(worksheet, {
      header: 1,
      blankrows: true,
      raw: false,
      defval: '',
    });
  }

  private static getRowValue(rows: CreationSheetRow[], row1: number, col0: number): string {
    const row = rows[row1 - 1];
    if (!row) return '';
    return this.getCellRawText(row[col0]);
  }

  private static buildCellMap(rows: CreationSheetRow[]): XLSX.WorkSheet {
    return XLSX.utils.aoa_to_sheet(rows);
  }

  
  private static detectarFilaEncabezados(rows: CreationSheetRow[]): {
    headerRow0: number;
    dataRow1: number;
    tipoEmpleado: 'OPERATIVO' | 'ADMINISTRATIVO';
  } {
    for (let r = 0; r <= 10; r++) {
      const dniHeader = this.getRowValue(rows, r + 1, 4).toUpperCase();
      if (dniHeader) {
        if (dniHeader !== 'DNI' && dniHeader !== 'DNI / CE') {
          continue;
        }
        const colLHeader = this.getRowValue(rows, r + 1, 11).toUpperCase();
        const tipoEmpleado = colLHeader === 'BASE' ? 'OPERATIVO' : 'ADMINISTRATIVO';

        const nextRowDni = normalizarDni(this.getRowValue(rows, r + 2, 4));
        const dataRow1 = esDniValido(nextRowDni) ? r + 1 : r + 2;

        return { headerRow0: r, dataRow1, tipoEmpleado };
      }
    }
    return { headerRow0: 5, dataRow1: 7, tipoEmpleado: 'OPERATIVO' };
  }

  private static hasAlignedHeaderAtColumnE(rows: CreationSheetRow[]): boolean {
    for (let r = 0; r <= 10; r++) {
      const value = this.getRowValue(rows, r + 1, 4).toUpperCase();
      if (value === 'DNI' || value === 'DNI / CE') {
        return true;
      }
    }

    return false;
  }
  
  private static readonly CAMPOS_REQUERIDOS = [
    'dni', 
    'estado', 
    'nacionalidad', 
    'apellido_paterno', 
    'nombres'
  ];

  private static readonly COLUMNAS_BASICAS = {
    'B': 'estado',
    'C': 'nacionalidad',
    'D': 'sexo',
    'E': 'dni',
    'F': 'apellido_paterno',
    'G': 'apellido_materno',
    'H': 'nombres',
    'I': 'cargo_ocupacion',
    'J': 'fecha_nacimiento',
    'K': 'estado_civil',
    'L': 'area',
    'M': 'ubicacion',
    'N': 'turno',
    'O': 'fecha_ingreso',
    'P': 'fecha_ingreso_planilla',
    'Q': 'direccion',
    'R': 'movil',
    'S': 'f_16_ficha_registral',
    'T': 'decl_jurada_domicilio',
    'U': 'copia_dni',
    'V': 'copia_brevete',
    'W': 'fecha_vencimiento_brevete',
    'X': 'carnet_sanidad',
    'Y': 'ante_policiales_fecha_emision',
    'Z': 'ante_penales_fecha_emision',
    'AA': 'ante_judiciales_fecha_emision',
    'AB': 'curriculum_vitae',
    'AC': 'alta_sunat',
    'AD': 'dni_hijos',
    'AE': 'certificados',
    'AF': 'anexo_ii_contrato',
    'AG': 'cargo_politica_salarial',
    'AH': 'tipo_contrato'
  };

  static async procesarExcelCreacion(buffer: Buffer): Promise<ResultadoProcesamientoCreacion> {
    const errores: string[] = [];
    const advertencias: string[] = [];
    const empleados: EmpleadoCreacionMasiva[] = [];
    const dniVistos = new Set<string>();
    const dniDuplicados: string[] = [];
    const rowIssues: CreationRowIssue[] = [];

    try {
      const workbook = XLSX.read(buffer, {
        type: 'buffer',
        cellDates: false,
        cellStyles: false,
        cellFormula: false
      });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return {
          success: false,
          empleados: [],
          errores: ['El archivo no contiene hojas validas'],
          advertencias: [],
          totalFilas: 0,
          filasValidas: 0,
          dni_duplicados_en_archivo: []
        };
      }

      const sheetName = workbook.SheetNames[0]!;
      let worksheet = workbook.Sheets[sheetName];

      if (!worksheet) {
        return {
          success: false,
          empleados: [],
          errores: ['No se pudo acceder a la hoja de calculo'],
          advertencias: [],
          totalFilas: 0,
          filasValidas: 0,
          dni_duplicados_en_archivo: []
        };
      }

      if (!worksheet['!ref']) {
        return {
          success: false,
          empleados: [],
          errores: ['La hoja esta vacia'],
          advertencias: [],
          totalFilas: 0,
          filasValidas: 0,
          dni_duplicados_en_archivo: []
        };
      }

      let rows = this.worksheetToRows(worksheet);

      const isCsv = this.isCsvBuffer(buffer);
      const csvAlreadyAligned = this.hasAlignedHeaderAtColumnE(rows);
      if (isCsv && !csvAlreadyAligned) {
        worksheet = this.normalizeWorksheetFromCsv(worksheet);
        rows = this.worksheetToRows(worksheet);
        console.log('[CREACION EXCEL] Archivo CSV detectado sin encabezado alineado; se normaliza eliminando la primera columna indice.');
      } else if (isCsv) {
        console.log('[CREACION EXCEL] Archivo CSV detectado; se conserva estructura porque el encabezado ya esta alineado.');
      }

      const detectedStructure = this.detectarFilaEncabezados(rows);
      const finalHeaderRow0 = detectedStructure.headerRow0;
      const finalDataRow1 = detectedStructure.dataRow1;
      const finalTipoEmpleado = detectedStructure.tipoEmpleado;
      const worksheetMap = this.buildCellMap(rows);

      const worksheetRef = worksheetMap['!ref'];
      if (!worksheetRef) {
        return {
          success: false,
          empleados: [],
          errores: ['La hoja normalizada no contiene rango util'],
          advertencias: [],
          totalFilas: 0,
          filasValidas: 0,
          dni_duplicados_en_archivo: [],
        };
      }

      const range = XLSX.utils.decode_range(worksheetRef);
      let totalFilas = 0;
      let filasValidas = 0;

      console.log(`Archivo detectado: tipo=${finalTipoEmpleado}, encabezado en fila Excel ${finalHeaderRow0 + 1}, datos desde fila ${finalDataRow1}`);
      if (finalDataRow1 <= range.e.r + 1) {
        console.log(`[CREACION EXCEL] Primera fila candidata ${finalDataRow1} | valor columna E=${this.getRowValue(rows, finalDataRow1, 4)}`);
      }

      for (let row = finalDataRow1; row <= range.e.r + 1; row++) {
        totalFilas++;
        
        const dniRaw = this.getRowValue(rows, row, 4);
        if (!dniRaw) {
          if (row <= finalDataRow1 + 5) {
            console.log(`[CREACION EXCEL] Fila ${row} omitida: columna E vacia`);
          }
          continue;
        }

        const dni = normalizarDni(dniRaw);
        if (row <= finalDataRow1 + 10 || dni === '43041523') {
          console.log(`[CREACION EXCEL] Fila ${row} leida | DNI bruto=${dniRaw} | DNI normalizado=${dni}`);
        }
        
        if (!esDniValido(dni)) {
          errores.push(`Fila ${row}: DNI invalido "${dni}"`);
          rowIssues.push({ row, rawDni: dniRaw, normalizedDni: dni, reason: 'DNI invalido' });
          if (dni === '43041523') {
            console.log(`[CREACION EXCEL] Fila ${row} descartada por DNI invalido: ${dni}`);
          }
          continue;
        }

        if (dniVistos.has(dni)) {
          if (!dniDuplicados.includes(dni)) {
            dniDuplicados.push(dni);
          }
          errores.push(`Fila ${row}: DNI duplicado en el archivo "${dni}"`);
          rowIssues.push({ row, rawDni: dniRaw, normalizedDni: dni, reason: 'DNI duplicado en archivo' });
          if (dni === '43041523') {
            console.log(`[CREACION EXCEL] Fila ${row} descartada por DNI duplicado en archivo: ${dni}`);
          }
          continue;
        }

        dniVistos.add(dni);

        try {
          const empleado = this.extraerDatosEmpleado(worksheetMap, row, finalHeaderRow0);
          empleado.tipo_empleado = finalTipoEmpleado;
          
          const camposFaltantes: string[] = [];
          for (const campo of this.CAMPOS_REQUERIDOS) {
            if (!empleado[campo] || String(empleado[campo]).trim() === '') {
              camposFaltantes.push(campo);
            }
          }

          if (camposFaltantes.length > 0) {
            errores.push(`Fila ${row}: Faltan campos requeridos: ${camposFaltantes.join(', ')}`);
            rowIssues.push({ row, rawDni: dniRaw, normalizedDni: dni, reason: `Faltan campos: ${camposFaltantes.join(', ')}` });
            if (dni === '43041523') {
              console.log(`[CREACION EXCEL] Fila ${row} descartada por campos faltantes: ${camposFaltantes.join(', ')}`);
            }
            continue;
          }

          empleado.fila_excel = row;
          empleados.push(empleado);
          filasValidas++;
          if (dni === '43041523') {
            console.log(`[CREACION EXCEL] Fila ${row} aceptada para insercion | DNI ${dni} | ${empleado.apellido_paterno || ''} ${empleado.apellido_materno || ''}, ${empleado.nombres || ''}`);
          }
        } catch (error) {
          errores.push(`Fila ${row}: Error al procesar - ${error instanceof Error ? error.message : 'Error desconocido'}`);
          rowIssues.push({
            row,
            rawDni: dniRaw,
            normalizedDni: dni,
            reason: error instanceof Error ? error.message : 'Error desconocido',
          });
          if (dni === '43041523') {
            console.log(`[CREACION EXCEL] Fila ${row} fallo al extraer datos: ${error instanceof Error ? error.message : 'Error desconocido'}`);
          }
        }
      }

      console.log(`Procesamiento completado: ${filasValidas} empleados validos de ${totalFilas} filas`);
      console.log('[CREACION EXCEL] DNIs validados para insercion:');
      for (const empleado of empleados) {
        console.log(
          `  Fila ${empleado.fila_excel} | DNI ${empleado.dni} | ${empleado.apellido_paterno || ''} ${empleado.apellido_materno || ''}, ${empleado.nombres || ''}`.trim()
        );
      }

      if (rowIssues.length > 0) {
        const reasonCount = new Map<string, number>();
        for (const issue of rowIssues) {
          reasonCount.set(issue.reason, (reasonCount.get(issue.reason) ?? 0) + 1);
        }

        console.log('[CREACION EXCEL] Resumen de filas descartadas:');
        for (const [reason, count] of reasonCount.entries()) {
          console.log(`  ${count} fila(s) -> ${reason}`);
        }

        console.log('[CREACION EXCEL] Detalle de filas descartadas:');
        for (const issue of rowIssues) {
          console.log(
            `  Fila ${issue.row} | bruto=${issue.rawDni} | normalizado=${issue.normalizedDni} | motivo=${issue.reason}`
          );
        }
      }

      if (empleados.length === 0) {
        return {
          success: false,
          empleados: [],
          errores: ['No se encontraron empleados validos en el archivo', ...errores],
          advertencias,
          totalFilas,
          filasValidas: 0,
          dni_duplicados_en_archivo: dniDuplicados
        };
      }

      return {
        success: true,
        empleados,
        errores,
        advertencias,
        totalFilas,
        filasValidas,
        dni_duplicados_en_archivo: dniDuplicados
      };

    } catch (error) {
      console.error('Error al procesar Excel de creacion:', error);
      return {
        success: false,
        empleados: [],
        errores: [`Error critico al procesar archivo: ${error instanceof Error ? error.message : 'Error desconocido'}`],
        advertencias: [],
        totalFilas: 0,
        filasValidas: 0,
        dni_duplicados_en_archivo: dniDuplicados
      };
    }
  }

  static async procesarExcelCreacionConTipo(
    buffer: Buffer,
    tipoForzado: 'OPERATIVO' | 'ADMINISTRATIVO'
  ): Promise<ResultadoProcesamientoCreacion> {
    const resultado = await this.procesarExcelCreacion(buffer);
    if (resultado.empleados.length > 0) {
      resultado.empleados = resultado.empleados.map(empleado => ({
        ...empleado,
        tipo_empleado: tipoForzado,
      }));
    }
    return resultado;
  }

  private static extraerDatosEmpleado(worksheet: XLSX.WorkSheet, row: number, headerRow0: number): EmpleadoCreacionMasiva {
    const empleado: any = {
      fila_excel: row
    };

    Object.entries(this.COLUMNAS_BASICAS).forEach(([col, campo]) => {
      const cellAddress = `${col}${row}`;
      const cell = worksheet[cellAddress];
      
      if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
        const valor = this.procesarValorCelda(cell.v, campo);
        empleado[campo] = valor;
      }
    });

    const estructuraDinamica = this.detectarEstructuraDinamica(worksheet, headerRow0);
    
    if (estructuraDinamica.vencimientoContrato) {
      const cellVenc = worksheet[`${estructuraDinamica.vencimientoContrato}${row}`];
      if (cellVenc && cellVenc.v !== undefined && cellVenc.v !== null && cellVenc.v !== '') {
        empleado.vencimiento_contrato = String(cellVenc.v).trim();
      }
    }

    if (estructuraDinamica.primerContrato) {
      let colIndex = this.columnaToIndex(estructuraDinamica.primerContrato);
      
      for (let i = 1; i <= 17; i++) {
        const colLetter = this.indexToColumna(colIndex);
        const cellContrato = worksheet[`${colLetter}${row}`];
        
        if (cellContrato && cellContrato.v !== undefined && cellContrato.v !== null && cellContrato.v !== '') {
          empleado[`contrato_${i}`] = String(cellContrato.v).trim();
        }
        colIndex++;
      }

      if (estructuraDinamica.observacion) {
        const cellObs = worksheet[`${estructuraDinamica.observacion}${row}`];
        if (cellObs && cellObs.v !== undefined && cellObs.v !== null && cellObs.v !== '') {
          empleado.observacion = String(cellObs.v).trim();
        }
      }
    }

    const rangosHijos = ['0_3', '3_6', '6_9', '9_12'];
    if (estructuraDinamica.hijos) {
      let colIndex = this.columnaToIndex(estructuraDinamica.hijos);
      
      rangosHijos.forEach(rango => {
        const colLetter = this.indexToColumna(colIndex);
        const cellHijo = worksheet[`${colLetter}${row}`];
        
        if (cellHijo && cellHijo.v !== undefined && cellHijo.v !== null) {
          const valor = this.extraerNumero(cellHijo.v);
          empleado[rango] = valor !== null ? valor : 0;
        }
        colIndex++;
      });
    }

    if (estructuraDinamica.salarios && Object.keys(estructuraDinamica.salarios).length > 0) {
      Object.entries(estructuraDinamica.salarios).forEach(([col, campo]) => {
        const cell = worksheet[`${col}${row}`];
        if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
          empleado[campo] = String(cell.v).trim();
        }
      });
    }

    return empleado as EmpleadoCreacionMasiva;
  }

  private static detectarEstructuraDinamica(worksheet: XLSX.WorkSheet, headerRow0: number): {
    vencimientoContrato: string | null;
    primerContrato: string | null;
    observacion: string | null;
    hijos: string | null;
    salarios: Record<string, string>;
  } {
    if (!worksheet['!ref']) {
      return {
        vencimientoContrato: null,
        primerContrato: null,
        observacion: null,
        hijos: null,
        salarios: {}
      };
    }

    const range = XLSX.utils.decode_range(worksheet['!ref']);
    let vencimientoContrato: string | null = null;
    let primerContrato: string | null = null;
    let observacion: string | null = null;
    let hijos: string | null = null;
    const salarios: Record<string, string> = {};

    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: headerRow0, c: col });
      const cell = worksheet[cellAddress];
      
      if (!cell || !cell.v) continue;
      
      const valor = String(cell.v).toLowerCase().trim();
      const colLetter = XLSX.utils.encode_col(col);
      
      if (valor.includes('vencimiento') && valor.includes('contrato')) {
        vencimientoContrato = colLetter;
      } else if (
        valor === '1 contrato' ||
        valor === 'contrato 1' ||
        /^1\s+contrato$/.test(valor) ||
        /^contrato\s+1$/.test(valor)
      ) {
        primerContrato = colLetter;
      } else if (valor === 'observacion') {
        observacion = colLetter;
      } else if (valor === '0-3') {
        hijos = colLetter;
      } else if ((valor.includes('remuneracion') && valor.includes('basico')) || 
                 (valor.includes('remuneracion') && !valor.includes('asignacion'))) {
        salarios[colLetter] = 'remuneracion_basico';
      } else if (valor.includes('asignacion') && valor.includes('familiar')) {
        salarios[colLetter] = 'asignacion_familiar';
      } else if (valor === 'afp' || (valor.includes('afp') && !valor.includes('scui'))) {
        salarios[colLetter] = 'afp';
      } else if (valor.includes('scui') || (valor.includes('spp') && !valor.includes('f.i') && !valor.includes('fi'))) {
        salarios[colLetter] = 'scui_spp';
      } else if (valor.includes('comision') && !valor.includes('banco')) {
        salarios[colLetter] = 'comision';
      } else if (valor.includes('f.i') && valor.includes('spp')) {
        salarios[colLetter] = 'fi_spp';
      } else if (valor.includes('banco') && valor.includes('cuenta') && valor.includes('haberes') && !valor.includes('cci')) {
        salarios[colLetter] = 'banco_cuenta_haberes';
      } else if (valor.includes('cuenta') && valor.includes('haberes') && !valor.includes('cci') && !valor.includes('banco')) {
        salarios[colLetter] = 'cuenta_haberes';
      } else if (valor.includes('cci') && valor.includes('haberes')) {
        salarios[colLetter] = 'cci_cuenta_haberes';
      } else if (valor.includes('banco') && valor.includes('cts') && !valor.includes('cuenta') && !valor.includes('cci')) {
        salarios[colLetter] = 'banco_cts';
      } else if (valor.includes('cuenta') && valor.includes('cts') && !valor.includes('cci') && !valor.includes('banco')) {
        salarios[colLetter] = 'cuenta_cts';
      } else if (valor.includes('cci') && valor.includes('cts')) {
        salarios[colLetter] = 'cci_cts';
      }
    }

    return {
      vencimientoContrato,
      primerContrato,
      observacion,
      hijos,
      salarios
    };
  }

  private static procesarValorCelda(valor: any, campo: string): any {
    if (valor === null || valor === undefined || valor === '') {
      return null;
    }

    const valorStr = String(valor).trim();

    if (campo === 'dni') {
      const dniLimpio = normalizarDni(valorStr);
      return esDniValido(dniLimpio) ? dniLimpio : null;
    }

    return valorStr || null;
  }

  private static extraerNumero(valor: any): number | null {
    if (typeof valor === 'number') {
      return valor;
    }

    if (typeof valor === 'string') {
      const numeroStr = valor.replace(/[^\d.-]/g, '');
      const numero = parseFloat(numeroStr);
      return !isNaN(numero) ? numero : null;
    }

    return null;
  }

  private static columnaToIndex(col: string): number {
    let index = 0;
    for (let i = 0; i < col.length; i++) {
      index = index * 26 + (col.charCodeAt(i) - 'A'.charCodeAt(0) + 1);
    }
    return index - 1;
  }

  private static indexToColumna(index: number): string {
    const columnLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (index < 0) return 'A';
    if (index < 26) return columnLetters[index] || 'A';
    const firstPart = columnLetters[Math.floor(index / 26) - 1];
    const secondPart = columnLetters[index % 26];
    return `${firstPart || 'A'}${secondPart || 'A'}`;
  }
}
