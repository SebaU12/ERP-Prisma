import { Request, Response } from 'express';
import { EmpleadoService } from '../services/empleado.service';
import { ExcelGeneratorService } from '../services/excelGenerator.service';
import { ExcelCreationProcessorService } from '../services/excelCreationProcessor.service';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type {
  MatrizPersonalResponse,
  EmpleadoMatrizPersonal,
  ResumenActualizacionMasiva,
  ResultadoActualizacionIndividual,
  CreacionEmpleadoRequest,
  ResultadoCreacionEmpleado,
  ResultadoCeseEmpleado,
  ResultadoReintegroEmpleado,
  HistorialLaboralResponse,
  ResumenCreacionMasiva,
  ReintegroEmpleadoRequest,
} from '../types/empleado.types';

export class EmpleadoController {
  
  static async obtenerMatrizPersonal(req: Request, res: Response): Promise<void> {
    try {
      const tipoParam = req.query.tipo as string | undefined;
      
      let matrizData: MatrizPersonalResponse;
      
      if (tipoParam) {
        const tiposValidos = ['OPERATIVO', 'ADMINISTRATIVO', 'CESADO'];
        const tipoUpper = tipoParam.toUpperCase();
        
        if (!tiposValidos.includes(tipoUpper)) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: `Tipo de empleado invalido. Valores permitidos: ${tiposValidos.join(', ')}`,
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo(tipoUpper);
      } else {
        matrizData = await EmpleadoService.obtenerMatrizPersonal();
      }
      
      const tipoTexto = tipoParam ? ` de tipo ${tipoParam.toUpperCase()}` : '';
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Matriz personal${tipoTexto} obtenida exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerMatrizPersonal:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al obtener matriz personal',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerMatrizPersonalOperativos(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo('OPERATIVO');
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Matriz personal de empleados OPERATIVOS obtenida exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerMatrizPersonalOperativos:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados operativos',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerMatrizPersonalAdministrativos(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo('ADMINISTRATIVO');
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Matriz personal de empleados ADMINISTRATIVOS obtenida exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerMatrizPersonalAdministrativos:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados administrativos',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerMatrizPersonalCesados(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo('CESADO');
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Matriz personal de empleados CESADOS obtenida exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerMatrizPersonalCesados:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados cesados',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerTiposEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const tipos = await EmpleadoService.obtenerTiposEmpleado();
      
      const response: ApiResponse<typeof tipos> = {
        success: true,
        message: `${tipos.length} tipos de empleado encontrados`,
        data: tipos,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerTiposEmpleado:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener tipos de empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerEmpleadoPorId(req: Request, res: Response): Promise<void> {
    try {
      const idParam = req.params.id ?? '';
      
      if (!idParam) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de empleado es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const empleadoId = parseInt(idParam, 10);

      if (isNaN(empleadoId)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de empleado invalido. Debe ser un numero.',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const empleado = await EmpleadoService.obtenerEmpleadoPorId(empleadoId);

      if (!empleado) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `No se encontro empleado con ID ${empleadoId}`,
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<EmpleadoMatrizPersonal> = {
        success: true,
        message: 'Datos del empleado obtenidos exitosamente',
        data: empleado,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadoPorId:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerEmpleadosActivos(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerEmpleadosActivos();
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Empleados activos obtenidos exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadosActivos:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados activos',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerEmpleadosPorArea(req: Request, res: Response): Promise<void> {
    try {
      const areaParam = req.query.area;

      if (!areaParam || typeof areaParam !== 'string') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Parametro "area" es requerido y debe ser una cadena de texto',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const matrizData = await EmpleadoService.obtenerEmpleadosPorArea(areaParam);
      
      const response: ApiResponse<MatrizPersonalResponse> = {
        success: true,
        message: `Empleados del area "${areaParam}" obtenidos exitosamente. ${matrizData.totalEmpleados} empleados encontrados.`,
        data: matrizData,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerEmpleadosPorArea:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener empleados por area',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerResumenMatrizPersonal(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonal();
      
      const empleados = matrizData.empleados;
      const totalEmpleados = empleados.length;
      
      const porArea: Record<string, number> = {};
      const porSexo: Record<string, number> = {};
      const porEstadoCivil: Record<string, number> = {};

      empleados.forEach(emp => {
        const area = emp.area || 'Sin area';
        porArea[area] = (porArea[area] || 0) + 1;
        
        const sexo = emp.sexo === 'M' ? 'Masculino' : emp.sexo === 'F' ? 'Femenino' : 'No especificado';
        porSexo[sexo] = (porSexo[sexo] || 0) + 1;
        
        const estado = emp.estado_civil || 'No especificado';
        porEstadoCivil[estado] = (porEstadoCivil[estado] || 0) + 1;
      });

      const conHijos = empleados.filter(emp => {
        const hijos_0_3 = typeof emp['0_3'] === 'number' ? emp['0_3'] : 0;
        const hijos_3_6 = typeof emp['3_6'] === 'number' ? emp['3_6'] : 0;
        const hijos_6_9 = typeof emp['6_9'] === 'number' ? emp['6_9'] : 0;
        const hijos_9_12 = typeof emp['9_12'] === 'number' ? emp['9_12'] : 0;
        return (hijos_0_3 + hijos_3_6 + hijos_6_9 + hijos_9_12) > 0;
      }).length;

      const resumen = {
        totalEmpleados,
        maxContratos: matrizData.maxContratos,
        distribuciones: {
          porArea,
          porSexo,
          porEstadoCivil
        },
        estadisticas: {
          empleadosConHijos: conHijos,
          porcentajeConHijos: totalEmpleados > 0 ? Math.round((conHijos / totalEmpleados) * 100) : 0,
          promedioContratosActivosPorEmpleado: totalEmpleados > 0 ? 
            Math.round((empleados.reduce((sum, emp) => {
              const contratos = Object.keys(emp).filter(key => key.includes('contrato_') && emp[key] !== null && emp[key] !== '');
              return sum + contratos.length;
            }, 0) / totalEmpleados) * 100) / 100 : 0
        }
      };

      const response: ApiResponse<typeof resumen> = {
        success: true,
        message: 'Resumen de matriz personal obtenido exitosamente',
        data: resumen,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerResumenMatrizPersonal:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener resumen de matriz personal',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async descargarMatrizExcel(req: Request, res: Response): Promise<void> {
    try {
      const tipoParam = req.query.tipo as string | undefined;
      
      let matrizData: MatrizPersonalResponse;
      let nombreArchivo: string;
      let buffer: Buffer;
      
      if (tipoParam) {
        const tiposValidos = ['OPERATIVO', 'ADMINISTRATIVO', 'CESADO'];
        const tipoUpper = tipoParam.toUpperCase();
        
        if (!tiposValidos.includes(tipoUpper)) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: `Tipo de empleado invalido. Valores permitidos: ${tiposValidos.join(', ')}`,
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo(tipoUpper);
        
        switch (tipoUpper) {
          case 'OPERATIVO':
            buffer = await ExcelGeneratorService.generarMatrizOperativos(matrizData.empleados);
            nombreArchivo = 'Matriz_Personal_Operativos.xlsx';
            break;
          case 'ADMINISTRATIVO':
            buffer = await ExcelGeneratorService.generarMatrizAdministrativos(matrizData.empleados);
            nombreArchivo = 'Matriz_Personal_Administrativos.xlsx';
            break;
          case 'CESADO':
            buffer = await ExcelGeneratorService.generarMatrizCesados(matrizData.empleados);
            nombreArchivo = 'Matriz_Personal_Cesados.xlsx';
            break;
          default:
            throw new Error('Tipo no soportado');
        }
      } else {
        matrizData = await EmpleadoService.obtenerMatrizPersonal();
        buffer = await ExcelGeneratorService.generarMatrizOperativos(matrizData.empleados);
        nombreArchivo = 'Matriz_Personal_Completa.xlsx';
      }
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      res.setHeader('Content-Length', buffer.length.toString());
      
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarMatrizExcel:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al generar archivo Excel',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async descargarMatrizOperativosExcel(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo('OPERATIVO');
      const buffer = await ExcelGeneratorService.generarMatrizOperativos(matrizData.empleados);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="Matriz_Personal_Operativos.xlsx"');
      res.setHeader('Content-Length', buffer.length.toString());
      
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarMatrizOperativosExcel:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al generar archivo Excel de operativos',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async descargarMatrizAdministrativosExcel(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo('ADMINISTRATIVO');
      const buffer = await ExcelGeneratorService.generarMatrizAdministrativos(matrizData.empleados);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="Matriz_Personal_Administrativos.xlsx"');
      res.setHeader('Content-Length', buffer.length.toString());
      
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarMatrizAdministrativosExcel:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al generar archivo Excel de administrativos',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async descargarMatrizCesadosExcel(req: Request, res: Response): Promise<void> {
    try {
      const matrizData = await EmpleadoService.obtenerMatrizPersonalPorTipo('CESADO');
      const buffer = await ExcelGeneratorService.generarMatrizCesados(matrizData.empleados);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="Matriz_Personal_Cesados.xlsx"');
      res.setHeader('Content-Length', buffer.length.toString());
      
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarMatrizCesadosExcel:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al generar archivo Excel de cesados',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async actualizarMatrizDesdeExcel(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se proporciono archivo Excel',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const tipoParam = req.query.tipo as string | undefined;
      
      if (!tipoParam) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "tipo" es requerido. Valores permitidos: OPERATIVO, ADMINISTRATIVO, CESADO',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const tiposValidos = ['OPERATIVO', 'ADMINISTRATIVO', 'CESADO'];
      const tipoUpper = tipoParam.toUpperCase();
      
      if (!tiposValidos.includes(tipoUpper)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `Tipo de empleado invalido. Valores permitidos: ${tiposValidos.join(', ')}`,
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Procesando actualizacion masiva de empleados tipo: ${tipoUpper}`);
      console.log(`Archivo recibido: ${req.file.originalname} (${req.file.size} bytes)`);

      const { ExcelUpdateProcessorService } = await import('../services/excelUpdateProcessor.service');
      
      const resultadoProcesamiento = await ExcelUpdateProcessorService.procesarExcelActualizacion(
        req.file.buffer,
        tipoUpper as 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
      );

      if (!resultadoProcesamiento.success || resultadoProcesamiento.empleados.length === 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se pudieron procesar empleados del archivo Excel',
          error: resultadoProcesamiento.errores,
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Excel procesado: ${resultadoProcesamiento.filasValidas} empleados validos de ${resultadoProcesamiento.totalFilas} filas`);

      const resumenActualizacion = await EmpleadoService.actualizarEmpleadosDesdeExcel(
        resultadoProcesamiento.empleados,
        tipoUpper as 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
      );

      const response: ApiResponse<ResumenActualizacionMasiva> = {
        success: true,
        message: `Actualizacion completada: ${resumenActualizacion.exitosos} empleados actualizados, ${resumenActualizacion.sin_cambios} sin cambios, ${resumenActualizacion.con_errores} con errores`,
        data: {
          ...resumenActualizacion,
          detalles: resumenActualizacion.detalles.filter(
            (detalle) => detalle.cambios.length > 0 || detalle.errores.length > 0
          ),
        },
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en actualizarMatrizDesdeExcel:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al actualizar empleados',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async actualizarEmpleadoIndividual(req: Request, res: Response): Promise<void> {
    try {
      const dniParam = req.params.dni;
      
      if (!dniParam || typeof dniParam !== 'string' || dniParam.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "dni" es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const dni = dniParam.trim();

      if (!/^\d{7,9}$/.test(dni)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El DNI debe tener 7 u 8 digitos numericos',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const datosActualizacion = req.body;

      if (!datosActualizacion || Object.keys(datosActualizacion).length === 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Debe proporcionar al menos un campo para actualizar',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Actualizando empleado con DNI: ${dni}`);
      console.log(`Campos a actualizar:`, Object.keys(datosActualizacion));

      const resultado = await EmpleadoService.actualizarEmpleadoPorDni(dni, datosActualizacion);

      if (!resultado.actualizado) {
        const statusCode = resultado.errores.includes('Empleado no encontrado en la base de datos') ? 404 : 400;
        
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: resultado.errores?.[0] ?? 'No se pudo actualizar el empleado',
          error: resultado.errores,
          timestamp: new Date().toISOString()
        };

        res.status(statusCode).json(errorResponse);
        return;
      }

      const response: ApiResponse<ResultadoActualizacionIndividual> = {
        success: true,
        message: resultado.cambios.length > 0 
          ? `Empleado actualizado exitosamente: ${resultado.cambios.length} cambios aplicados`
          : 'No se detectaron cambios en los datos del empleado',
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en actualizarEmpleadoIndividual:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al actualizar empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async crearEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const datosEmpleado = req.body as CreacionEmpleadoRequest;

      if (!datosEmpleado || Object.keys(datosEmpleado).length === 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Debe proporcionar los datos del empleado',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const camposRequeridos = ['dni', 'estado', 'nacionalidad', 'apellido_paterno', 'nombres'];
      const camposFaltantes: string[] = [];

      for (const campo of camposRequeridos) {
        if (!datosEmpleado[campo] || String(datosEmpleado[campo]).trim() === '') {
          camposFaltantes.push(campo);
        }
      }

      if (camposFaltantes.length > 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `Faltan campos requeridos: ${camposFaltantes.join(', ')}`,
          error: {
            campos_requeridos: camposRequeridos,
            campos_faltantes: camposFaltantes
          },
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Creando nuevo empleado con DNI: ${datosEmpleado.dni}`);

      const resultado = await EmpleadoService.crearEmpleado(datosEmpleado);

      if (!resultado.success) {
        const statusCode = resultado.errores?.includes('DNI duplicado') ? 409 : 400;
        
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: resultado.mensaje,
          error: resultado.errores,
          timestamp: new Date().toISOString()
        };
        res.status(statusCode).json(errorResponse);
        return;
      }

      const response: ApiResponse<ResultadoCreacionEmpleado> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error en crearEmpleado:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al crear empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async cesarEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const dniParam = req.params.dni;
      
      if (!dniParam || typeof dniParam !== 'string' || dniParam.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "dni" es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const dni = dniParam.trim();

      if (!/^\d{7,9}$/.test(dni)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El DNI debe tener 7 u 8 digitos numericos',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const { fecha_ceses } = req.body;

      if (!fecha_ceses || typeof fecha_ceses !== 'string' || fecha_ceses.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "fecha_ceses" es requerido en el body',
          error: {
            ejemplo: {
              fecha_ceses: "31/12/2024"
            }
          },
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Cesando empleado con DNI: ${dni}, Fecha de cese: ${fecha_ceses}`);

      const resultado = await EmpleadoService.cesarEmpleado(dni, fecha_ceses);

      if (!resultado.success) {
        const statusCode = resultado.errores?.includes('Empleado no encontrado') ? 404 : 400;
        
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: resultado.mensaje,
          error: resultado.errores,
          timestamp: new Date().toISOString()
        };
        res.status(statusCode).json(errorResponse);
        return;
      }

      const response: ApiResponse<ResultadoCeseEmpleado> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en cesarEmpleado:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al cesar empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async reintegrarEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const dniParam = req.params.dni;

      if (!dniParam || typeof dniParam !== 'string' || dniParam.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "dni" es requerido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const dni = dniParam.trim();

      if (!/^\d{7,9}$/.test(dni)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El DNI debe tener 7 u 8 digitos numericos',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const { fecha_reingreso, tipo_empleado, nuevo_salario, motivo_cese_anterior, observaciones } =
        req.body as ReintegroEmpleadoRequest;

      if (!fecha_reingreso || typeof fecha_reingreso !== 'string' || fecha_reingreso.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "fecha_reingreso" es requerido en el body',
          error: { ejemplo: { fecha_reingreso: '01/03/2025', tipo_empleado: 'OPERATIVO' } },
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!tipo_empleado || !['OPERATIVO', 'ADMINISTRATIVO'].includes(tipo_empleado)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "tipo_empleado" es requerido. Valores permitidos: OPERATIVO, ADMINISTRATIVO',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Reintegrando empleado con DNI: ${dni}, Fecha de reingreso: ${fecha_reingreso}`);

      const resultado = await EmpleadoService.reintegrarEmpleado(
        dni,
        fecha_reingreso,
        tipo_empleado,
        nuevo_salario,
        motivo_cese_anterior,
        observaciones
      );

      if (!resultado.success) {
        const statusCode = resultado.errores?.includes('Empleado no encontrado') ? 404 : 400;
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: resultado.mensaje,
          error: resultado.errores,
          timestamp: new Date().toISOString(),
        };
        res.status(statusCode).json(errorResponse);
        return;
      }

      const response: ApiResponse<ResultadoReintegroEmpleado> = {
        success: true,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en reintegrarEmpleado:', error);
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al reintegrar empleado',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(errorResponse);
    }
  }

  static async obtenerHistorialLaboral(req: Request, res: Response): Promise<void> {
    try {
      const idParam = req.params.id ?? '';
      const empleadoId = parseInt(idParam, 10);

      if (isNaN(empleadoId)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de empleado invalido',
          timestamp: new Date().toISOString(),
        };
        res.status(400).json(errorResponse);
        return;
      }

      const historial = await EmpleadoService.obtenerHistorialLaboral(empleadoId);

      if (!historial) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `No se encontro empleado con ID ${empleadoId}`,
          timestamp: new Date().toISOString(),
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<HistorialLaboralResponse> = {
        success: true,
        message: `Historial laboral obtenido: ${historial.total_periodos} periodo(s) registrado(s)`,
        data: historial,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerHistorialLaboral:', error);
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al obtener historial',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString(),
      };
      res.status(500).json(errorResponse);
    }
  }

static async descargarPlantillaOperativos(req: Request, res: Response): Promise<void> {
  try {
    const buffer = await ExcelGeneratorService.generarPlantillaOperativos();
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Plantilla_Insercion_Operativos.xlsx"');
    res.setHeader('Content-Length', buffer.length.toString());
    
    res.send(buffer);
  } catch (error) {
    console.error('Error en descargarPlantillaOperativos:', error);
    
    const errorResponse: ApiErrorResponse = {
      success: false,
      message: 'Error interno del servidor al generar plantilla',
      error: process.env.NODE_ENV === 'development' ? error : undefined,
      timestamp: new Date().toISOString()
    };

    res.status(500).json(errorResponse);
  }
}

  static async descargarPlantillaAdministrativos(req: Request, res: Response): Promise<void> {
    try {
      const buffer = await ExcelGeneratorService.generarPlantillaAdministrativos();
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="Plantilla_Insercion_Administrativos.xlsx"');
      res.setHeader('Content-Length', buffer.length.toString());
      
      res.send(buffer);
    } catch (error) {
      console.error('Error en descargarPlantillaAdministrativos:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al generar plantilla',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async crearEmpleadosMasivamente(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se proporciono archivo Excel',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const tipoBody = typeof req.body?.tipo === 'string' ? req.body.tipo.trim().toUpperCase() : '';
      const tipoForzado =
        tipoBody === 'OPERATIVO' || tipoBody === 'ADMINISTRATIVO'
          ? (tipoBody as 'OPERATIVO' | 'ADMINISTRATIVO')
          : null;

      console.log(`Procesando creacion masiva de empleados`);
      console.log(`Archivo recibido: ${req.file.originalname} (${req.file.size} bytes)`);
      if (tipoForzado) {
        console.log(`Tipo de empleado forzado desde frontend: ${tipoForzado}`);
      }

      const resultadoProcesamiento = tipoForzado
        ? await ExcelCreationProcessorService.procesarExcelCreacionConTipo(req.file.buffer, tipoForzado)
        : await ExcelCreationProcessorService.procesarExcelCreacion(req.file.buffer);

      if (tipoForzado) {
        resultadoProcesamiento.empleados = resultadoProcesamiento.empleados.map((empleado) => ({
          ...empleado,
          tipo_empleado: tipoForzado,
        }));
      }

      if (!resultadoProcesamiento.success || resultadoProcesamiento.empleados.length === 0) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se pudieron procesar empleados del archivo Excel',
          error: {
            errores: resultadoProcesamiento.errores,
            advertencias: resultadoProcesamiento.advertencias,
            dni_duplicados_en_archivo: resultadoProcesamiento.dni_duplicados_en_archivo
          },
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Excel procesado: ${resultadoProcesamiento.filasValidas} empleados validos de ${resultadoProcesamiento.totalFilas} filas`);

      if (resultadoProcesamiento.dni_duplicados_en_archivo.length > 0) {
        console.log(`Advertencia: ${resultadoProcesamiento.dni_duplicados_en_archivo.length} DNIs duplicados en el archivo`);
      }

      const resumenCreacion = await EmpleadoService.crearEmpleadosMasivamente(
        resultadoProcesamiento.empleados
      );

      const mensaje = `Creacion masiva completada: ${resumenCreacion.exitosos} empleados creados exitosamente, ${resumenCreacion.con_errores} con errores`;
      
      if (resumenCreacion.dni_duplicados_en_bd > 0) {
        console.log(`${resumenCreacion.dni_duplicados_en_bd} DNIs ya existian en la base de datos`);
      }

      const response: ApiResponse<ResumenCreacionMasiva> = {
        success: true,
        message: mensaje,
        data: {
          ...resumenCreacion,
          dni_duplicados_en_archivo: resultadoProcesamiento.dni_duplicados_en_archivo.length,
          detalle_dni_duplicados_en_archivo: resultadoProcesamiento.dni_duplicados_en_archivo,
        },
        timestamp: new Date().toISOString()
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error en crearEmpleadosMasivamente:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor al crear empleados',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }
}
