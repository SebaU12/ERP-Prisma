import * as fs from 'fs';
import * as path from 'path';

export interface FeriadoJSON {
  fecha: string;
  dia: string;
  nombre: string;
  solo_sector_publico: boolean;
}

export interface DataFeriados {
  anio: number;
  feriados: FeriadoJSON[];
}

export interface FeriadoInfo {
  fecha: string;
  nombre_local: string;
  nombre_ingles: string;
  es_nacional: boolean;
  dia: number;
  mes: number;
  anio: number;
}

export class HolidaysService {
  private static cache: Map<number, FeriadoInfo[]> = new Map();
  private static feriadosData: Map<number, DataFeriados> = new Map();

  static cargarFeriadosDesdeArchivo(anio: number): DataFeriados | null {
    try {
      if (this.feriadosData.has(anio)) {
        return this.feriadosData.get(anio) || null;
      }

      const filePath = path.join(__dirname, `../../../../data/feriados-${anio}.json`);
      
      if (!fs.existsSync(filePath)) {
        console.warn(`Archivo de feriados no encontrado: ${filePath}`);
        return null;
      }

      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const data: DataFeriados = JSON.parse(fileContent);

      this.feriadosData.set(anio, data);
      console.log(`Feriados del año ${anio} cargados desde archivo local`);

      return data;
    } catch (error) {
      console.error(`Error al cargar feriados del año ${anio}:`, error);
      return null;
    }
  }

  static async obtenerFeriadosPorAnio(anio: number): Promise<FeriadoInfo[]> {
    try {
      if (this.cache.has(anio)) {
        console.log(`Usando cache de feriados para año ${anio}`);
        return this.cache.get(anio) || [];
      }

      console.log(`Obteniendo feriados de Perú para año ${anio}...`);
      
      const data = this.cargarFeriadosDesdeArchivo(anio);
      
      if (!data) {
        console.warn(`No se encontraron datos de feriados para el año ${anio}`);
        return [];
      }

      const feriadosProcesados = data.feriados
        .filter(f => !f.solo_sector_publico)
        .map(f => this.procesarFeriado(f));

      this.cache.set(anio, feriadosProcesados);
      
      console.log(`Feriados obtenidos para ${anio}: ${feriadosProcesados.length} días`);
      
      return feriadosProcesados;
    } catch (error) {
      console.error(`Error al obtener feriados del año ${anio}:`, error);
      return [];
    }
  }

  static async obtenerFeriadosPorMesAnio(mes: number, anio: number): Promise<FeriadoInfo[]> {
    try {
      const todosFeriados = await this.obtenerFeriadosPorAnio(anio);
      
      const feriadosDelMes = todosFeriados.filter(f => f.mes === mes);
      
      console.log(`Feriados en ${mes}/${anio}: ${feriadosDelMes.length} días`);
      feriadosDelMes.forEach(f => {
        console.log(`  - Día ${f.dia}: ${f.nombre_local}`);
      });
      
      return feriadosDelMes;
    } catch (error) {
      console.error(`Error al obtener feriados de ${mes}/${anio}:`, error);
      return [];
    }
  }

  static async esFeriado(dia: number, mes: number, anio: number): Promise<boolean> {
    try {
      const feriadosDelMes = await this.obtenerFeriadosPorMesAnio(mes, anio);
      
      return feriadosDelMes.some(f => f.dia === dia && f.mes === mes && f.anio === anio);
    } catch (error) {
      console.error(`Error al verificar si ${dia}/${mes}/${anio} es feriado:`, error);
      return false;
    }
  }

  static async obtenerDiasFeriadosDelMes(mes: number, anio: number): Promise<number[]> {
    try {
      const feriadosDelMes = await this.obtenerFeriadosPorMesAnio(mes, anio);
      
      return feriadosDelMes.map(f => f.dia).sort((a, b) => a - b);
    } catch (error) {
      console.error(`Error al obtener días feriados de ${mes}/${anio}:`, error);
      return [];
    }
  }

  private static procesarFeriado(feriado: FeriadoJSON): FeriadoInfo {
    const [anio, mes, dia] = feriado.fecha.split('-').map(Number);

    return {
      fecha: feriado.fecha,
      nombre_local: feriado.nombre,
      nombre_ingles: feriado.nombre,
      es_nacional: !feriado.solo_sector_publico,
      dia: dia || 0,
      mes: mes || 0,
      anio: anio || 0
    };
  }

  static limpiarCache(): void {
    this.cache.clear();
    this.feriadosData.clear();
    console.log('Cache de feriados limpiado');
  }

  static obtenerEstadoCache(): { anios: number[]; total_feriados: number } {
    const anios = Array.from(this.cache.keys()).sort();
    const total = Array.from(this.cache.values()).reduce((sum, feriados) => sum + feriados.length, 0);

    return {
      anios,
      total_feriados: total
    };
  }
}
