import * as XLSX from 'xlsx';
import type { EmpleadoCreacionMasiva } from '../types/empleado.types';

export interface ResultadoProcesamientoCreacion {
  success: boolean;
  empleados: EmpleadoCreacionMasiva[];
  errores: string[];
  advertencias: string[];
  totalFilas: number;
  filasValidas: number;
  dni_duplicados_en_archivo: string[];
}

export class ExcelCreationProcessorService {
  
  private static readonly FILA_INICIO_DATOS = 7;
  private static readonly FILA_ENCABEZADOS = 6;
  
  private static readonly CAMPOS_REQUERIDOS = [
    'dni', 
    'estado', 
    'nacionalidad', 
    'apellido_paterno', 
    'apellido_materno', 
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
      const worksheet = workbook.Sheets[sheetName];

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

      const range = XLSX.utils.decode_range(worksheet['!ref']);
      let totalFilas = 0;
      let filasValidas = 0;

      console.log(`Procesando archivo Excel de creacion: ${range.e.r - this.FILA_INICIO_DATOS + 1} filas de datos`);

      for (let row = this.FILA_INICIO_DATOS; row <= range.e.r; row++) {
        totalFilas++;
        
        const dniCell = worksheet[`E${row}`];
        if (!dniCell || !dniCell.v || String(dniCell.v).trim() === '') {
          continue;
        }

        const dni = String(dniCell.v).trim();
        
        if (!/^\d{7,8}$/.test(dni)) {
          errores.push(`Fila ${row}: DNI invalido "${dni}"`);
          continue;
        }

        if (dniVistos.has(dni)) {
          if (!dniDuplicados.includes(dni)) {
            dniDuplicados.push(dni);
          }
          errores.push(`Fila ${row}: DNI duplicado en el archivo "${dni}"`);
          continue;
        }

        dniVistos.add(dni);

        try {
          const empleado = this.extraerDatosEmpleado(worksheet, row);
          
          const camposFaltantes: string[] = [];
          for (const campo of this.CAMPOS_REQUERIDOS) {
            if (!empleado[campo] || String(empleado[campo]).trim() === '') {
              camposFaltantes.push(campo);
            }
          }

          if (camposFaltantes.length > 0) {
            errores.push(`Fila ${row}: Faltan campos requeridos: ${camposFaltantes.join(', ')}`);
            continue;
          }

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

  private static extraerDatosEmpleado(worksheet: XLSX.WorkSheet, row: number): EmpleadoCreacionMasiva {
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

  private static detectarEstructuraDinamica(worksheet: XLSX.WorkSheet): {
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
      const cellAddress = XLSX.utils.encode_cell({ r: this.FILA_ENCABEZADOS, c: col });
      const cell = worksheet[cellAddress];
      
      if (!cell || !cell.v) continue;
      
      const valor = String(cell.v).toLowerCase().trim();
      const colLetter = XLSX.utils.encode_col(col);
      
      if (valor.includes('vencimiento') && valor.includes('contrato')) {
        vencimientoContrato = colLetter;
      } else if (valor === '1 contrato' || (valor.includes('1') && valor.includes('contrato'))) {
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
      } else if (valor.includes('banco') && valor.includes('haberes') && !valor.includes('cuenta') && !valor.includes('cci')) {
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
      const dniLimpio = valorStr.replace(/\D/g, '');
      return dniLimpio.length >= 7 && dniLimpio.length <= 8 ? dniLimpio : null;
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
