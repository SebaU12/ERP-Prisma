import * as XLSX from 'xlsx';
import type { PlanillaExcelRow, PlanillaExcelActualizacion } from '../types/pagos.types';

export interface ResultadoProcesamientoPlanilla {
  success: boolean;
  registros: PlanillaExcelActualizacion[];
  errores: string[];
  advertencias: string[];
  total_filas: number;
  filas_validas: number;
}

export class PagosExcelProcessorService {
  
  // Nueva estructura: datos desde fila 26, cabeceras en filas 22-24
  private static readonly FILA_INICIO_DATOS = 26;

  // DNI identificador: columna AT (tabla resumen, fila 24 cabecera, fila 26+ datos)
  private static readonly COLUMNA_DNI = 'AT';

  // Solo campos de entrada manual. Las columnas calculadas se regeneran en
  // backend para evitar que una fórmula recalculada por Excel sobrescriba la
  // fuente de verdad de la planilla.
  private static readonly COLUMNAS_EDITABLES = {
    'F':  'total_dias',
    'I':  'feriados',
    'J':  'horas_extras',
    'K':  'gratificacion',
    'L':  'gratificacion_trunca',
    'M':  'vacaciones_truncas',
    'N':  'vacaciones',
    'T':  'quinta_categoria',
    'V':  'fp',
    'W':  'seguro',
    'X':  'comision_remuneracion',
    'Y':  'comision_mixta',
    'AA': 'descuento_judicial',
    'AB': 'descuento_inasistencias',
    'AC': 'prestamos',
    'AD': 'tardanzas',
    'AJ': 'sueldo_base',
    'AL': 'bono_vueltas'
  };

  static async procesarExcelPlanilla(
    buffer: Buffer, 
    mes: number, 
    anio: number
  ): Promise<ResultadoProcesamientoPlanilla> {
    const errores: string[] = [];
    const advertencias: string[] = [];
    const registros: PlanillaExcelActualizacion[] = [];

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
          registros: [],
          errores: ['El archivo no contiene hojas validas'],
          advertencias: [],
          total_filas: 0,
          filas_validas: 0
        };
      }

      const sheetName = workbook.SheetNames[0]!;
      const worksheet = workbook.Sheets[sheetName];

      if (!worksheet || !worksheet['!ref']) {
        return {
          success: false,
          registros: [],
          errores: ['La hoja esta vacia'],
          advertencias: [],
          total_filas: 0,
          filas_validas: 0
        };
      }

      // El archivo exportado tiene ITEM en A22 y DNI en AT24. Sin esta forma,
      // las posiciones fijas de datos no son seguras para una reimportación.
      const itemHeader = String(worksheet['A22']?.v ?? '').trim().toUpperCase();
      const dniHeader = String(worksheet['AT24']?.v ?? '').trim().toUpperCase();
      if (itemHeader !== 'ITEM' || dniHeader !== 'DNI') {
        return {
          success: false,
          registros: [],
          errores: ['La estructura del archivo no corresponde a la plantilla de planilla esperada'],
          advertencias: [],
          total_filas: 0,
          filas_validas: 0
        };
      }

      const range = XLSX.utils.decode_range(worksheet['!ref']);
      let totalFilas = 0;
      let filasValidas = 0;

      console.log(`Procesando planilla Excel: ${range.e.r - this.FILA_INICIO_DATOS + 1} filas de datos`);

      for (let row = this.FILA_INICIO_DATOS; row <= range.e.r; row++) {
        const dniCell = worksheet[`${this.COLUMNA_DNI}${row}`];

        if (!dniCell || !dniCell.v || String(dniCell.v).trim() === '' ||
            String(dniCell.v).toUpperCase().includes('TOTAL')) {
          continue;
        }

        totalFilas++;
        const dni = String(dniCell.v).trim();

        if (!/^\d{7,8}$/.test(dni)) {
          errores.push(`Fila ${row}: DNI invalido "${dni}"`);
          continue;
        }

        try {
          const campos_actualizables: any = {};
          let tieneAlgunCambio = false;

          Object.entries(this.COLUMNAS_EDITABLES).forEach(([col, campo]) => {
            const cell = worksheet[`${col}${row}`];
            if (cell && cell.v !== undefined && cell.v !== null) {
              const valorCrudo = cell.f ? cell.w ?? cell.v : cell.v;
              const valor = this.extraerNumero(valorCrudo);
              if (valor !== null) {
                campos_actualizables[campo] = valor;
                tieneAlgunCambio = true;
              }
            }
          });

          if (tieneAlgunCambio) {
            registros.push({
              dni,
              mes,
              anio,
              campos_actualizables
            });
            filasValidas++;
          } else {
            advertencias.push(`Fila ${row}: DNI ${dni} sin cambios en campos editables`);
          }
        } catch (error) {
          errores.push(`Fila ${row}: Error al procesar - ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
      }

      console.log(`Procesamiento completado: ${filasValidas} registros validos de ${totalFilas} filas`);

      if (registros.length === 0) {
        return {
          success: false,
          registros: [],
          errores: ['No se encontraron cambios validos en el archivo', ...errores],
          advertencias,
          total_filas: totalFilas,
          filas_validas: 0
        };
      }

      return {
        success: true,
        registros,
        errores,
        advertencias,
        total_filas: totalFilas,
        filas_validas: filasValidas
      };

    } catch (error) {
      console.error('Error al procesar Excel de planilla:', error);
      return {
        success: false,
        registros: [],
        errores: [`Error critico al procesar archivo: ${error instanceof Error ? error.message : 'Error desconocido'}`],
        advertencias: [],
        total_filas: 0,
        filas_validas: 0
      };
    }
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
}
