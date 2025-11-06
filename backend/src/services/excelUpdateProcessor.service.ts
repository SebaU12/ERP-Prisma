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

    const colVencimiento = this.obtenerColumnaVencimiento(worksheet);
    if (colVencimiento) {
      const cellVenc = worksheet[`${colVencimiento}${row}`];
      if (cellVenc && cellVenc.v) {
        empleado.vencimiento_contrato = String(cellVenc.v).trim();
      }
    }

    const primeraColumnaContrato = this.obtenerPrimeraColumnaContrato(worksheet);
    if (primeraColumnaContrato) {
      const maxContratos = 17;
      let colIndex = this.columnaToIndex(primeraColumnaContrato);
      
      for (let i = 1; i <= maxContratos; i++) {
        const colLetter = this.indexToColumna(colIndex);
        const cellContrato = worksheet[`${colLetter}${row}`];
        if (cellContrato && cellContrato.v !== undefined && cellContrato.v !== null && cellContrato.v !== '') {
          empleado[`contrato_${i}`] = String(cellContrato.v).trim();
        }
        colIndex++;
      }

      const colObservacion = this.indexToColumna(colIndex);
      const cellObs = worksheet[`${colObservacion}${row}`];
      if (cellObs && cellObs.v) {
        empleado.observacion = String(cellObs.v).trim();
      }
      colIndex++;

      if (tipoMatriz === 'OPERATIVO' || tipoMatriz === 'ADMINISTRATIVO') {
        const rangosHijos = ['0_3', '3_6', '6_9', '9_12'];
        rangosHijos.forEach(rango => {
          const colHijo = this.indexToColumna(colIndex);
          const cellHijo = worksheet[`${colHijo}${row}`];
          if (cellHijo && cellHijo.v !== undefined && cellHijo.v !== null) {
            const valor = this.extraerNumero(cellHijo.v);
            empleado[rango] = valor !== null ? valor : 0;
          }
          colIndex++;
        });
      } else if (tipoMatriz === 'CESADO') {
        const colFechaCeses = this.indexToColumna(colIndex);
        const cellCeses = worksheet[`${colFechaCeses}${row}`];
        if (cellCeses && cellCeses.v) {
          empleado.fecha_ceses = String(cellCeses.v).trim();
        }
        colIndex++;
      }

      const columnasSalarios = this.obtenerColumnaSalarios(worksheet);
      if (columnasSalarios.inicio !== null && Object.keys(columnasSalarios.columnas).length > 0) {
        Object.entries(columnasSalarios.columnas).forEach(([col, campo]) => {
          const cell = worksheet[`${col}${row}`];
          if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
            empleado[campo] = String(cell.v).trim();
          } else {
            empleado[campo] = null;
          }
        });
      }
    }

    return empleado as EmpleadoActualizacion;
  }

  private static obtenerColumnaVencimiento(worksheet: XLSX.WorkSheet): string | null {
    if (!worksheet['!ref']) return null;
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 5, c: col });
      const cell = worksheet[cellAddress];
      
      if (cell && cell.v) {
        const valor = String(cell.v).toLowerCase().trim();
        if (valor.includes('vencimiento') && valor.includes('contrato')) {
          return XLSX.utils.encode_col(col);
        }
      }
    }
    
    return null;
  }

  private static obtenerPrimeraColumnaContrato(worksheet: XLSX.WorkSheet): string | null {
    if (!worksheet['!ref']) return null;
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 5, c: col });
      const cell = worksheet[cellAddress];
      
      if (cell && cell.v) {
        const valor = String(cell.v).toLowerCase().trim();
        if (valor.includes('1') && valor.includes('contrato')) {
          return XLSX.utils.encode_col(col);
        }
      }
    }
    
    return null;
  }

  private static obtenerColumnaSalarios(worksheet: XLSX.WorkSheet): { inicio: number | null, columnas: Record<string, string> } {
    if (!worksheet['!ref']) return { inicio: null, columnas: {} };
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    
    const columnasSalarios: Record<string, string> = {};
    let primeraColumnaIndex: number | null = null;
    
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 5, c: col });
      const cell = worksheet[cellAddress];
      
      if (cell && cell.v) {
        const valor = String(cell.v).toLowerCase().trim();
        const colLetter = XLSX.utils.encode_col(col);
        
        if ((valor.includes('remuneracion') && valor.includes('basico')) || 
            (valor.includes('remuneracion') && !valor.includes('asignacion'))) {
          columnasSalarios[colLetter] = 'remuneracion_basico';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('asignacion') && valor.includes('familiar')) {
          columnasSalarios[colLetter] = 'asignacion_familiar';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor === 'afp' || (valor.includes('afp') && !valor.includes('scui'))) {
          columnasSalarios[colLetter] = 'afp';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('scui') || (valor.includes('spp') && !valor.includes('f.i'))) {
          columnasSalarios[colLetter] = 'scui_spp';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('comision') && !valor.includes('banco')) {
          columnasSalarios[colLetter] = 'comision';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('f.i') || (valor.includes('fondo') && valor.includes('inversion'))) {
          columnasSalarios[colLetter] = 'fi_spp';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('banco') && valor.includes('haberes') && !valor.includes('cuenta') && !valor.includes('cci')) {
          columnasSalarios[colLetter] = 'banco_cuenta_haberes';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('cuenta') && valor.includes('haberes') && !valor.includes('cci') && !valor.includes('banco')) {
          columnasSalarios[colLetter] = 'cuenta_haberes';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('cci') && valor.includes('haberes')) {
          columnasSalarios[colLetter] = 'cci_cuenta_haberes';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('banco') && valor.includes('cts') && !valor.includes('cuenta') && !valor.includes('cci')) {
          columnasSalarios[colLetter] = 'banco_cts';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('cuenta') && valor.includes('cts') && !valor.includes('cci') && !valor.includes('banco')) {
          columnasSalarios[colLetter] = 'cuenta_cts';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        } else if (valor.includes('cci') && valor.includes('cts')) {
          columnasSalarios[colLetter] = 'cci_cts';
          if (primeraColumnaIndex === null) primeraColumnaIndex = col;
        }
      }
    }
    
    return {
      inicio: primeraColumnaIndex,
      columnas: columnasSalarios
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
