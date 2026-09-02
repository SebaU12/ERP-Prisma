export const parsearDecimal = (valor: any): number | null => {
  if (valor === null || valor === undefined || valor === '') {
    return null;
  }

  if (typeof valor === 'number') {
    return valor;
  }

  if (typeof valor === 'string') {
    const valorLimpio = valor.replace(/,/g, '').trim();
    const numero = parseFloat(valorLimpio);
    return !isNaN(numero) ? numero : null;
  }

  return null;
};

export const normalizarDni = (valor: unknown): string => {
  if (valor === null || valor === undefined) return '';

  const dniSoloDigitos = String(valor).replace(/\D/g, '').trim();
  if (dniSoloDigitos.length === 7) {
    return `0${dniSoloDigitos}`;
  }
  const dniLimpio = dniSoloDigitos;
  return dniLimpio;
};

export const esDniValido = (valor: string): boolean => /^\d{8,9}$/.test(valor);

const excelSerialToDate = (serial: number): Date | null => {
  if (!Number.isFinite(serial)) return null;
  if (serial < 2) return null;

  // Math.round handles XLSX floating-point imprecision: e.g. 45496.9995... should be 45497
  const utcDays = Math.round(serial - 25569);
  const utcValue = utcDays * 86400;
  const dateInfo = new Date(utcValue * 1000);
  const result = new Date(Date.UTC(dateInfo.getUTCFullYear(), dateInfo.getUTCMonth(), dateInfo.getUTCDate()));

  if (result.getUTCFullYear() < 1901) return null;

  return result;
};

const parsearFechaComun = (valor: string | number | null | undefined): Date | null => {
  if (valor === null || valor === undefined || valor === '') return null;

  if (typeof valor === 'number') {
    return excelSerialToDate(valor);
  }

  const fechaStr = String(valor).trim();
  if (!fechaStr) return null;

  if (/^\d+(\.\d+)?$/.test(fechaStr)) {
    return excelSerialToDate(Number(fechaStr));
  }

  const partes = fechaStr.split('/');
  if (partes.length === 3) {
    const parte1 = parseInt(partes[0]!, 10);
    const parte2 = parseInt(partes[1]!, 10);
    const anio = parseInt(partes[2]!, 10);

    if (!isNaN(parte1) && !isNaN(parte2) && !isNaN(anio)) {
      let dia = parte1;
      let mes = parte2;

      if (parte1 > 12 && parte2 <= 12) {
        dia = parte1;
        mes = parte2;
      } else if (parte2 > 12 && parte1 <= 12) {
        dia = parte2;
        mes = parte1;
      } else if (parte1 <= 12 && parte2 <= 12) {
        dia = parte1;
        mes = parte2;
      }

      if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) {
        return new Date(Date.UTC(anio, mes - 1, dia));
      }
    }
  }

  return null;
};

export const esValorContratoVacio = (valor: unknown): boolean => {
  if (valor === null || valor === undefined) return true;

  const texto = String(valor).trim();
  if (!texto) return true;

  if (texto === '0' || texto === '0.0' || texto === '0.00') return true;

  const fecha = parsearFechaIngresoFormato(texto);
  return fecha === null && texto !== 'INDETERMINADO';
};

export const parsearFecha = (fechaStr: string | null | undefined): Date | null => {
  return parsearFechaComun(fechaStr);
};

export const parsearFechaIngresoFormato = (
  fechaStr: string | null | undefined
): Date | null => {
  return parsearFechaComun(fechaStr);
};

export const dateToPrismaDateOnly = (fecha: Date | null | undefined): string | null => {
  if (!fecha) return null;
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}T00:00:00.000Z`;
};

export const sonFechasMismoDia = (
  fechaA: Date | null | undefined,
  fechaB: Date | null | undefined
): boolean => {
  if (!fechaA && !fechaB) return true;
  if (!fechaA || !fechaB) return false;

  const a = fechaA instanceof Date ? fechaA : new Date(fechaA);
  const b = fechaB instanceof Date ? fechaB : new Date(fechaB);

  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
};

export const normalizarFechaSinHora = (
  fecha: Date | null | undefined
): Date | null => {
  if (!fecha) return null;
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

export const formatearFecha = (fecha: Date | null | undefined): string => {
  if (!fecha) return '';
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const day = d.getDate().toString();
  const month = (d.getMonth() + 1).toString();
  const year = d.getFullYear();
  return `${month}/${day}/${year}`;
};

export const formatearFechaNacimiento = (fecha: Date | null | undefined): string => {
  if (!fecha) return '';
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const day = d.getUTCDate().toString();
  const month = (d.getUTCMonth() + 1).toString();
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

export const formatearFechaIngreso = (fecha: Date | null | undefined): string => {
  if (!fecha) return '';
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const day = d.getUTCDate().toString().padStart(2, '0');
  const month = (d.getUTCMonth() + 1).toString().padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};


export const convertirAString = (valor: any): string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'boolean') return valor ? 'X' : null;
  if (valor instanceof Date) return formatearFecha(valor);
  return String(valor);
};
