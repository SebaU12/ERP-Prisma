import * as XLSX from 'xlsx';
import type { EmpleadoMatrizPersonal } from '../types/empleado.types';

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
  
  private static readonly FILA_INICIO_DATOS = 7;
  private static readonly FILA_ENCABEZADOS = 6;
  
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

      const range = XLSX.utils.decode_range(worksheet['!ref']);
      let totalFilas = 0;
      let filasValidas = 0;

      console.log(`Procesando archivo Excel: ${range.e.r - this.FILA_INICIO_DATOS + 1} filas de datos`);

      for (let row = this.FILA_INICIO_DATOS; row <= range.e.r; row++) {
        totalFilas++;
        
        const dniCell = worksheet[`E${row}`];
        if (!dniCell || !dniCell.v) {
          continue;
        }

        const dni = String(dniCell.v).trim();
        if (!/^\d{7,8}$/.test(dni)) {
          errores.push(`Fila ${row}: DNI invalido "${dni}"`);
          continue;
        }

        try {
          const empleado = this.extraerDatosEmpleado(worksheet, row, tipoMatriz);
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

  private static extraerDatosEmpleado(worksheet: XLSX.WorkSheet, row: number, tipoMatriz: 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'): EmpleadoActualizacion {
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

    const estructuraDinamica = this.detectarEstructuraDinamica(worksheet);
    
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
          empleado.fecha_ceses = String(cellCeses.v).trim();
        } else {
          empleado.fecha_ceses = null;
        }
      }
    }

    if (estructuraDinamica.salarios && Object.keys(estructuraDinamica.salarios).length > 0) {
      Object.entries(estructuraDinamica.salarios).forEach(([col, campo]) => {
        const cell = worksheet[`${col}${row}`];
        if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
          empleado[campo] = String(cell.v).trim();
        } else {
          empleado[campo] = null;
        }
      });
    }

    return empleado as EmpleadoActualizacion;
  }

  private static detectarEstructuraDinamica(worksheet: XLSX.WorkSheet): {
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
      const cellAddress = XLSX.utils.encode_cell({ r: this.FILA_ENCABEZADOS, c: col });
      const cell = worksheet[cellAddress];
      
      if (!cell || !cell.v) continue;
      
      const valor = String(cell.v).toLowerCase().trim();
      const colLetter = XLSX.utils.encode_col(col);
      
      if (valor.includes('vencimiento') && valor.includes('contrato')) {
        vencimientoContrato = colLetter;
        console.log(`Columna VENCIMIENTO encontrada: ${colLetter}`);
      } else if (valor === '1 contrato' || (valor.includes('1') && valor.includes('contrato'))) {
        primerContrato = colLetter;
        console.log(`Columna PRIMER CONTRATO encontrada: ${colLetter}`);
      } else if (valor === 'observacion') {
        observacion = colLetter;
        console.log(`Columna OBSERVACION encontrada: ${colLetter}`);
      } else if (valor === '0-3') {
        hijos = colLetter;
        console.log(`Columna HIJOS (0-3) encontrada: ${colLetter}`);
      } else if (valor === 'fecha ceses') {
        fechaCeses = colLetter;
        console.log(`Columna FECHA CESES encontrada: ${colLetter}`);
      } else if ((valor.includes('remuneracion') && valor.includes('basico')) || 
                 (valor.includes('remuneracion') && !valor.includes('asignacion'))) {
        salarios[colLetter] = 'remuneracion_basico';
        console.log(`Columna REMUNERACION BASICO encontrada: ${colLetter}`);
      } else if (valor.includes('asignacion') && valor.includes('familiar')) {
        salarios[colLetter] = 'asignacion_familiar';
        console.log(`Columna ASIGNACION FAMILIAR encontrada: ${colLetter}`);
      } else if (valor === 'afp' || (valor.includes('afp') && !valor.includes('scui'))) {
        salarios[colLetter] = 'afp';
        console.log(`Columna AFP encontrada: ${colLetter}`);
      } else if (valor.includes('scui') || (valor.includes('spp') && !valor.includes('f.i') && !valor.includes('fi'))) {
        salarios[colLetter] = 'scui_spp';
        console.log(`Columna SCUI-SPP encontrada: ${colLetter}`);
      } else if (valor.includes('comision') && !valor.includes('banco')) {
        salarios[colLetter] = 'comision';
        console.log(`Columna COMISION encontrada: ${colLetter}`);
      } else if (valor.includes('f.i') && valor.includes('spp')) {
        salarios[colLetter] = 'fi_spp';
        console.log(`Columna F.I SPP encontrada: ${colLetter}`);
      } else if (valor.includes('banco') && valor.includes('haberes') && !valor.includes('cuenta') && !valor.includes('cci')) {
        salarios[colLetter] = 'banco_cuenta_haberes';
        console.log(`Columna BANCO HABERES encontrada: ${colLetter}`);
      } else if (valor.includes('cuenta') && valor.includes('haberes') && !valor.includes('cci') && !valor.includes('banco')) {
        salarios[colLetter] = 'cuenta_haberes';
        console.log(`Columna CUENTA HABERES encontrada: ${colLetter}`);
      } else if (valor.includes('cci') && valor.includes('haberes')) {
        salarios[colLetter] = 'cci_cuenta_haberes';
        console.log(`Columna CCI HABERES encontrada: ${colLetter}`);
      } else if (valor.includes('banco') && valor.includes('cts') && !valor.includes('cuenta') && !valor.includes('cci')) {
        salarios[colLetter] = 'banco_cts';
        console.log(`Columna BANCO CTS encontrada: ${colLetter}`);
      } else if (valor.includes('cuenta') && valor.includes('cts') && !valor.includes('cci') && !valor.includes('banco')) {
        salarios[colLetter] = 'cuenta_cts';
        console.log(`Columna CUENTA CTS encontrada: ${colLetter}`);
      } else if (valor.includes('cci') && valor.includes('cts')) {
        salarios[colLetter] = 'cci_cts';
        console.log(`Columna CCI CTS encontrada: ${colLetter}`);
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
      const dniLimpio = valorStr.replace(/\D/g, '');
      return dniLimpio.length >= 7 && dniLimpio.length <= 8 ? dniLimpio : null;
    }

    if (campo.includes('fecha') || campo === 'copia_dni' || campo === 'carnet_sanidad') {
      if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(valorStr)) {
        return valorStr;
      }
      return valorStr || null;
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
