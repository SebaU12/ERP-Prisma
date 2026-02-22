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

export const parsearFecha = (fechaStr: string | null | undefined): Date | null => {
  if (!fechaStr || typeof fechaStr !== 'string') return null;

  const partes = fechaStr.split('/');
  if (partes.length === 3) {
    const dia = parseInt(partes[0]!, 10);
    const mes = parseInt(partes[1]!, 10);
    const anio = parseInt(partes[2]!, 10);

    if (!isNaN(dia) && !isNaN(mes) && !isNaN(anio)) {
      return new Date(anio, mes - 1, dia);
    }
  }

  return null;
};

export const parsearFechaIngresoFormato = (
  fechaStr: string | null | undefined
): Date | null => {
  if (!fechaStr || typeof fechaStr !== 'string') return null;

  const partes = fechaStr.split('/');
  if (partes.length === 3) {
    const dia = parseInt(partes[0]!, 10);
    const mes = parseInt(partes[1]!, 10);
    const anio = parseInt(partes[2]!, 10);

    if (!isNaN(dia) && !isNaN(mes) && !isNaN(anio)) {
      return new Date(anio, mes - 1, dia);
    }
  }

  return null;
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
  const day = d.getDate().toString();
  const month = (d.getMonth() + 1).toString();
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export const formatearFechaIngreso = (fecha: Date | null | undefined): string => {
  if (!fecha) return '';
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export const convertirAString = (valor: any): string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'boolean') return valor ? 'X' : null;
  if (valor instanceof Date) return formatearFecha(valor);
  return String(valor);
};
