import * as XLSX from 'xlsx';
import type { EmpleadoMatrizPersonal } from '../types/empleado.types';
import { esDniValido, formatearFechaIngreso, formatearFechaNacimiento, normalizarDni } from './empleado/helpers';

export interface EmpleadoActualizacion extends EmpleadoMatrizPersonal {
  fila_excel: number;
}

export interface ResultadoProcesamientoExcel {
  success: boolean;
  empleados: EmpleadoActualizacion[];
  errores: string[];
  advertencias: string[];
  totalFilas: number;
  filasValidas: number;
}

export class ExcelUpdateProcessorService {
  private static getCellRawText(cell: XLSX.CellObject | undefined): string {
    if (!cell) return '';

    const raw = cell.w ?? cell.v;
    return String(raw ?? '').trim();
  }

  private static detectarFilaEncabezados(worksheet: XLSX.WorkSheet): {
    headerRow0: number;
    dataRow1: number;
  } {
    for (let r = 0; r <= 10; r++) {
      const cell = worksheet[XLSX.utils.encode_cell({ r, c: 4 })];
      if (cell && cell.v && String(cell.v).trim().toUpperCase() === 'DNI') {
        return { headerRow0: r, dataRow1: r + 2 };
      }
    }

    return { headerRow0: 5, dataRow1: 7 };
  }
  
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

  static async procesarExcelActualizacion(buffer: Buffer, tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'): Promise<ResultadoProcesamientoExcel> {
    const errores: string[] = [];
    const advertencias: string[] = [];
    const empleados: EmpleadoActualizacion[] = [];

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
          filasValidas: 0
        };
      }

      const sheetName = workbook.SheetNames[0]!;
      const worksheet = workbook.Sheets[sheetName];

      if (!worksheet) {
        return {
          success: false,
          empleados: [],
          errores: ['No se pudo acceder a la hoja de calculo'],
          advertencias: [],
          totalFilas: 0,
          filasValidas: 0
        };
      }

      if (!worksheet['!ref']) {
        return {
          success: false,
          empleados: [],
          errores: ['La hoja esta vacia'],
          advertencias: [],
          totalFilas: 0,
          filasValidas: 0
        };
      }

      const { headerRow0, dataRow1 } = this.detectarFilaEncabezados(worksheet);
      const range = XLSX.utils.decode_range(worksheet['!ref']);
      let totalFilas = 0;
      let filasValidas = 0;

      console.log(`Procesando archivo Excel: ${range.e.r - dataRow1 + 2} filas de datos`);
      console.log(`Archivo detectado: encabezado en fila Excel ${headerRow0 + 1}, datos desde fila ${dataRow1}`);

      for (let row = dataRow1; row <= range.e.r + 1; row++) {
        totalFilas++;
        
        const dniCell = worksheet[`E${row}`];
        if (!dniCell || !dniCell.v) {
          continue;
        }

        const dni = normalizarDni(this.getCellRawText(dniCell));
        if (!esDniValido(dni)) {
          errores.push(`Fila ${row}: DNI invalido "${dni}"`);
          continue;
        }

        try {
          const empleado = this.extraerDatosEmpleado(worksheet, row, tipoMatriz, headerRow0);
          empleado.fila_excel = row;
          empleados.push(empleado);
          filasValidas++;
        } catch (error) {
          errores.push(`Fila ${row}: Error al procesar - ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
      }

      console.log(`Procesamiento completado: ${filasValidas} empleados validos de ${totalFilas} filas`);

      if (empleados.length === 0) {
        return {
          success: false,
          empleados: [],
          errores: ['No se encontraron empleados validos en el archivo', ...errores],
          advertencias,
          totalFilas,
          filasValidas: 0
        };
      }

      return {
        success: true,
        empleados,
        errores,
        advertencias,
        totalFilas,
        filasValidas
      };

    } catch (error) {
      console.error('Error al procesar Excel de actualizacion:', error);
      return {
        success: false,
        empleados: [],
        errores: [`Error critico al procesar archivo: ${error instanceof Error ? error.message : 'Error desconocido'}`],
        advertencias: [],
        totalFilas: 0,
        filasValidas: 0
      };
    }
  }

  private static extraerDatosEmpleado(
    worksheet: XLSX.WorkSheet,
    row: number,
    tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO',
    headerRow0: number
  ): EmpleadoActualizacion {
    const empleado: any = {
      fila_excel: row
    };

    Object.entries(this.COLUMNAS_BASICAS).forEach(([col, campo]) => {
      const cellAddress = `${col}${row}`;
      const cell = worksheet[cellAddress];
      
      if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
        const valor = this.procesarValorCelda(cell.v, campo);
        empleado[campo] = valor;
      } else {
        empleado[campo] = null;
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
          empleado[`contrato_${i}`] = this.normalizarCeldaFecha(cellContrato.v, true);
        } else {
          empleado[`contrato_${i}`] = null;
        }
        colIndex++;
      }

      if (estructuraDinamica.observacion) {
        const cellObs = worksheet[`${estructuraDinamica.observacion}${row}`];
        if (cellObs && cellObs.v !== undefined && cellObs.v !== null && cellObs.v !== '') {
          empleado.observacion = String(cellObs.v).trim();
        } else {
          empleado.observacion = null;
        }
      }
    }

    if (tipoMatriz === 'OPERATIVO' || tipoMatriz === 'ADMINISTRATIVO') {
      if (estructuraDinamica.hijos) {
        const rangosHijos = ['0_3', '3_6', '6_9', '9_12'];
        let colIndex = this.columnaToIndex(estructuraDinamica.hijos);
        
        rangosHijos.forEach(rango => {
          const colLetter = this.indexToColumna(colIndex);
          const cellHijo = worksheet[`${colLetter}${row}`];
          
          if (cellHijo && cellHijo.v !== undefined && cellHijo.v !== null) {
            const valor = this.extraerNumero(cellHijo.v);
            empleado[rango] = valor !== null ? valor : 0;
          } else {
            empleado[rango] = 0;
          }
          colIndex++;
        });
      }
    } else if (tipoMatriz === 'CESADO') {
      if (estructuraDinamica.fechaCeses) {
        const cellCeses = worksheet[`${estructuraDinamica.fechaCeses}${row}`];
        if (cellCeses && cellCeses.v !== undefined && cellCeses.v !== null && cellCeses.v !== '') {
          empleado.fecha_ceses = this.normalizarCeldaFecha(cellCeses.v, true);
        } else {
          empleado.fecha_ceses = null;
        }
      }
    }

    if (estructuraDinamica.salarios && Object.keys(estructuraDinamica.salarios).length > 0) {
      Object.entries(estructuraDinamica.salarios).forEach(([col, campo]) => {
        const cell = worksheet[`${col}${row}`];
        if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
          if (campo.includes('fecha') || campo === 'copia_dni' || campo === 'carnet_sanidad') {
            empleado[campo] = this.normalizarCeldaFecha(cell.v, campo !== 'fecha_nacimiento');
          } else {
            empleado[campo] = String(cell.v).trim();
          }
        } else {
          empleado[campo] = null;
        }
      });
    }

    return empleado as EmpleadoActualizacion;
  }

  private static detectarEstructuraDinamica(worksheet: XLSX.WorkSheet, headerRow0: number): {
    vencimientoContrato: string | null;
    primerContrato: string | null;
    observacion: string | null;
    hijos: string | null;
    fechaCeses: string | null;
    salarios: Record<string, string>;
  } {
    if (!worksheet['!ref']) {
      return {
        vencimientoContrato: null,
        primerContrato: null,
        observacion: null,
        hijos: null,
        fechaCeses: null,
        salarios: {}
      };
    }

    const range = XLSX.utils.decode_range(worksheet['!ref']);
    let vencimientoContrato: string | null = null;
    let primerContrato: string | null = null;
    let observacion: string | null = null;
    let hijos: string | null = null;
    let fechaCeses: string | null = null;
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
      } else if (valor === 'fecha ceses') {
        fechaCeses = colLetter;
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
      fechaCeses,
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

    if (campo.includes('fecha') || campo === 'copia_dni' || campo === 'carnet_sanidad') {
      return this.normalizarCeldaFecha(valor, campo !== 'fecha_nacimiento');
    }

    if (campo === 'sexo') {
      const sexoUpper = valorStr.toUpperCase();
      return sexoUpper === 'M' || sexoUpper === 'F' ? sexoUpper : null;
    }

    if (campo === 'f_16_ficha_registral' || campo === 'decl_jurada_domicilio' || 
        campo === 'curriculum_vitae' || campo === 'alta_sunat' || 
        campo === 'dni_hijos' || campo === 'anexo_ii_contrato') {
      const valorUpper = valorStr.toUpperCase();
      if (valorUpper === 'X' || valorUpper === 'SI' || valorUpper === 'SÍ' || valorUpper === 'YES') {
        return 'X';
      }
      return valorStr || null;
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

  private static normalizarCeldaFecha(valor: any, formatoIngreso: boolean): string | null {
    if (valor === null || valor === undefined || valor === '') return null;

    if (valor instanceof Date) {
      return formatoIngreso ? formatearFechaIngreso(valor) : formatearFechaNacimiento(valor);
    }

    if (typeof valor === 'number') {
      const parsed = XLSX.SSF.parse_date_code(valor);
      if (!parsed) return null;
      const date = new Date(parsed.y, parsed.m - 1, parsed.d);
      return formatoIngreso ? formatearFechaIngreso(date) : formatearFechaNacimiento(date);
    }

    const valorStr = String(valor).trim();
    if (!valorStr) return null;
    return valorStr;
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
