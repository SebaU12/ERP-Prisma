import ExcelJS from 'exceljs';
import type { EmpleadoMatrizPersonal } from '../types/empleado.types';

export class ExcelGeneratorService {
  
  private static aplicarEstiloEncabezado(worksheet: ExcelJS.Worksheet, row: ExcelJS.Row): void {
    row.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '4472C4' }
      };
      cell.font = {
        color: { argb: 'FFFFFF' },
        bold: true,
        size: 11
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true
      };
      cell.border = {
        top: { style: 'thin', color: { argb: '000000' } },
        left: { style: 'thin', color: { argb: '000000' } },
        bottom: { style: 'thin', color: { argb: '000000' } },
        right: { style: 'thin', color: { argb: '000000' } }
      };
    });
    row.height = 30;
  }

  private static aplicarEstiloCelda(cell: ExcelJS.Cell, esAlternado: boolean = false): void {
    cell.border = {
      top: { style: 'thin', color: { argb: 'D0D0D0' } },
      left: { style: 'thin', color: { argb: 'D0D0D0' } },
      bottom: { style: 'thin', color: { argb: 'D0D0D0' } },
      right: { style: 'thin', color: { argb: 'D0D0D0' } }
    };
    
    if (esAlternado) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'F2F2F2' }
      };
    }
    
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'left'
    };
  }

  static async generarMatrizOperativos(empleados: EmpleadoMatrizPersonal[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Matriz Personal Operativos');

    const columnas = [
      { header: 'ESTADO', key: 'estado', width: 12 },
      { header: 'NACIONALIDAD', key: 'nacionalidad', width: 15 },
      { header: 'SEXO', key: 'sexo', width: 8 },
      { header: 'DNI', key: 'dni', width: 12 },
      { header: 'APELLIDO PATERNO', key: 'apellido_paterno', width: 18 },
      { header: 'APELLIDO MATERNO', key: 'apellido_materno', width: 18 },
      { header: 'NOMBRES', key: 'nombres', width: 25 },
      { header: 'CARGO/OCUPACION', key: 'cargo_ocupacion', width: 30 },
      { header: 'FECHA NACIMIENTO', key: 'fecha_nacimiento', width: 16 },
      { header: 'ESTADO CIVIL', key: 'estado_civil', width: 15 },
      { header: 'AREA', key: 'area', width: 18 },
      { header: 'UBICACION', key: 'ubicacion', width: 20 },
      { header: 'TURNO', key: 'turno', width: 12 },
      { header: 'FECHA INGRESO', key: 'fecha_ingreso', width: 16 },
      { header: 'FECHA INGRESO PLANILLA', key: 'fecha_ingreso_planilla', width: 20 },
      { header: 'DIRECCION', key: 'direccion', width: 35 },
      { header: 'MOVIL', key: 'movil', width: 14 },
      { header: 'F-16 FICHA REGISTRAL', key: 'f_16_ficha_registral', width: 18 },
      { header: 'DECL. JURADA DOMICILIO', key: 'decl_jurada_domicilio', width: 20 },
      { header: 'COPIA DNI', key: 'copia_dni', width: 14 },
      { header: 'COPIA BREVETE', key: 'copia_brevete', width: 14 },
      { header: 'FECHA VENC. BREVETE', key: 'fecha_vencimiento_brevete', width: 18 },
      { header: 'CARNET SANIDAD', key: 'carnet_sanidad', width: 16 },
      { header: 'ANTEC. POLICIALES', key: 'ante_policiales_fecha_emision', width: 16 },
      { header: 'ANTEC. PENALES', key: 'ante_penales_fecha_emision', width: 16 },
      { header: 'ANTEC. JUDICIALES', key: 'ante_judiciales_fecha_emision', width: 16 },
      { header: 'CURRICULUM VITAE', key: 'curriculum_vitae', width: 16 },
      { header: 'ALTA SUNAT', key: 'alta_sunat', width: 12 },
      { header: 'DNI HIJOS', key: 'dni_hijos', width: 12 },
      { header: 'CERTIFICADOS', key: 'certificados', width: 25 },
      { header: 'ANEXO II CONTRATO', key: 'anexo_ii_contrato', width: 16 },
      { header: 'CARGO POL. SALARIAL', key: 'cargo_politica_salarial', width: 25 },
      { header: 'TIPO CONTRATO', key: 'tipo_contrato', width: 16 },
      { header: 'VENCIMIENTO CONTRATO', key: 'vencimiento_contrato', width: 18 }
    ];

    const maxContratos = Math.max(...empleados.map(emp => {
      return Object.keys(emp).filter(key => key.startsWith('contrato_')).length;
    }), 0);

    for (let i = 1; i <= maxContratos; i++) {
      columnas.push({
        header: `CONTRATO ${i}`,
        key: `contrato_${i}`,
        width: 14
      });
    }

    columnas.push({ header: 'OBSERVACION', key: 'observacion', width: 30 });
    columnas.push({ header: '0-3', key: '0_3', width: 8 });
    columnas.push({ header: '3-6', key: '3_6', width: 8 });
    columnas.push({ header: '6-9', key: '6_9', width: 8 });
    columnas.push({ header: '9-12', key: '9_12', width: 8 });

    worksheet.columns = columnas;

    const headerRow = worksheet.getRow(1);
    this.aplicarEstiloEncabezado(worksheet, headerRow);

    empleados.forEach((empleado, index) => {
      const rowData: any = {
        estado: empleado.estado || '',
        nacionalidad: empleado.nacionalidad || '',
        sexo: empleado.sexo || '',
        dni: empleado.dni || '',
        apellido_paterno: empleado.apellido_paterno || '',
        apellido_materno: empleado.apellido_materno || '',
        nombres: empleado.nombres || '',
        cargo_ocupacion: empleado.cargo_ocupacion || '',
        fecha_nacimiento: empleado.fecha_nacimiento || '',
        estado_civil: empleado.estado_civil || '',
        area: empleado.area || '',
        ubicacion: empleado.ubicacion || '',
        turno: empleado.turno || '',
        fecha_ingreso: empleado.fecha_ingreso || '',
        fecha_ingreso_planilla: empleado.fecha_ingreso_planilla || '',
        direccion: empleado.direccion || '',
        movil: empleado.movil || '',
        f_16_ficha_registral: empleado.f_16_ficha_registral || '',
        decl_jurada_domicilio: empleado.decl_jurada_domicilio || '',
        copia_dni: empleado.copia_dni || '',
        copia_brevete: empleado.copia_brevete || '',
        fecha_vencimiento_brevete: empleado.fecha_vencimiento_brevete || '',
        carnet_sanidad: empleado.carnet_sanidad || '',
        ante_policiales_fecha_emision: empleado.ante_policiales_fecha_emision || '',
        ante_penales_fecha_emision: empleado.ante_penales_fecha_emision || '',
        ante_judiciales_fecha_emision: empleado.ante_judiciales_fecha_emision || '',
        curriculum_vitae: empleado.curriculum_vitae || '',
        alta_sunat: empleado.alta_sunat || '',
        dni_hijos: empleado.dni_hijos || '',
        certificados: empleado.certificados || '',
        anexo_ii_contrato: empleado.anexo_ii_contrato || '',
        cargo_politica_salarial: empleado.cargo_politica_salarial || '',
        tipo_contrato: empleado.tipo_contrato || '',
        vencimiento_contrato: empleado.vencimiento_contrato || ''
      };

      for (let i = 1; i <= maxContratos; i++) {
        rowData[`contrato_${i}`] = empleado[`contrato_${i}`] || '';
      }

      rowData.observacion = empleado.observacion || '';
      rowData['0_3'] = empleado['0_3'] || 0;
      rowData['3_6'] = empleado['3_6'] || 0;
      rowData['6_9'] = empleado['6_9'] || 0;
      rowData['9_12'] = empleado['9_12'] || 0;

      const row = worksheet.addRow(rowData);
      const esAlternado = index % 2 === 1;
      
      row.eachCell((cell) => {
        this.aplicarEstiloCelda(cell, esAlternado);
      });
      
      row.height = 20;
    });

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  static async generarMatrizAdministrativos(empleados: EmpleadoMatrizPersonal[]): Promise<Buffer> {
    return await this.generarMatrizOperativos(empleados);
  }

  static async generarMatrizCesados(empleados: EmpleadoMatrizPersonal[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Matriz Personal Cesados');

    const columnas = [
      { header: 'ESTADO', key: 'estado', width: 12 },
      { header: 'NACIONALIDAD', key: 'nacionalidad', width: 15 },
      { header: 'SEXO', key: 'sexo', width: 8 },
      { header: 'DNI', key: 'dni', width: 12 },
      { header: 'APELLIDO PATERNO', key: 'apellido_paterno', width: 18 },
      { header: 'APELLIDO MATERNO', key: 'apellido_materno', width: 18 },
      { header: 'NOMBRES', key: 'nombres', width: 25 },
      { header: 'CARGO/OCUPACION', key: 'cargo_ocupacion', width: 30 },
      { header: 'FECHA NACIMIENTO', key: 'fecha_nacimiento', width: 16 },
      { header: 'ESTADO CIVIL', key: 'estado_civil', width: 15 },
      { header: 'AREA', key: 'area', width: 18 },
      { header: 'UBICACION', key: 'ubicacion', width: 20 },
      { header: 'TURNO', key: 'turno', width: 12 },
      { header: 'FECHA INGRESO', key: 'fecha_ingreso', width: 16 },
      { header: 'FECHA INGRESO PLANILLA', key: 'fecha_ingreso_planilla', width: 20 },
      { header: 'DIRECCION', key: 'direccion', width: 35 },
      { header: 'MOVIL', key: 'movil', width: 14 },
      { header: 'F-16 FICHA REGISTRAL', key: 'f_16_ficha_registral', width: 18 },
      { header: 'DECL. JURADA DOMICILIO', key: 'decl_jurada_domicilio', width: 20 },
      { header: 'COPIA DNI', key: 'copia_dni', width: 14 },
      { header: 'COPIA BREVETE', key: 'copia_brevete', width: 14 },
      { header: 'FECHA VENC. BREVETE', key: 'fecha_vencimiento_brevete', width: 18 },
      { header: 'CARNET SANIDAD', key: 'carnet_sanidad', width: 16 },
      { header: 'ANTEC. POLICIALES', key: 'ante_policiales_fecha_emision', width: 16 },
      { header: 'ANTEC. PENALES', key: 'ante_penales_fecha_emision', width: 16 },
      { header: 'ANTEC. JUDICIALES', key: 'ante_judiciales_fecha_emision', width: 16 },
      { header: 'CURRICULUM VITAE', key: 'curriculum_vitae', width: 16 },
      { header: 'ALTA SUNAT', key: 'alta_sunat', width: 12 },
      { header: 'DNI HIJOS', key: 'dni_hijos', width: 12 },
      { header: 'CERTIFICADOS', key: 'certificados', width: 25 },
      { header: 'ANEXO II CONTRATO', key: 'anexo_ii_contrato', width: 16 },
      { header: 'CARGO POL. SALARIAL', key: 'cargo_politica_salarial', width: 25 },
      { header: 'TIPO CONTRATO', key: 'tipo_contrato', width: 16 },
      { header: 'VENCIMIENTO CONTRATO', key: 'vencimiento_contrato', width: 18 }
    ];

    const maxContratos = Math.max(...empleados.map(emp => {
      return Object.keys(emp).filter(key => key.startsWith('contrato_')).length;
    }), 0);

    for (let i = 1; i <= maxContratos; i++) {
      columnas.push({
        header: `CONTRATO ${i}`,
        key: `contrato_${i}`,
        width: 14
      });
    }

    columnas.push({ header: 'OBSERVACION', key: 'observacion', width: 30 });
    columnas.push({ header: 'FECHA CESES', key: 'fecha_ceses', width: 16 });

    worksheet.columns = columnas;

    const headerRow = worksheet.getRow(1);
    this.aplicarEstiloEncabezado(worksheet, headerRow);

    empleados.forEach((empleado, index) => {
      const rowData: any = {
        estado: empleado.estado || '',
        nacionalidad: empleado.nacionalidad || '',
        sexo: empleado.sexo || '',
        dni: empleado.dni || '',
        apellido_paterno: empleado.apellido_paterno || '',
        apellido_materno: empleado.apellido_materno || '',
        nombres: empleado.nombres || '',
        cargo_ocupacion: empleado.cargo_ocupacion || '',
        fecha_nacimiento: empleado.fecha_nacimiento || '',
        estado_civil: empleado.estado_civil || '',
        area: empleado.area || '',
        ubicacion: empleado.ubicacion || '',
        turno: empleado.turno || '',
        fecha_ingreso: empleado.fecha_ingreso || '',
        fecha_ingreso_planilla: empleado.fecha_ingreso_planilla || '',
        direccion: empleado.direccion || '',
        movil: empleado.movil || '',
        f_16_ficha_registral: empleado.f_16_ficha_registral || '',
        decl_jurada_domicilio: empleado.decl_jurada_domicilio || '',
        copia_dni: empleado.copia_dni || '',
        copia_brevete: empleado.copia_brevete || '',
        fecha_vencimiento_brevete: empleado.fecha_vencimiento_brevete || '',
        carnet_sanidad: empleado.carnet_sanidad || '',
        ante_policiales_fecha_emision: empleado.ante_policiales_fecha_emision || '',
        ante_penales_fecha_emision: empleado.ante_penales_fecha_emision || '',
        ante_judiciales_fecha_emision: empleado.ante_judiciales_fecha_emision || '',
        curriculum_vitae: empleado.curriculum_vitae || '',
        alta_sunat: empleado.alta_sunat || '',
        dni_hijos: empleado.dni_hijos || '',
        certificados: empleado.certificados || '',
        anexo_ii_contrato: empleado.anexo_ii_contrato || '',
        cargo_politica_salarial: empleado.cargo_politica_salarial || '',
        tipo_contrato: empleado.tipo_contrato || '',
        vencimiento_contrato: empleado.vencimiento_contrato || ''
      };

      for (let i = 1; i <= maxContratos; i++) {
        rowData[`contrato_${i}`] = empleado[`contrato_${i}`] || '';
      }

      rowData.observacion = empleado.observacion || '';
      rowData.fecha_ceses = empleado.fecha_ceses || '';

      const row = worksheet.addRow(rowData);
      const esAlternado = index % 2 === 1;
      
      row.eachCell((cell) => {
        this.aplicarEstiloCelda(cell, esAlternado);
      });
      
      row.height = 20;
    });

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
