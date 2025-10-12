import * as XLSX from 'xlsx';

export interface EmpleadoTareoData {
  dni?: string | undefined;
  nombres?: string | undefined;
  zona?: string | undefined;
  placa?: string | undefined;
  cut?: string | undefined;
  tipo_unidad_maneja?: string | undefined;
  tipo_unidad?: string | undefined;
  vueltas?: string | undefined;
  dias_trabajados?: number | undefined;
  dias_doble_turno?: number | undefined;
  dias_faltas?: number | undefined;
  dias_permisos?: number | undefined;
  dias_descanso_medico?: number | undefined;
  dias_descanso_laboral?: number | undefined;
  dias_vacaciones?: number | undefined;
  dias_cesado?: number | undefined;
  dias_licencia_paternidad?: number | undefined;
  dias_licencia_sin_goce?: number | undefined;
  dias_suspension?: number | undefined;
  feriados_trabajados?: number | undefined;
  observaciones?: string | undefined;
  filaOriginal?: number | undefined;
  marcasOriginales?: string[] | undefined;
}

export interface EstructuraTareo {
  hojaEncontrada: string;
  inicioFilaDatos: number;
  columnasDetectadas: { [key: string]: number };
  totalFilas: number;
  mapeoCampos: { [key: string]: string };
  columnasDiasMes?: number[] | undefined;
}

export interface ResultadoProcesamiento {
  success: boolean;
  estructura?: EstructuraTareo | undefined;
  empleados?: EmpleadoTareoData[] | undefined;
  errores?: string[] | undefined;
  resumen?: {
    totalFilasProcesadas: number;
    empleadosValidos: number;
    empleadosConErrores: number;
    camposDetectados: string[];
    marcasDetectadas: { [key: string]: number };
  } | undefined;
}

export class XlsxProcessorService {
  
  private static readonly CAMPOS_REQUERIDOS = ['dni'];
  
  private static readonly MAPEO_COLUMNAS: { [key: string]: string[] } = {
  'dni': ['dni', 'documento', 'doc', 'cedula', 'numero documento', 'n documento', 'nro documento'],
  'nombres': ['nombres', 'nombre', 'apellidos y nombres', 'trabajador', 'empleado', 'personal', 'nombre completo'],
  'zona': ['zona', 'area', 'sector', 'ubicacion', 'ruta', 'direccion'],
  'placa': ['placa', 'placas', 'vehiculo', 'n placa', 'numero placa', 'placa vehiculo'],
  'cut': ['cut', 'codigo', 'cod', 'codigo trabajador', 'cod trabajador', 'codigo unico'],
  'tipo_unidad_maneja': ['tipo unidad maneja', 'unidad maneja', 'tipo vehiculo maneja', 'vehiculo maneja'],
  'tipo_unidad': ['tipo unidad', 'tipo', 'categoria', 'clase unidad', 'tipo vehiculo'],
  'vueltas': ['vueltas', 'vuelta', 'modalidad', 'mod', 'v', 'turno']
  };

  private static readonly MARCAS_ASISTENCIA: { [key: string]: string } = {
    '1': 'dias_trabajados',
    '2': 'dias_doble_turno', 
    'F': 'dias_faltas',
    'P': 'dias_permisos',
    'DM': 'dias_descanso_medico',
    'D': 'dias_descanso_laboral',
    'VA': 'dias_vacaciones',
    'C': 'dias_cesado',
    'LP': 'dias_licencia_paternidad',
    'LSGH': 'dias_licencia_sin_goce',
    'S': 'dias_suspension'
  };

  static async procesarArchivo(buffer: Buffer, nombreArchivo: string): Promise<ResultadoProcesamiento> {
    try {
      console.log(`Iniciando procesamiento de archivo: ${nombreArchivo}`);
      console.log(`Tamaño del buffer: ${buffer.length} bytes`);

      const workbook = XLSX.read(buffer, {
        type: 'buffer',
        cellStyles: false,
        cellFormula: false,
        sheetStubs: false
      });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return {
          success: false,
          errores: ['El archivo no contiene hojas de calculo validas']
        };
      }

      console.log(`Hojas encontradas: ${workbook.SheetNames.join(', ')}`);

      for (const sheetName of workbook.SheetNames) {
        console.log(`\n--- Intentando procesar hoja: ${sheetName} ---`);
        const resultado = this.procesarHoja(workbook, sheetName);
        
        if (resultado.success && resultado.empleados && resultado.empleados.length > 0) {
          console.log(`Procesamiento exitoso en hoja: ${sheetName}`);
          console.log(`   - Empleados procesados: ${resultado.empleados.length}`);
          console.log(`   - Campos detectados: ${resultado.estructura?.columnasDetectadas ? Object.keys(resultado.estructura.columnasDetectadas).join(', ') : 'N/A'}`);
          return resultado;
        } else {
          console.log(`Hoja ${sheetName} no procesable:`, resultado.errores);
        }
      }

      return {
        success: false,
        errores: ['No se encontraron datos validos en ninguna hoja del archivo']
      };
    } catch (error) {
      console.error('Error al procesar archivo XLSX:', error);
      return {
        success: false,
        errores: [`Error al procesar archivo: ${error instanceof Error ? error.message : 'Error desconocido'}`]
      };
    }
  }

  private static procesarHoja(workbook: XLSX.WorkBook, sheetName: string): ResultadoProcesamiento {
    try {
      console.log(`Procesando hoja: ${sheetName}`);
      
      const worksheet = workbook.Sheets[sheetName];
      if (!worksheet) {
        return {
          success: false,
          errores: [`No se pudo acceder a la hoja: ${sheetName}`]
        };
      }

      const estructura = this.detectarEstructura(worksheet);
      if (!estructura) {
        console.log(`No se detecto estructura valida en hoja: ${sheetName}`);
        return {
          success: false,
          errores: [`No se detecto estructura de tareo valida en hoja: ${sheetName}`]
        };
      }

      console.log(`Estructura detectada:`, estructura);

      const empleados = this.extraerDatosEmpleados(worksheet, estructura);
      const errores: string[] = [];
      const marcasDetectadas: { [key: string]: number } = {};

      const empleadosValidos = empleados.filter(emp => {
        const esValido = this.validarEmpleado(emp);
        if (!esValido && emp.filaOriginal) {
          errores.push(`Fila ${emp.filaOriginal}: Datos de empleado incompletos o invalidos`);
        }

        if (emp.marcasOriginales) {
          emp.marcasOriginales.forEach(marca => {
            marcasDetectadas[marca] = (marcasDetectadas[marca] || 0) + 1;
          });
        }

        return esValido;
      });

      if (empleadosValidos.length === 0) {
        return {
          success: false,
          errores: ['No se encontraron empleados validos en el archivo', ...errores]
        };
      }

      const resumen = {
        totalFilasProcesadas: empleados.length,
        empleadosValidos: empleadosValidos.length,
        empleadosConErrores: empleados.length - empleadosValidos.length,
        camposDetectados: Object.keys(estructura.columnasDetectadas),
        marcasDetectadas
      };

      console.log(`Resumen procesamiento: ${empleadosValidos.length}/${empleados.length} empleados validos`);
      console.log(`Marcas detectadas:`, marcasDetectadas);

      return {
        success: true,
        estructura,
        empleados: empleadosValidos,
        ...(errores.length > 0 && { errores }),
        resumen
      };
    } catch (error) {
      console.error(`Error al procesar hoja ${sheetName}:`, error);
      return {
        success: false,
        errores: [`Error en hoja ${sheetName}: ${error instanceof Error ? error.message : 'Error desconocido'}`]
      };
    }
  }

  private static detectarEstructura(worksheet: XLSX.WorkSheet): EstructuraTareo | null {
    try {
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:Z100');
      console.log(`Rango de la hoja: ${XLSX.utils.encode_range(range)}`);

      let encabezadosEncontrados: { [key: string]: number } = {};
      let filaEncabezados = -1;
      let columnasDiasMes: number[] = [];

      for (let row = range.s.r; row <= Math.min(range.e.r, range.s.r + 20); row++) {
        const posiblesEncabezados: { [key: string]: number } = {};
        const posiblesDias: number[] = [];

        for (let col = range.s.c; col <= range.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          const cell = worksheet[cellAddress];

          if (cell && cell.v) {
            const valor = String(cell.v).toLowerCase().trim();
            const campoDetectado = this.detectarCampo(valor);
            
            if (campoDetectado) {
              posiblesEncabezados[campoDetectado] = col;
            }

            if (/^\d{1,2}$/.test(valor) && parseInt(valor) >= 1 && parseInt(valor) <= 31) {
              posiblesDias.push(col);
            }
          }
        }

        if (Object.keys(posiblesEncabezados).length >= 2 && posiblesDias.length >= 10) {
          const tieneRequeridos = this.CAMPOS_REQUERIDOS.every(campo => 
            campo in posiblesEncabezados
          );

          if (tieneRequeridos) {
            encabezadosEncontrados = posiblesEncabezados;
            filaEncabezados = row;
            columnasDiasMes = posiblesDias;
            break;
          }
        }
      }

      if (filaEncabezados === -1 || Object.keys(encabezadosEncontrados).length === 0) {
        console.log('No se detectaron encabezados validos');
        return null;
      }

      console.log(`Encabezados detectados en fila ${filaEncabezados}:`, Object.keys(encabezadosEncontrados));
      console.log(`Columnas de dias detectadas: ${columnasDiasMes.length} columnas`);

      const mapeoCampos: { [key: string]: string } = {};
      Object.keys(encabezadosEncontrados).forEach(campo => {
        mapeoCampos[campo] = campo;
      });

      const estructura: EstructuraTareo = {
        hojaEncontrada: '',
        inicioFilaDatos: filaEncabezados + 1,
        columnasDetectadas: encabezadosEncontrados,
        totalFilas: range.e.r - filaEncabezados,
        mapeoCampos,
        columnasDiasMes
      };

      return estructura;
    } catch (error) {
      console.error('Error al detectar estructura:', error);
      return null;
    }
  }

  private static detectarCampo(valor: string): string | null {
    const valorLimpio = valor.toLowerCase()
      .replace(/[áàäâ]/g, 'a')
      .replace(/[éèëê]/g, 'e')
      .replace(/[íìïî]/g, 'i')
      .replace(/[óòöô]/g, 'o')
      .replace(/[úùüû]/g, 'u')
      .replace(/ñ/g, 'n')
      .replace(/[^\w\s]/g, '')
      .trim();

    for (const [campo, variaciones] of Object.entries(this.MAPEO_COLUMNAS)) {
      for (const variacion of variaciones) {
        const variacionLimpia = variacion.toLowerCase()
          .replace(/[áàäâ]/g, 'a')
          .replace(/[éèëê]/g, 'e')
          .replace(/[íìïî]/g, 'i')
          .replace(/[óòöô]/g, 'o')
          .replace(/[úùüû]/g, 'u')
          .replace(/ñ/g, 'n')
          .replace(/[^\w\s]/g, '')
          .trim();

        if (valorLimpio === variacionLimpia || valorLimpio.includes(variacionLimpia) || variacionLimpia.includes(valorLimpio)) {
          return campo;
        }
      }
    }

    return null;
  }

  private static extraerDatosEmpleados(worksheet: XLSX.WorkSheet, estructura: EstructuraTareo): EmpleadoTareoData[] {
    const empleados: EmpleadoTareoData[] = [];
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:Z100');

    console.log(`Extrayendo datos desde fila ${estructura.inicioFilaDatos} hasta ${range.e.r}`);

    for (let row = estructura.inicioFilaDatos; row <= range.e.r; row++) {
      const empleado: EmpleadoTareoData = {
        filaOriginal: row + 1,
        dias_trabajados: 0,
        dias_doble_turno: 0,
        dias_faltas: 0,
        dias_permisos: 0,
        dias_descanso_medico: 0,
        dias_descanso_laboral: 0,
        dias_vacaciones: 0,
        dias_cesado: 0,
        dias_licencia_paternidad: 0,
        dias_licencia_sin_goce: 0,
        dias_suspension: 0,
        feriados_trabajados: 0,
        vueltas: undefined,
        marcasOriginales: []
      };

      let tieneAlgunDato = false;

      Object.entries(estructura.columnasDetectadas).forEach(([campo, col]) => {
        const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = worksheet[cellAddress];

        if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
          const valor = this.procesarValorCelda(cell.v, campo);
          if (valor !== null && valor !== undefined) {
            (empleado as any)[campo] = valor;
            tieneAlgunDato = true;
          }
        }
      });

      if (estructura.columnasDiasMes && estructura.columnasDiasMes.length > 0) {
        estructura.columnasDiasMes.forEach(col => {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          const cell = worksheet[cellAddress];

          if (cell && cell.v !== undefined && cell.v !== null && cell.v !== '') {
            const marca = String(cell.v).trim().toUpperCase();
            if (marca && this.MARCAS_ASISTENCIA[marca]) {
              const campoDias = this.MARCAS_ASISTENCIA[marca];
              const valorActual = (empleado as any)[campoDias];
              (empleado as any)[campoDias] = (typeof valorActual === 'number' ? valorActual : 0) + 1;
              empleado.marcasOriginales?.push(marca);
              tieneAlgunDato = true;
            }
          }
        });
      }

      if (tieneAlgunDato && empleado.dni) {
        empleados.push(empleado);
      }
    }

    console.log(`Extraidos ${empleados.length} registros de empleados`);
    return empleados;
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

    if (campo === 'nombres' || campo === 'zona' || campo === 'placa' || campo === 'observaciones' || campo === 'cut' || campo === 'tipo_unidad') {
      return valorStr || null;
    }

    if (campo === 'vueltas') {
      const modalidad = valorStr.toUpperCase();
      if (/^\d+V$/i.test(modalidad)) {
        return modalidad;
      }
      return valorStr || null;
    }

    if (campo.startsWith('dias_') || campo === 'feriados_trabajados') {
      const numero = this.extraerNumero(valor);
      return numero !== null && numero >= 0 ? numero : 0;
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

  private static validarEmpleado(empleado: EmpleadoTareoData): boolean {
    if (!empleado.dni || empleado.dni.length < 7) {
      return false;
    }

    const dniPattern = /^\d{7,8}$/;
    if (!dniPattern.test(empleado.dni)) {
      return false;
    }

    return true;
  }

  static async validarBuffer(buffer: Buffer): Promise<{ esValido: boolean; error?: string | undefined }> {
    try {
      const workbook = XLSX.read(buffer, {
        type: 'buffer',
        cellStyles: false,
        cellFormula: false
      });

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return {
          esValido: false,
          error: 'El archivo no contiene hojas validas'
        };
      }

      return {
        esValido: true
      };
    } catch (error) {
      return {
        esValido: false,
        error: `Archivo XLSX invalido: ${error instanceof Error ? error.message : 'Error desconocido'}`
      };
    }
  }
}