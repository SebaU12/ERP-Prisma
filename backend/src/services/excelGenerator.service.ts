import ExcelJS from 'exceljs';
import type { EmpleadoMatrizPersonal } from '../types/empleado.types';

export class ExcelGeneratorService {
  
  private static getColumnLetter(index: number): string {
    const columnLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (index < 26) return columnLetters[index] || 'A';
    const firstPart = columnLetters[Math.floor(index / 26) - 1] || 'A';
    const secondPart = columnLetters[index % 26] || 'A';
    return firstPart + secondPart;
  }
  
  static async generarMatrizOperativos(empleados: EmpleadoMatrizPersonal[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Matriz Personal Operativos');

    worksheet.mergeCells('B3:BZ3');
    const tituloCell = worksheet.getCell('B3');
    tituloCell.value = 'MATRIZ DE DATOS PERSONAL OPERATIVO';
    tituloCell.font = { size: 16, bold: true };
    tituloCell.alignment = { vertical: 'middle', horizontal: 'center' };

    worksheet.getRow(3).height = 30;
    worksheet.getRow(4).height = 5;
    worksheet.getRow(5).height = 25;
    worksheet.getRow(6).height = 25;

    const encabezados = [
      { col: 'B', value: 'ESTADO', width: 12, color: 'FFFFFF' },
      { col: 'C', value: 'NACIONALIDAD', width: 15, color: '66FFFF' },
      { col: 'D', value: 'SEXO', width: 8, color: '66FFFF' },
      { col: 'E', value: 'DNI', width: 12, color: 'FFFFFF' },
      { col: 'F', value: 'APELLIDO PATERNO', width: 18, color: 'FFFFFF' },
      { col: 'G', value: 'APELLIDO MATERNO', width: 18, color: 'FFFFFF' },
      { col: 'H', value: 'NOMBRES', width: 25, color: 'FFFFFF' },
      { col: 'I', value: 'CARGO U OCUPACION', width: 35, color: 'FFFFFF' },
      { col: 'J', value: 'FECHA DE NACIMIENTO', width: 16, color: 'FFFF00' },
      { col: 'K', value: 'ESTADO CIVIL', width: 15, color: 'FFFF00' },
      { col: 'L', value: 'AREA', width: 18, color: 'FFFF00' },
      { col: 'M', value: 'UBICACION', width: 20, color: 'FFFF00' },
      { col: 'N', value: 'TURNO', width: 12, color: 'FFFF00' },
      { col: 'O', value: 'FECHA DE INGRESO', width: 16, color: 'FFFF00' },
      { col: 'P', value: 'FECHA DE INGRESO A PLANILLA', width: 20, color: '66FFFF' },
      { col: 'Q', value: 'DIRECCION', width: 40, color: 'FFFFFF' },
      { col: 'R', value: 'MOVIL', width: 14, color: 'FFFFFF' },
      { col: 'S', value: 'F-16 FICHA REGISTRAL', width: 18, color: 'FFFFFF' },
      { col: 'T', value: 'DECL. JURADA DOMICILIO', width: 18, color: 'FFFFFF' },
      { col: 'U', value: 'COPIA DE DNI', width: 16, color: '92D050' },
      { col: 'V', value: 'COPIA DE BREVETE', width: 16, color: '92D050' },
      { col: 'W', value: 'FECHA DE VENCIMIENTO BREVETE', width: 18, color: '92D050' },
      { col: 'X', value: 'CARNET DE SANIDAD', width: 16, color: '66FFFF' },
      { col: 'Y', value: 'ANTE. POLICIALES FECHA DE EMISION', width: 16, color: 'A9D08E' },
      { col: 'Z', value: 'ANTE. PENALES FECHA DE EMISION', width: 16, color: 'A9D08E' },
      { col: 'AA', value: 'ANTE. JUDICIALES FECHA DE EMISION', width: 16, color: 'A9D08E' },
      { col: 'AB', value: 'CURRICULUM VITAE', width: 16, color: 'FFFFFF' },
      { col: 'AC', value: 'ALTA SUNAT', width: 12, color: 'FFFFFF' },
      { col: 'AD', value: 'DNI HIJOS', width: 12, color: 'FFFFFF' },
      { col: 'AE', value: 'CERTIFICADOS', width: 25, color: 'FFFFFF' },
      { col: 'AF', value: 'ANEXO II CONTRATO (SOLO CONDUCTORES)', width: 18, color: 'FF0000' },
      { col: 'AG', value: 'CARGO DE POLITICA SALARIAL', width: 25, color: 'FF0000' },
      { col: 'AH', value: 'TIPO CONTRATO', width: 16, color: 'FFFF00' }
    ];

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

    const maxContratos = Math.max(...empleados.map(emp => {
      return Object.keys(emp).filter(key => key.startsWith('contrato_')).length;
    }), 17);

    const colInicioCont = 34;
    const colVencimiento = colInicioCont;
    const colUltimoContrato = colVencimiento + maxContratos;
    const colObservacion = colUltimoContrato + 1;
    const colHijosInicio = colObservacion + 1;
    const colSalariosInicio = colHijosInicio + 4;
    
    worksheet.mergeCells(`${this.getColumnLetter(colVencimiento)}5:${this.getColumnLetter(colObservacion)}5`);
    const fechasContratosCell = worksheet.getCell(`${this.getColumnLetter(colVencimiento)}5`);
    fechasContratosCell.value = 'FECHAS DE CONTRATOS';
    fechasContratosCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFF' }
    };
    fechasContratosCell.font = { bold: true, size: 10 };
    fechasContratosCell.alignment = { vertical: 'middle', horizontal: 'center' };
    fechasContratosCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };

    const vencContratoCell = worksheet.getCell(`${this.getColumnLetter(colVencimiento)}6`);
    vencContratoCell.value = 'VENCIMIENTO DE CONTRATO';
    vencContratoCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFF00' }
    };
    vencContratoCell.font = { bold: true, size: 10 };
    vencContratoCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    vencContratoCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(this.getColumnLetter(colVencimiento)).width = 18;

    let contratoCol = colVencimiento + 1;
    for (let i = 1; i <= maxContratos; i++) {
      const colLetter = this.getColumnLetter(contratoCol);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = `${i} CONTRATO`;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFC000' }
      };
      cell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(colLetter).width = 14;
      contratoCol++;
    }

    const obsCol = this.getColumnLetter(contratoCol);
    const obsCell = worksheet.getCell(`${obsCol}6`);
    obsCell.value = 'OBSERVACION';
    obsCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFC000' }
    };
    obsCell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
    obsCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    obsCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(obsCol).width = 30;

    const hijosHeaders = [
      { label: '0-3', color: 'FFC000' },
      { label: '3-6', color: 'FFC000' },
      { label: '6-9', color: 'FFC000' },
      { label: '9-12', color: 'FFC000' }
    ];

    hijosHeaders.forEach((header, idx) => {
      const colLetter = this.getColumnLetter(colHijosInicio + idx);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = header.label;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: header.color }
      };
      cell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(colLetter).width = 8;
    });

    const salariosHeaders = [
      { label: 'REMUNERACION BASICO', color: 'C6E0B4', width: 18 },
      { label: 'ASIGNACION FAMILIAR', color: 'C6E0B4', width: 18 },
      { label: 'AFP', color: 'FFE699', width: 15 },
      { label: 'SCUI - SPP', color: 'FFE699', width: 15 },
      { label: 'Comision', color: 'FFE699', width: 12 },
      { label: 'F.I SPP', color: 'FFE699', width: 12 },
      { label: 'BANCO CUENTA DE HABERES', color: 'B4C7E7', width: 25 },
      { label: 'CUENTA DE HABERES', color: 'B4C7E7', width: 20 },
      { label: 'CCI CUENTA DE HABERES', color: 'B4C7E7', width: 22 },
      { label: 'BANCO CTS', color: 'F8CBAD', width: 20 },
      { label: 'CUENTA CTS', color: 'F8CBAD', width: 20 },
      { label: 'CCI CTS', color: 'F8CBAD', width: 22 }
    ];

    salariosHeaders.forEach((header, idx) => {
      const colLetter = this.getColumnLetter(colSalariosInicio + idx);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = header.label;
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
      worksheet.getColumn(colLetter).width = header.width;
    });

    empleados.forEach((empleado, index) => {
      const rowNumber = 7 + index;
      const row = worksheet.getRow(rowNumber);

      row.getCell('A').value = index + 1;
      row.getCell('A').alignment = { vertical: 'middle', horizontal: 'right' };
      
      row.getCell('B').value = empleado.estado || '';
      row.getCell('C').value = empleado.nacionalidad || '';
      row.getCell('D').value = empleado.sexo || '';
      row.getCell('E').value = empleado.dni || '';
      row.getCell('F').value = empleado.apellido_paterno || '';
      row.getCell('G').value = empleado.apellido_materno || '';
      row.getCell('H').value = empleado.nombres || '';
      row.getCell('I').value = empleado.cargo_ocupacion || '';
      row.getCell('J').value = empleado.fecha_nacimiento || '';
      row.getCell('K').value = empleado.estado_civil || '';
      row.getCell('L').value = empleado.area || '';
      row.getCell('M').value = empleado.ubicacion || '';
      row.getCell('N').value = empleado.turno || '';
      row.getCell('O').value = empleado.fecha_ingreso || '';
      row.getCell('P').value = empleado.fecha_ingreso_planilla || '';
      row.getCell('Q').value = empleado.direccion || '';
      row.getCell('R').value = empleado.movil || '';
      row.getCell('S').value = empleado.f_16_ficha_registral || '';
      row.getCell('T').value = empleado.decl_jurada_domicilio || '';
      row.getCell('U').value = empleado.copia_dni || '';
      row.getCell('V').value = empleado.copia_brevete || '';
      row.getCell('W').value = empleado.fecha_vencimiento_brevete || '';
      row.getCell('X').value = empleado.carnet_sanidad || '';
      row.getCell('Y').value = empleado.ante_policiales_fecha_emision || '';
      row.getCell('Z').value = empleado.ante_penales_fecha_emision || '';
      row.getCell('AA').value = empleado.ante_judiciales_fecha_emision || '';
      row.getCell('AB').value = empleado.curriculum_vitae || '';
      row.getCell('AC').value = empleado.alta_sunat || '';
      row.getCell('AD').value = empleado.dni_hijos || '';
      row.getCell('AE').value = empleado.certificados || '';
      row.getCell('AF').value = empleado.anexo_ii_contrato || '';
      row.getCell('AG').value = empleado.cargo_politica_salarial || '';
      row.getCell('AH').value = empleado.tipo_contrato || '';

      row.getCell(this.getColumnLetter(colVencimiento)).value = empleado.vencimiento_contrato || '';

      let currentContratoCol = colVencimiento + 1;
      for (let i = 1; i <= maxContratos; i++) {
        const colLetter = this.getColumnLetter(currentContratoCol);
        const contratoValue = empleado[`contrato_${i}` as keyof EmpleadoMatrizPersonal];
        row.getCell(colLetter).value = contratoValue || '';
        currentContratoCol++;
      }

      const obsColLetter = this.getColumnLetter(currentContratoCol);
      row.getCell(obsColLetter).value = empleado.observacion || '';
      currentContratoCol++;

      row.getCell(this.getColumnLetter(currentContratoCol)).value = empleado['0_3'] || 0;
      row.getCell(this.getColumnLetter(currentContratoCol + 1)).value = empleado['3_6'] || 0;
      row.getCell(this.getColumnLetter(currentContratoCol + 2)).value = empleado['6_9'] || 0;
      row.getCell(this.getColumnLetter(currentContratoCol + 3)).value = empleado['9_12'] || 0;
      currentContratoCol += 4;

      row.getCell(this.getColumnLetter(currentContratoCol)).value = empleado.remuneracion_basico || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 1)).value = empleado.asignacion_familiar || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 2)).value = empleado.afp || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 3)).value = empleado.scui_spp || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 4)).value = empleado.comision || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 5)).value = empleado.fi_spp || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 6)).value = empleado.banco_cuenta_haberes || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 7)).value = empleado.cuenta_haberes || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 8)).value = empleado.cci_cuenta_haberes || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 9)).value = empleado.banco_cts || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 10)).value = empleado.cuenta_cts || '';
      row.getCell(this.getColumnLetter(currentContratoCol + 11)).value = empleado.cci_cts || '';

      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        if (colNumber > 1) {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        }
      });

      row.height = 18;
    });

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 6 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  static async generarMatrizAdministrativos(empleados: EmpleadoMatrizPersonal[]): Promise<Buffer> {
    return await this.generarMatrizOperativos(empleados);
  }

  static async generarMatrizCesados(empleados: EmpleadoMatrizPersonal[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Matriz Personal Cesados');

    worksheet.mergeCells('B3:BZ3');
    const tituloCell = worksheet.getCell('B3');
    tituloCell.value = 'MATRIZ DE DATOS PERSONAL CESADO';
    tituloCell.font = { size: 16, bold: true };
    tituloCell.alignment = { vertical: 'middle', horizontal: 'center' };

    worksheet.getRow(3).height = 30;
    worksheet.getRow(4).height = 5;
    worksheet.getRow(5).height = 25;
    worksheet.getRow(6).height = 25;

    const encabezados = [
      { col: 'B', value: 'ESTADO', width: 12, color: 'FFFFFF' },
      { col: 'C', value: 'NACIONALIDAD', width: 15, color: '66FFFF' },
      { col: 'D', value: 'SEXO', width: 8, color: '66FFFF' },
      { col: 'E', value: 'DNI', width: 12, color: 'FFFFFF' },
      { col: 'F', value: 'APELLIDO PATERNO', width: 18, color: 'FFFFFF' },
      { col: 'G', value: 'APELLIDO MATERNO', width: 18, color: 'FFFFFF' },
      { col: 'H', value: 'NOMBRES', width: 25, color: 'FFFFFF' },
      { col: 'I', value: 'CARGO U OCUPACION', width: 35, color: 'FFFFFF' },
      { col: 'J', value: 'FECHA DE NACIMIENTO', width: 16, color: 'FFFF00' },
      { col: 'K', value: 'ESTADO CIVIL', width: 15, color: 'FFFF00' },
      { col: 'L', value: 'AREA', width: 18, color: 'FFFF00' },
      { col: 'M', value: 'UBICACION', width: 20, color: 'FFFF00' },
      { col: 'N', value: 'TURNO', width: 12, color: 'FFFF00' },
      { col: 'O', value: 'FECHA DE INGRESO', width: 16, color: 'FFFF00' },
      { col: 'P', value: 'FECHA DE INGRESO A PLANILLA', width: 20, color: '66FFFF' },
      { col: 'Q', value: 'DIRECCION', width: 40, color: 'FFFFFF' },
      { col: 'R', value: 'MOVIL', width: 14, color: 'FFFFFF' },
      { col: 'S', value: 'F-16 FICHA REGISTRAL', width: 18, color: 'FFFFFF' },
      { col: 'T', value: 'DECL. JURADA DOMICILIO', width: 18, color: 'FFFFFF' },
      { col: 'U', value: 'COPIA DE DNI', width: 16, color: '92D050' },
      { col: 'V', value: 'COPIA DE BREVETE', width: 16, color: '92D050' },
      { col: 'W', value: 'FECHA DE VENCIMIENTO BREVETE', width: 18, color: '92D050' },
      { col: 'X', value: 'CARNET DE SANIDAD', width: 16, color: '66FFFF' },
      { col: 'Y', value: 'ANTE. POLICIALES FECHA DE EMISION', width: 16, color: 'A9D08E' },
      { col: 'Z', value: 'ANTE. PENALES FECHA DE EMISION', width: 16, color: 'A9D08E' },
      { col: 'AA', value: 'ANTE. JUDICIALES FECHA DE EMISION', width: 16, color: 'A9D08E' },
      { col: 'AB', value: 'CURRICULUM VITAE', width: 16, color: 'FFFFFF' },
      { col: 'AC', value: 'ALTA SUNAT', width: 12, color: 'FFFFFF' },
      { col: 'AD', value: 'DNI HIJOS', width: 12, color: 'FFFFFF' }
    ];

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

    worksheet.mergeCells('AE5:AE6');
    const certCell = worksheet.getCell('AE5');
    certCell.value = 'CERTIFICADOS';
    certCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFF' }
    };
    certCell.font = { bold: true, size: 10 };
    certCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    certCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn('AE').width = 25;

    worksheet.mergeCells('AF5:AF6');
    const anexoCell = worksheet.getCell('AF5');
    anexoCell.value = 'ANEXO II CONTRATO (SOLO CONDUCTORES)';
    anexoCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0000' }
    };
    anexoCell.font = { bold: true, size: 10, color: { argb: 'FFFFFF' } };
    anexoCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    anexoCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn('AF').width = 18;

    worksheet.mergeCells('AG5:AG6');
    const cargoPolCell = worksheet.getCell('AG5');
    cargoPolCell.value = 'CARGO DE POLITICA SALARIAL';
    cargoPolCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0000' }
    };
    cargoPolCell.font = { bold: true, size: 10, color: { argb: 'FFFFFF' } };
    cargoPolCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cargoPolCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn('AG').width = 25;

    worksheet.mergeCells('AH5:AH6');
    const tipoContratoCell = worksheet.getCell('AH5');
    tipoContratoCell.value = 'TIPO CONTRATO';
    tipoContratoCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFF00' }
    };
    tipoContratoCell.font = { bold: true, size: 10 };
    tipoContratoCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    tipoContratoCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn('AH').width = 16;

    const maxContratos = Math.max(...empleados.map(emp => {
      return Object.keys(emp).filter(key => key.startsWith('contrato_')).length;
    }), 17);

    const colInicioCont = 34;
    const colVencimiento = colInicioCont;
    const colUltimoContrato = colVencimiento + maxContratos;
    const colObservacion = colUltimoContrato + 1;
    const colFechaCeses = colObservacion + 1;
    const colSalariosInicio = colFechaCeses + 1;
    
    worksheet.mergeCells(`${this.getColumnLetter(colVencimiento)}5:${this.getColumnLetter(colObservacion)}5`);
    const fechasContratosCell = worksheet.getCell(`${this.getColumnLetter(colVencimiento)}5`);
    fechasContratosCell.value = 'FECHAS DE CONTRATOS';
    fechasContratosCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFF' }
    };
    fechasContratosCell.font = { bold: true, size: 10 };
    fechasContratosCell.alignment = { vertical: 'middle', horizontal: 'center' };
    fechasContratosCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };

    const vencContratoCell = worksheet.getCell(`${this.getColumnLetter(colVencimiento)}6`);
    vencContratoCell.value = 'VENCIMIENTO DE CONTRATO';
    vencContratoCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFF00' }
    };
    vencContratoCell.font = { bold: true, size: 10 };
    vencContratoCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    vencContratoCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(this.getColumnLetter(colVencimiento)).width = 18;

    let contratoCol = colVencimiento + 1;
    for (let i = 1; i <= maxContratos; i++) {
      const colLetter = this.getColumnLetter(contratoCol);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = `${i} CONTRATO`;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFC000' }
      };
      cell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(colLetter).width = 14;
      contratoCol++;
    }

    const obsCol = this.getColumnLetter(contratoCol);
    const obsCell = worksheet.getCell(`${obsCol}6`);
    obsCell.value = 'OBSERVACION';
    obsCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'F4B084' }
    };
    obsCell.font = { bold: true, size: 10 };
    obsCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    obsCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(obsCol).width = 30;

    const fechaCesesCol = this.getColumnLetter(colFechaCeses);
    worksheet.mergeCells(`${fechaCesesCol}5:${fechaCesesCol}6`);
    const fechaCesesCell = worksheet.getCell(`${fechaCesesCol}5`);
    fechaCesesCell.value = 'FECHA CESES';
    fechaCesesCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'F4B084' }
    };
    fechaCesesCell.font = { bold: true, size: 10};
    fechaCesesCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    fechaCesesCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(fechaCesesCol).width = 16;

    const salariosHeaders = [
      { label: 'REMUNERACION BASICO', color: 'C6E0B4', width: 18 },
      { label: 'ASIGNACION FAMILIAR', color: 'C6E0B4', width: 18 },
      { label: 'AFP', color: 'FFE699', width: 15 },
      { label: 'SCUI - SPP', color: 'FFE699', width: 15 },
      { label: 'Comision', color: 'FFE699', width: 12 },
      { label: 'F.I SPP', color: 'FFE699', width: 12 },
      { label: 'BANCO CUENTA DE HABERES', color: 'B4C7E7', width: 25 },
      { label: 'CUENTA DE HABERES', color: 'B4C7E7', width: 20 },
      { label: 'CCI CUENTA DE HABERES', color: 'B4C7E7', width: 22 },
      { label: 'BANCO CTS', color: 'F8CBAD', width: 20 },
      { label: 'CUENTA CTS', color: 'F8CBAD', width: 20 },
      { label: 'CCI CTS', color: 'F8CBAD', width: 22 }
    ];

    salariosHeaders.forEach((header, idx) => {
      const colLetter = this.getColumnLetter(colSalariosInicio + idx);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = header.label;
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
      worksheet.getColumn(colLetter).width = header.width;
    });

    empleados.forEach((empleado, index) => {
      const rowNumber = 7 + index;
      const row = worksheet.getRow(rowNumber);

      row.getCell('A').value = index + 1;
      row.getCell('A').alignment = { vertical: 'middle', horizontal: 'right' };
      
      row.getCell('B').value = empleado.estado || '';
      row.getCell('C').value = empleado.nacionalidad || '';
      row.getCell('D').value = empleado.sexo || '';
      row.getCell('E').value = empleado.dni || '';
      row.getCell('F').value = empleado.apellido_paterno || '';
      row.getCell('G').value = empleado.apellido_materno || '';
      row.getCell('H').value = empleado.nombres || '';
      row.getCell('I').value = empleado.cargo_ocupacion || '';
      row.getCell('J').value = empleado.fecha_nacimiento || '';
      row.getCell('K').value = empleado.estado_civil || '';
      row.getCell('L').value = empleado.area || '';
      row.getCell('M').value = empleado.ubicacion || '';
      row.getCell('N').value = empleado.turno || '';
      row.getCell('O').value = empleado.fecha_ingreso || '';
      row.getCell('P').value = empleado.fecha_ingreso_planilla || '';
      row.getCell('Q').value = empleado.direccion || '';
      row.getCell('R').value = empleado.movil || '';
      row.getCell('S').value = empleado.f_16_ficha_registral || '';
      row.getCell('T').value = empleado.decl_jurada_domicilio || '';
      row.getCell('U').value = empleado.copia_dni || '';
      row.getCell('V').value = empleado.copia_brevete || '';
      row.getCell('W').value = empleado.fecha_vencimiento_brevete || '';
      row.getCell('X').value = empleado.carnet_sanidad || '';
      row.getCell('Y').value = empleado.ante_policiales_fecha_emision || '';
      row.getCell('Z').value = empleado.ante_penales_fecha_emision || '';
      row.getCell('AA').value = empleado.ante_judiciales_fecha_emision || '';
      row.getCell('AB').value = empleado.curriculum_vitae || '';
      row.getCell('AC').value = empleado.alta_sunat || '';
      row.getCell('AD').value = empleado.dni_hijos || '';
      row.getCell('AE').value = empleado.certificados || '';
      row.getCell('AF').value = empleado.anexo_ii_contrato || '';
      row.getCell('AG').value = empleado.cargo_politica_salarial || '';
      row.getCell('AH').value = empleado.tipo_contrato || '';

      row.getCell(this.getColumnLetter(colVencimiento)).value = empleado.vencimiento_contrato || '';

      let currentContratoCol = colVencimiento + 1;
      for (let i = 1; i <= maxContratos; i++) {
        const colLetter = this.getColumnLetter(currentContratoCol);
        const contratoValue = empleado[`contrato_${i}` as keyof EmpleadoMatrizPersonal];
        row.getCell(colLetter).value = contratoValue || '';
        currentContratoCol++;
      }

      const obsColLetter = this.getColumnLetter(currentContratoCol);
      row.getCell(obsColLetter).value = empleado.observacion || '';

      const fechaCesesColLetter = this.getColumnLetter(colFechaCeses);
      row.getCell(fechaCesesColLetter).value = empleado.fecha_ceses || '';

      let currentSalarioCol = colSalariosInicio;
      row.getCell(this.getColumnLetter(currentSalarioCol)).value = empleado.remuneracion_basico || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 1)).value = empleado.asignacion_familiar || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 2)).value = empleado.afp || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 3)).value = empleado.scui_spp || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 4)).value = empleado.comision || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 5)).value = empleado.fi_spp || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 6)).value = empleado.banco_cuenta_haberes || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 7)).value = empleado.cuenta_haberes || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 8)).value = empleado.cci_cuenta_haberes || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 9)).value = empleado.banco_cts || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 10)).value = empleado.cuenta_cts || '';
      row.getCell(this.getColumnLetter(currentSalarioCol + 11)).value = empleado.cci_cts || '';

      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        if (colNumber > 1) {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        }
      });

      row.height = 18;
    });

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 6 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  static async generarPlantillaOperativos(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Plantilla Operativos');

    worksheet.mergeCells('B3:BZ3');
    const tituloCell = worksheet.getCell('B3');
    tituloCell.value = 'PLANTILLA PARA INSERCION MASIVA - PERSONAL OPERATIVO';
    tituloCell.font = { size: 16, bold: true };
    tituloCell.alignment = { vertical: 'middle', horizontal: 'center' };

    worksheet.getRow(3).height = 30;
    worksheet.getRow(4).height = 5;
    worksheet.getRow(5).height = 25;
    worksheet.getRow(6).height = 25;

    const encabezados = [
      { col: 'B', value: 'ESTADO', width: 12, color: 'FF0000', requerido: true },
      { col: 'C', value: 'NACIONALIDAD', width: 15, color: 'FF0000', requerido: true },
      { col: 'D', value: 'SEXO', width: 8, color: '66FFFF', requerido: false },
      { col: 'E', value: 'DNI', width: 12, color: 'FF0000', requerido: true },
      { col: 'F', value: 'APELLIDO PATERNO', width: 18, color: 'FF0000', requerido: true },
      { col: 'G', value: 'APELLIDO MATERNO', width: 18, color: 'FF0000', requerido: true },
      { col: 'H', value: 'NOMBRES', width: 25, color: 'FF0000', requerido: true },
      { col: 'I', value: 'CARGO U OCUPACION', width: 35, color: 'FFFFFF', requerido: false },
      { col: 'J', value: 'FECHA DE NACIMIENTO', width: 16, color: 'FFFF00', requerido: false },
      { col: 'K', value: 'ESTADO CIVIL', width: 15, color: 'FFFF00', requerido: false },
      { col: 'L', value: 'AREA', width: 18, color: 'FFFF00', requerido: false },
      { col: 'M', value: 'UBICACION', width: 20, color: 'FFFF00', requerido: false },
      { col: 'N', value: 'TURNO', width: 12, color: 'FFFF00', requerido: false },
      { col: 'O', value: 'FECHA DE INGRESO', width: 16, color: 'FFFF00', requerido: false },
      { col: 'P', value: 'FECHA DE INGRESO A PLANILLA', width: 20, color: '66FFFF', requerido: false },
      { col: 'Q', value: 'DIRECCION', width: 40, color: 'FFFFFF', requerido: false },
      { col: 'R', value: 'MOVIL', width: 14, color: 'FFFFFF', requerido: false },
      { col: 'S', value: 'F-16 FICHA REGISTRAL', width: 18, color: 'FFFFFF', requerido: false },
      { col: 'T', value: 'DECL. JURADA DOMICILIO', width: 18, color: 'FFFFFF', requerido: false },
      { col: 'U', value: 'COPIA DE DNI', width: 16, color: '92D050', requerido: false },
      { col: 'V', value: 'COPIA DE BREVETE', width: 16, color: '92D050', requerido: false },
      { col: 'W', value: 'FECHA DE VENCIMIENTO BREVETE', width: 18, color: '92D050', requerido: false },
      { col: 'X', value: 'CARNET DE SANIDAD', width: 16, color: '66FFFF', requerido: false },
      { col: 'Y', value: 'ANTE. POLICIALES FECHA DE EMISION', width: 16, color: 'A9D08E', requerido: false },
      { col: 'Z', value: 'ANTE. PENALES FECHA DE EMISION', width: 16, color: 'A9D08E', requerido: false },
      { col: 'AA', value: 'ANTE. JUDICIALES FECHA DE EMISION', width: 16, color: 'A9D08E', requerido: false },
      { col: 'AB', value: 'CURRICULUM VITAE', width: 16, color: 'FFFFFF', requerido: false },
      { col: 'AC', value: 'ALTA SUNAT', width: 12, color: 'FFFFFF', requerido: false },
      { col: 'AD', value: 'DNI HIJOS', width: 12, color: 'FFFFFF', requerido: false },
      { col: 'AE', value: 'CERTIFICADOS', width: 25, color: 'FFFFFF', requerido: false },
      { col: 'AF', value: 'ANEXO II CONTRATO (SOLO CONDUCTORES)', width: 18, color: 'FF0000', requerido: false },
      { col: 'AG', value: 'CARGO DE POLITICA SALARIAL', width: 25, color: 'FF0000', requerido: false },
      { col: 'AH', value: 'TIPO CONTRATO', width: 16, color: 'FFFF00', requerido: false }
    ];

    encabezados.forEach(header => {
      const cell = worksheet.getCell(`${header.col}6`);
      cell.value = header.value;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: header.color }
      };
      cell.font = { 
        bold: true, 
        size: 10,
        color: { argb: header.color === 'FF0000' ? 'FFFFFF' : '000000' }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(header.col).width = header.width;
    });

    const maxContratos = 17;
    const colInicioCont = 34;
    const colVencimiento = colInicioCont;
    const colUltimoContrato = colVencimiento + maxContratos;
    const colObservacion = colUltimoContrato + 1;
    const colHijosInicio = colObservacion + 1;
    const colSalariosInicio = colHijosInicio + 4;
    
    worksheet.mergeCells(`${this.getColumnLetter(colVencimiento)}5:${this.getColumnLetter(colObservacion)}5`);
    const fechasContratosCell = worksheet.getCell(`${this.getColumnLetter(colVencimiento)}5`);
    fechasContratosCell.value = 'FECHAS DE CONTRATOS';
    fechasContratosCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFF' }
    };
    fechasContratosCell.font = { bold: true, size: 10 };
    fechasContratosCell.alignment = { vertical: 'middle', horizontal: 'center' };
    fechasContratosCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };

    const vencContratoCell = worksheet.getCell(`${this.getColumnLetter(colVencimiento)}6`);
    vencContratoCell.value = 'VENCIMIENTO DE CONTRATO';
    vencContratoCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFF00' }
    };
    vencContratoCell.font = { bold: true, size: 10 };
    vencContratoCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    vencContratoCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(this.getColumnLetter(colVencimiento)).width = 18;

    let contratoCol = colVencimiento + 1;
    for (let i = 1; i <= maxContratos; i++) {
      const colLetter = this.getColumnLetter(contratoCol);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = `${i} CONTRATO`;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFC000' }
      };
      cell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(colLetter).width = 14;
      contratoCol++;
    }

    const obsCol = this.getColumnLetter(contratoCol);
    const obsCell = worksheet.getCell(`${obsCol}6`);
    obsCell.value = 'OBSERVACION';
    obsCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFC000' }
    };
    obsCell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
    obsCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    obsCell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    worksheet.getColumn(obsCol).width = 30;

    const hijosHeaders = [
      { label: '0-3', color: 'FFC000' },
      { label: '3-6', color: 'FFC000' },
      { label: '6-9', color: 'FFC000' },
      { label: '9-12', color: 'FFC000' }
    ];

    hijosHeaders.forEach((header, idx) => {
      const colLetter = this.getColumnLetter(colHijosInicio + idx);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = header.label;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: header.color }
      };
      cell.font = { bold: true, size: 10, color: { argb: '0070C0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
      worksheet.getColumn(colLetter).width = 8;
    });

    const salariosHeaders = [
      { label: 'REMUNERACION BASICO', color: 'C6E0B4', width: 18 },
      { label: 'ASIGNACION FAMILIAR', color: 'C6E0B4', width: 18 },
      { label: 'AFP', color: 'FFE699', width: 15 },
      { label: 'SCUI - SPP', color: 'FFE699', width: 15 },
      { label: 'Comision', color: 'FFE699', width: 12 },
      { label: 'F.I SPP', color: 'FFE699', width: 12 },
      { label: 'BANCO CUENTA DE HABERES', color: 'B4C7E7', width: 25 },
      { label: 'CUENTA DE HABERES', color: 'B4C7E7', width: 20 },
      { label: 'CCI CUENTA DE HABERES', color: 'B4C7E7', width: 22 },
      { label: 'BANCO CTS', color: 'F8CBAD', width: 20 },
      { label: 'CUENTA CTS', color: 'F8CBAD', width: 20 },
      { label: 'CCI CTS', color: 'F8CBAD', width: 22 }
    ];

    salariosHeaders.forEach((header, idx) => {
      const colLetter = this.getColumnLetter(colSalariosInicio + idx);
      const cell = worksheet.getCell(`${colLetter}6`);
      cell.value = header.label;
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
      worksheet.getColumn(colLetter).width = header.width;
    });

    const instruccionesRow = worksheet.getRow(4);
    const instruccionesCell = instruccionesRow.getCell('B');
    instruccionesCell.value = 'CAMPOS EN ROJO SON OBLIGATORIOS';
    instruccionesCell.font = { size: 11, bold: true, color: { argb: 'FF0000' } };
    instruccionesCell.alignment = { vertical: 'middle', horizontal: 'left' };

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 6 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  static async generarPlantillaAdministrativos(): Promise<Buffer> {
    return await this.generarPlantillaOperativos();
  }
}
