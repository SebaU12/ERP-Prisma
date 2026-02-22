import ExcelJS from 'exceljs';
import { PrismaClient } from '@prisma/client';
import type { PlanillaExcelRow } from '../types/pagos.types';

const prisma = new PrismaClient();

export class PagosExcelService {
  
  private static getColumnLetter(index: number): string {
    const columnLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (index < 26) return columnLetters[index] || 'A';
    const firstPart = columnLetters[Math.floor(index / 26) - 1] || 'A';
    const secondPart = columnLetters[index % 26] || 'A';
    return firstPart + secondPart;
  }

  static async generarPlanillaExcel(mes: number, anio: number): Promise<Buffer> {
    const registros = await prisma.remuneracionMensual.findMany({
      where: { mes, anio },
      orderBy: [
        { apellido_paterno: 'asc' },
        { apellido_materno: 'asc' },
        { nombres: 'asc' }
      ]
    });

    if (registros.length === 0) {
      throw new Error(`No se encontraron registros de planilla para ${mes}/${anio}`);
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`Planilla ${mes}-${anio}`);

    const mesNombre = this.obtenerNombreMes(mes);
    const totalDiasMes = new Date(anio, mes, 0).getDate();

    worksheet.mergeCells('B3:AG3');
    const tituloCell = worksheet.getCell('B3');
    tituloCell.value = `PLANILLA DE REMUNERACIONES - ${mesNombre.toUpperCase()} ${anio}`;
    tituloCell.font = { size: 16, bold: true };
    tituloCell.alignment = { vertical: 'middle', horizontal: 'center' };

    worksheet.getRow(3).height = 30;
    worksheet.getRow(4).height = 5;
    worksheet.getRow(5).height = 25;
    worksheet.getRow(6).height = 40;

    const encabezados = [
      { col: 'B', value: 'ITEM', width: 6, color: 'D9E1F2', grupo: null },
      { col: 'C', value: 'DNI', width: 10, color: 'D9E1F2', grupo: null },
      { col: 'D', value: 'APELLIDOS Y NOMBRES', width: 35, color: 'D9E1F2', grupo: null },
      { col: 'E', value: 'SISTEMA PENSIÓN', width: 12, color: 'D9E1F2', grupo: null },
      { col: 'F', value: 'CÓDIGO AFP / SNP', width: 18, color: 'D9E1F2', grupo: null },
      
      { col: 'G', value: 'TOTAL DÍAS MES', width: 12, color: 'E2EFDA', grupo: 'ASISTENCIA' },
      { col: 'H', value: 'DÍAS TRABAJADOS', width: 12, color: 'E2EFDA', grupo: 'ASISTENCIA' },
      
      { col: 'I', value: 'REMUNERACIÓN BÁSICA', width: 14, color: 'FFF2CC', grupo: 'INGRESOS' },
      { col: 'J', value: 'ASIGNACIÓN FAMILIAR', width: 14, color: 'FFF2CC', grupo: 'INGRESOS' },
      { col: 'K', value: 'FERIADOS', width: 12, color: 'FCE4D6', grupo: 'INGRESOS' },
      { col: 'L', value: 'HORAS EXTRAS', width: 12, color: 'FCE4D6', grupo: 'INGRESOS' },
      { col: 'M', value: 'GRATIFICACIÓN', width: 12, color: 'FCE4D6', grupo: 'INGRESOS' },
      { col: 'N', value: 'GRATIFICACIÓN TRUNCA', width: 14, color: 'FCE4D6', grupo: 'INGRESOS' },
      { col: 'O', value: 'VACACIONES', width: 12, color: 'FCE4D6', grupo: 'INGRESOS' },
      { col: 'P', value: 'VACACIONES TRUNCAS', width: 14, color: 'FCE4D6', grupo: 'INGRESOS' },
      { col: 'Q', value: 'BONIF. EXTRAORD. GRATI', width: 14, color: 'FFF2CC', grupo: 'INGRESOS' },
      { col: 'R', value: 'BONIF. EXTRAORD. GRATI TRUNCA', width: 16, color: 'FFF2CC', grupo: 'INGRESOS' },
      { col: 'S', value: 'TOTAL REMUNERACIÓN', width: 14, color: 'C6E0B4', grupo: 'INGRESOS' },
      
      { col: 'T', value: 'ONP / SNP', width: 12, color: 'F8CBAD', grupo: 'DESCUENTOS' },
      { col: 'U', value: 'AFP FONDO PENSIÓN', width: 14, color: 'F8CBAD', grupo: 'DESCUENTOS' },
      { col: 'V', value: 'AFP SEGURO', width: 12, color: 'F8CBAD', grupo: 'DESCUENTOS' },
      { col: 'W', value: 'AFP COMISIÓN RA', width: 14, color: 'F8CBAD', grupo: 'DESCUENTOS' },
      { col: 'X', value: 'AFP COMISIÓN MIXTA', width: 14, color: 'F8CBAD', grupo: 'DESCUENTOS' },
      { col: 'Y', value: 'AFP TOTAL', width: 12, color: 'F4B084', grupo: 'DESCUENTOS' },
      { col: 'Z', value: 'QUINTA CATEGORÍA', width: 14, color: 'FCE4D6', grupo: 'DESCUENTOS' },
      { col: 'AA', value: 'DESCUENTO JUDICIAL', width: 14, color: 'FCE4D6', grupo: 'DESCUENTOS' },
      { col: 'AB', value: 'DESCUENTO INASISTENCIAS', width: 16, color: 'FCE4D6', grupo: 'DESCUENTOS' },
      { col: 'AC', value: 'PRÉSTAMOS', width: 12, color: 'FCE4D6', grupo: 'DESCUENTOS' },
      { col: 'AD', value: 'TARDANZAS', width: 12, color: 'FCE4D6', grupo: 'DESCUENTOS' },
      { col: 'AE', value: 'TOTAL DESCUENTOS', width: 14, color: 'F4B084', grupo: 'DESCUENTOS' },
      
      { col: 'AF', value: 'NETO A PAGAR', width: 14, color: 'C5E0B3', grupo: 'NETO' },
      
      { col: 'AG', value: 'ESSALUD', width: 12, color: 'D9E1F2', grupo: 'APORTES' },
      { col: 'AH', value: 'TOTAL APORTES', width: 14, color: 'D9E1F2', grupo: 'APORTES' }
    ];

    const gruposVistos = new Set<string>();
    encabezados.forEach(header => {
      if (header.grupo && !gruposVistos.has(header.grupo)) {
        gruposVistos.add(header.grupo);
      }
    });

    let colInicioGrupo: { [key: string]: string } = {};
    let colFinGrupo: { [key: string]: string } = {};
    let grupoActual: string | null = null;
    let colInicio: string | null = null;

    encabezados.forEach((header, idx) => {
      if (header.grupo) {
        if (header.grupo !== grupoActual) {
          if (grupoActual && colInicio) {
            colFinGrupo[grupoActual] = encabezados[idx - 1]?.col || colInicio;
          }
          grupoActual = header.grupo;
          colInicio = header.col;
          colInicioGrupo[header.grupo] = header.col;
        }
      } else {
        if (grupoActual && colInicio) {
          colFinGrupo[grupoActual] = encabezados[idx - 1]?.col || colInicio;
          grupoActual = null;
          colInicio = null;
        }
      }
    });

    if (grupoActual && colInicio) {
      colFinGrupo[grupoActual] = encabezados[encabezados.length - 1]?.col || colInicio;
    }

    Object.entries(colInicioGrupo).forEach(([grupo, inicio]) => {
      const fin = colFinGrupo[grupo];
      if (fin) {
        worksheet.mergeCells(`${inicio}5:${fin}5`);
        const grupoCell = worksheet.getCell(`${inicio}5`);
        grupoCell.value = grupo;
        grupoCell.font = { bold: true, size: 11 };
        grupoCell.alignment = { vertical: 'middle', horizontal: 'center' };
        grupoCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: '4472C4' }
        };
        grupoCell.font = { bold: true, size: 11, color: { argb: 'FFFFFF' } };
        grupoCell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      }
    });

    encabezados.forEach(header => {
      const cell = worksheet.getCell(`${header.col}6`);
      cell.value = header.value;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: header.color }
      };
      cell.font = { bold: true, size: 10 };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(header.col).width = header.width;
    });

    registros.forEach((registro, index) => {
      const rowNumber = 7 + index;
      const row = worksheet.getRow(rowNumber);

      const esSNP = registro.tipo_pension?.toUpperCase().includes('SNP') || 
                    registro.tipo_pension?.toUpperCase().includes('ONP');

      row.getCell('B').value = index + 1;
      row.getCell('C').value = registro.dni;
      row.getCell('D').value = registro.apellidos_nombres;
      row.getCell('E').value = registro.tipo_pension || '';
      row.getCell('F').value = '';
      
      row.getCell('G').value = totalDiasMes;
      row.getCell('H').value = registro.total_dias || 0;
      
      row.getCell('I').value = Number(registro.remun_basico) || 0;
      row.getCell('J').value = Number(registro.asig_familiar) || 0;
      row.getCell('K').value = Number(registro.feriados) || 0;
      row.getCell('L').value = Number(registro.horas_extras) || 0;
      row.getCell('M').value = Number(registro.grati) || 0;
      row.getCell('N').value = Number(registro.grati_truncas) || 0;
      row.getCell('O').value = Number(registro.vacac) || 0;
      row.getCell('P').value = Number(registro.vacac_truncas) || 0;
      row.getCell('Q').value = Number(registro.bonific_extraord_remun) || 0;
      row.getCell('R').value = Number(registro.bonific_extraord_trunca) || 0;
      row.getCell('S').value = Number(registro.total_remun) || 0;
      
      if (esSNP) {
        row.getCell('T').value = Number(registro.afp) || 0;
        row.getCell('U').value = 0;
        row.getCell('V').value = 0;
        row.getCell('W').value = 0;
        row.getCell('X').value = 0;
        row.getCell('Y').value = Number(registro.afp) || 0;
      } else {
        row.getCell('T').value = 0;
        row.getCell('U').value = Number(registro.fp) || 0;
        row.getCell('V').value = Number(registro.seguro) || 0;
        row.getCell('W').value = Number(registro.comis_remun) || 0;
        row.getCell('X').value = Number(registro.comis_mixta) || 0;
        row.getCell('Y').value = Number(registro.afp_total) || 0;
      }
      
      row.getCell('Z').value = Number(registro.quinta_categoria) || 0;
      row.getCell('AA').value = Number(registro.dscto_judicial) || 0;
      row.getCell('AB').value = Number(registro.descto_inasist) || 0;
      row.getCell('AC').value = Number(registro.prestamos) || 0;
      row.getCell('AD').value = Number(registro.tardanzas) || 0;
      row.getCell('AE').value = Number(registro.total_dscto) || 0;
      
      row.getCell('AF').value = Number(registro.neto_pagar) || 0;
      
      row.getCell('AG').value = Number(registro.essalud) || 0;
      row.getCell('AH').value = Number(registro.total_aportes) || 0;

      ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 
       'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 
       'AF', 'AG', 'AH'].forEach(col => {
        const cell = row.getCell(col);
        cell.numFmt = '#,##0.00';
      });

      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        if (colNumber > 1) {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
          cell.alignment = { 
            vertical: 'middle', 
            horizontal: colNumber <= 6 ? 'left' : 'right' 
          };
        }
      });

      row.height = 18;
    });

    const rowTotales = 7 + registros.length;
    const totalRow = worksheet.getRow(rowTotales);
    
    totalRow.getCell('B').value = '';
    totalRow.getCell('C').value = '';
    totalRow.getCell('D').value = 'TOTALES';
    totalRow.getCell('D').font = { bold: true, size: 11 };
    totalRow.getCell('D').alignment = { vertical: 'middle', horizontal: 'right' };

    const columnasNumericasTotales = [
      'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S',
      'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE',
      'AF', 'AG', 'AH'
    ];

    columnasNumericasTotales.forEach(col => {
      const inicioFila = 7;
      const finFila = 7 + registros.length - 1;
      totalRow.getCell(col).value = {
        formula: `SUM(${col}${inicioFila}:${col}${finFila})`,
        result: 0
      };
      totalRow.getCell(col).numFmt = '#,##0.00';
      totalRow.getCell(col).font = { bold: true };
      totalRow.getCell(col).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'E7E6E6' }
      };
    });

    totalRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      if (colNumber > 1) {
        cell.border = {
          top: { style: 'medium' },
          left: { style: 'thin' },
          bottom: { style: 'medium' },
          right: { style: 'thin' }
        };
      }
    });
    totalRow.height = 22;

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 6 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private static obtenerNombreMes(mes: number): string {
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return meses[mes - 1] || 'Desconocido';
  }
}
