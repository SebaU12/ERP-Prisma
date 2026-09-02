import type { CarpetaMesInfo, InfoMesAnio } from '../types/tareo.types';

export class TareoUtils {
  
  private static readonly MESES_ESPANOL: Record<string, number> = {
    'enero': 1,
    'febrero': 2,
    'marzo': 3,
    'abril': 4,
    'mayo': 5,
    'junio': 6,
    'julio': 7,
    'agosto': 8,
    'septiembre': 9,
    'octubre': 10,
    'noviembre': 11,
    'diciembre': 12
  };

  private static readonly MESES_INGLES: Record<string, number> = {
    'january': 1,
    'february': 2,
    'march': 3,
    'april': 4,
    'may': 5,
    'june': 6,
    'july': 7,
    'august': 8,
    'september': 9,
    'october': 10,
    'november': 11,
    'december': 12
  };

  private static readonly NOMBRES_MESES_ESPANOL: Record<number, string> = {
    1: 'Enero',
    2: 'Febrero',
    3: 'Marzo',
    4: 'Abril',
    5: 'Mayo',
    6: 'Junio',
    7: 'Julio',
    8: 'Agosto',
    9: 'Septiembre',
    10: 'Octubre',
    11: 'Noviembre',
    12: 'Diciembre'
  };

  private static readonly PATRONES_CARPETA: Array<{
    patron: RegExp;
    extraerMesAnio: (match: RegExpMatchArray) => { mes: number; anio: number } | null;
    descripcion: string;
  }> = [
    {
      patron: /^Tareo\s+([A-Za-z]+)\s+(\d{4})$/i,
      extraerMesAnio: (match) => {
        const mes = TareoUtils.obtenerNumeroMes(match[1] || '');
        const anio = parseInt(match[2] || '0', 10);
        return mes && anio ? { mes, anio } : null;
      },
      descripcion: 'Tareo {Mes} {Año}'
    },
    {
      patron: /^([A-Za-z]+)\s+(\d{4})$/i,
      extraerMesAnio: (match) => {
        const mes = TareoUtils.obtenerNumeroMes(match[1] || '');
        const anio = parseInt(match[2] || '0', 10);
        return mes && anio ? { mes, anio } : null;
      },
      descripcion: '{Mes} {Año}'
    },
    {
      patron: /^Tareo\s+(\d{4})\s+([A-Za-z]+)$/i,
      extraerMesAnio: (match) => {
        const anio = parseInt(match[1] || '0', 10);
        const mes = TareoUtils.obtenerNumeroMes(match[2] || '');
        return mes && anio ? { mes, anio } : null;
      },
      descripcion: 'Tareo {Año} {Mes}'
    },
    {
      patron: /^(\d{4})\s+([A-Za-z]+)$/i,
      extraerMesAnio: (match) => {
        const anio = parseInt(match[1] || '0', 10);
        const mes = TareoUtils.obtenerNumeroMes(match[2] || '');
        return mes && anio ? { mes, anio } : null;
      },
      descripcion: '{Año} {Mes}'
    },
    {
      patron: /^(\d{4})-(\d{1,2})$/,
      extraerMesAnio: (match) => {
        const anio = parseInt(match[1] || '0', 10);
        const mes = parseInt(match[2] || '0', 10);
        return mes >= 1 && mes <= 12 && anio ? { mes, anio } : null;
      },
      descripcion: '{Año}-{Mes}'
    },
    {
      patron: /^([A-Za-z]+)\/(\d{4})$/i,
      extraerMesAnio: (match) => {
        const mes = TareoUtils.obtenerNumeroMes(match[1] || '');
        const anio = parseInt(match[2] || '0', 10);
        return mes && anio ? { mes, anio } : null;
      },
      descripcion: '{Mes}/{Año}'
    },
    {
      patron: /^(\d{4})\/([A-Za-z]+)$/i,
      extraerMesAnio: (match) => {
        const anio = parseInt(match[1] || '0', 10);
        const mes = TareoUtils.obtenerNumeroMes(match[2] || '');
        return mes && anio ? { mes, anio } : null;
      },
      descripcion: '{Año}/{Mes}'
    }
  ];

  static obtenerNumeroMes(nombreMes: string): number | null {
    const nombreLimpio = nombreMes.toLowerCase().trim()
      .replace(/á/g, 'a')
      .replace(/é/g, 'e')
      .replace(/í/g, 'i')
      .replace(/ó/g, 'o')
      .replace(/ú/g, 'u')
      .replace(/ñ/g, 'n');

    if (this.MESES_ESPANOL[nombreLimpio]) {
      return this.MESES_ESPANOL[nombreLimpio];
    }

    if (this.MESES_INGLES[nombreLimpio]) {
      return this.MESES_INGLES[nombreLimpio];
    }

    for (const [nombre, numero] of Object.entries(this.MESES_ESPANOL)) {
      if (nombreLimpio.startsWith(nombre.substring(0, 3))) {
        return numero;
      }
    }

    for (const [nombre, numero] of Object.entries(this.MESES_INGLES)) {
      if (nombreLimpio.startsWith(nombre.substring(0, 3))) {
        return numero;
      }
    }

    return null;
  }

  static parsearNombreCarpetaMes(nombreCarpeta: string): CarpetaMesInfo | null {
    const nombreTrim = nombreCarpeta.trim();

    for (const patronInfo of this.PATRONES_CARPETA) {
      const match = nombreTrim.match(patronInfo.patron);
      
      if (match) {
        const mesAnio = patronInfo.extraerMesAnio(match);
        
        if (mesAnio && this.validarMesAnio(mesAnio.mes, mesAnio.anio)) {
          const mesAnioStr = this.formatearMesAnio(mesAnio.mes, mesAnio.anio);
          
          return {
            nombre: nombreCarpeta,
            drive_id: '',
            mes: mesAnio.mes,
            anio: mesAnio.anio,
            patron_detectado: patronInfo.descripcion,
            mes_anio: mesAnioStr
          };
        }
      }
    }

    return null;
  }

  static validarMesAnio(mes: number, anio: number): boolean {
    if (mes < 1 || mes > 12) {
      return false;
    }

    if (anio < 2000 || anio > 2100) {
      return false;
    }

    return true;
  }

  static formatearMesAnio(mes: number, anio: number): string {
    const mesStr = mes.toString().padStart(2, '0');
    return `${anio}-${mesStr}`;
  }

  static obtenerMesActual(): InfoMesAnio {
    const ahora = new Date();
    const mes = ahora.getMonth() + 1;
    const anio = ahora.getFullYear();
    
    return {
      mes,
      anio,
      mes_anio: this.formatearMesAnio(mes, anio),
      nombre_mes: this.NOMBRES_MESES_ESPANOL[mes] || ''
    };
  }

  static obtenerNombreMes(mes: number): string {
    return this.NOMBRES_MESES_ESPANOL[mes] || '';
  }

  static parsearMesAnioString(mesAnioStr: string): { mes: number; anio: number } | null {
    const pattern = /^(\d{4})-(\d{1,2})$/;
    const match = mesAnioStr.match(pattern);
    
    if (!match) {
      return null;
    }

    const anio = parseInt(match[1] || '0', 10);
    const mes = parseInt(match[2] || '0', 10);

    if (!this.validarMesAnio(mes, anio)) {
      return null;
    }

    return { mes, anio };
  }

  static compararMesAnio(
    carpeta: CarpetaMesInfo, 
    mes: number, 
    anio: number
  ): boolean {
    return carpeta.mes === mes && carpeta.anio === anio;
  }

  static ordenarCarpetasPorMesAnio(carpetas: CarpetaMesInfo[]): CarpetaMesInfo[] {
    return carpetas.sort((a, b) => {
      if (a.anio !== b.anio) {
        return b.anio - a.anio;
      }
      return b.mes - a.mes;
    });
  }

  static filtrarCarpetasPorAnio(
    carpetas: CarpetaMesInfo[], 
    anio: number
  ): CarpetaMesInfo[] {
    return carpetas.filter(c => c.anio === anio);
  }

  static obtenerAniosDisponibles(carpetas: CarpetaMesInfo[]): number[] {
    const anios = new Set(carpetas.map(c => c.anio));
    return Array.from(anios).sort((a, b) => b - a);
  }

  static formatearNombreMesCompleto(mes: number, anio: number): string {
    const nombreMes = this.NOMBRES_MESES_ESPANOL[mes] || '';
    return `${nombreMes} ${anio}`;
  }

  static validarParametrosMes(mes?: number, anio?: number): { 
    valido: boolean; 
    error?: string;
  } {
    if (mes !== undefined) {
      if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
        return {
          valido: false,
          error: 'El parametro "mes" debe ser un numero entre 1 y 12'
        };
      }
    }

    if (anio !== undefined) {
      if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
        return {
          valido: false,
          error: 'El parametro "anio" debe ser un numero entre 2000 y 2100'
        };
      }
    }

    return { valido: true };
  }
}
