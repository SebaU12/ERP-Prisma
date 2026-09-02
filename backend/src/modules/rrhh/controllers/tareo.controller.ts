import { Request, Response } from 'express';
import { TareoService } from '../services/tareo.service';
import { TareoUtils } from '../utils/tareoUtils';
import type { ApiResponse, ApiErrorResponse } from '../types/api.types';
import type { 
  TareoConfiguracion, 
  TareoConfiguracionRequest, 
  TareoConfiguracionUpdate, 
  ProcesamientoArchivoResult,
  CarpetaMesInfo,
  FiltrosMes
} from '../types/tareo.types.js';

export class TareoController {
  
  static async obtenerConfiguraciones(req: Request, res: Response): Promise<void> {
    try {
      const configuraciones = await TareoService.obtenerConfiguraciones();
      
      const response: ApiResponse<TareoConfiguracion[]> = {
        success: true,
        message: `${configuraciones.length} configuraciones de tareo encontradas`,
        data: configuraciones,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerConfiguraciones:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener configuraciones',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerConfiguracionActiva(req: Request, res: Response): Promise<void> {
    try {
      const configuracion = await TareoService.obtenerConfiguracionActiva();
      
      if (!configuracion) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No se encontro configuracion activa',
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<TareoConfiguracion> = {
        success: true,
        message: 'Configuracion activa obtenida exitosamente',
        data: configuracion,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerConfiguracionActiva:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener configuracion activa',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async crearConfiguracion(req: Request, res: Response): Promise<void> {
    try {
      const { drive_folder_id, patron_archivo, activo } = req.body;

      if (!drive_folder_id || typeof drive_folder_id !== 'string' || drive_folder_id.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "drive_folder_id" es requerido y debe ser una cadena valida',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const driveIdPattern = /^[a-zA-Z0-9_-]+$/;
      if (!driveIdPattern.test(drive_folder_id)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El drive_folder_id no tiene un formato valido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (patron_archivo && typeof patron_archivo === 'string') {
        try {
          new RegExp(patron_archivo);
        } catch {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: 'El patron_archivo no es una expresion regular valida',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
      }

      const configuracionData: TareoConfiguracionRequest = {
        drive_folder_id: drive_folder_id.trim()
      };

      if (patron_archivo && typeof patron_archivo === 'string') {
        configuracionData.patron_archivo = patron_archivo.trim();
      }

      if (activo !== undefined) {
        configuracionData.activo = activo;
      }

      const configuracion = await TareoService.crearConfiguracion(configuracionData);

      const response: ApiResponse<TareoConfiguracion> = {
        success: true,
        message: 'Configuracion de tareo creada exitosamente',
        data: configuracion,
        timestamp: new Date().toISOString()
      };

      res.status(201).json(response);
    } catch (error) {
      console.error('Error en crearConfiguracion:', error);
      
      let statusCode = 500;
      let message = 'Error interno del servidor al crear configuracion';
      
      if (error instanceof Error) {
        if (error.message.includes('unique') || error.message.includes('existe')) {
          statusCode = 409;
          message = error.message;
        }
      }

      const errorResponse: ApiErrorResponse = {
        success: false,
        message,
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(statusCode).json(errorResponse);
    }
  }

  static async actualizarConfiguracion(req: Request, res: Response): Promise<void> {
    try {
      const idParam = req.params.id;
      
      if (!idParam) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de configuracion es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const configuracionId = parseInt(idParam, 10);

      if (isNaN(configuracionId)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de configuracion invalido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const updateData: TareoConfiguracionUpdate = {};
      const { drive_folder_id, patron_archivo, activo } = req.body;

      if (drive_folder_id !== undefined) {
        if (typeof drive_folder_id !== 'string' || drive_folder_id.trim() === '') {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: 'El drive_folder_id debe ser una cadena valida',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        const driveIdPattern = /^[a-zA-Z0-9_-]+$/;
        if (!driveIdPattern.test(drive_folder_id)) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: 'El drive_folder_id no tiene un formato valido',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        updateData.drive_folder_id = drive_folder_id.trim();
      }

      if (patron_archivo !== undefined) {
        if (patron_archivo !== null) {
          if (typeof patron_archivo !== 'string') {
            const errorResponse: ApiErrorResponse = {
              success: false,
              message: 'El patron_archivo debe ser una cadena de texto',
              timestamp: new Date().toISOString()
            };
            res.status(400).json(errorResponse);
            return;
          }
          
          try {
            new RegExp(patron_archivo);
            updateData.patron_archivo = patron_archivo.trim();
          } catch {
            const errorResponse: ApiErrorResponse = {
              success: false,
              message: 'El patron_archivo no es una expresion regular valida',
              timestamp: new Date().toISOString()
            };
            res.status(400).json(errorResponse);
            return;
          }
        } else {
          updateData.patron_archivo = '.*\\.(xlsx|XLSX)$';
        }
      }

      if (activo !== undefined) {
        updateData.activo = Boolean(activo);
      }

      const configuracion = await TareoService.actualizarConfiguracion(configuracionId, updateData);

      if (!configuracion) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `No se encontro configuracion con ID ${configuracionId}`,
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<TareoConfiguracion> = {
        success: true,
        message: 'Configuracion actualizada exitosamente',
        data: configuracion,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en actualizarConfiguracion:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al actualizar configuracion',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async eliminarConfiguracion(req: Request, res: Response): Promise<void> {
    try {
      const idParam = req.params.id;
      
      if (!idParam) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de configuracion es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const configuracionId = parseInt(idParam, 10);

      if (isNaN(configuracionId)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'ID de configuracion invalido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const eliminado = await TareoService.eliminarConfiguracion(configuracionId);

      if (!eliminado) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: `No se encontro configuracion con ID ${configuracionId}`,
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<null> = {
        success: true,
        message: 'Configuracion eliminada exitosamente',
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en eliminarConfiguracion:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al eliminar configuracion',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async procesarArchivoIndividual(req: Request, res: Response): Promise<void> {
    try {
      const driveIdParam = req.params.drive_id;
      
      if (!driveIdParam || typeof driveIdParam !== 'string' || driveIdParam.trim() === '') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El parametro "drive_id" es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const drive_id: string = driveIdParam;
      const { forzar_reproceso } = req.body;

      const driveIdPattern = /^[a-zA-Z0-9_-]+$/;
      if (!driveIdPattern.test(drive_id)) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El drive_id no tiene un formato valido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      console.log(`Iniciando procesamiento de archivo individual: ${drive_id}`);

      const resultado = await TareoService.procesarArchivoIndividual(
        drive_id.trim(),
        Boolean(forzar_reproceso)
      );

      const statusCode = resultado.success ? 200 : 400;

      const response: ApiResponse<ProcesamientoArchivoResult> = {
        success: resultado.success,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(statusCode).json(response);
    } catch (error) {
      console.error('Error en procesarArchivoIndividual:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error critico durante el procesamiento del archivo',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async probarParseoArchivo(req: Request, res: Response): Promise<void> {
    try {
      const { nombre_archivo } = req.body;

      if (!nombre_archivo || typeof nombre_archivo !== 'string') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'El campo "nombre_archivo" es requerido',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const infoArchivo = TareoService.parsearNombreArchivo(nombre_archivo);

      const response: ApiResponse<any> = {
        success: true,
        message: infoArchivo ? 'Archivo parseado exitosamente' : 'No se pudo parsear el archivo',
        data: {
          nombre_original: nombre_archivo,
          info_parseada: infoArchivo,
          es_valido: infoArchivo !== null
        },
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en probarParseoArchivo:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al probar parseo',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerUbicaciones(req: Request, res: Response): Promise<void> {
    try {
      const ubicaciones = await TareoService.obtenerUbicacionesDisponibles();

      const response: ApiResponse<string[]> = {
        success: true,
        message: `${ubicaciones.length} ubicaciones encontradas`,
        data: ubicaciones,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerUbicaciones:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error interno del servidor al obtener ubicaciones',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async verificarConexionDrive(req: Request, res: Response): Promise<void> {
    try {
      const conexionExitosa = await TareoService.verificarConexionDrive();

      const response: ApiResponse<{ conectado: boolean }> = {
        success: true,
        message: conexionExitosa ? 'Conexion con Google Drive exitosa' : 'No se pudo conectar con Google Drive',
        data: { conectado: conexionExitosa },
        timestamp: new Date().toISOString()
      };

      res.status(conexionExitosa ? 200 : 503).json(response);
    } catch (error) {
      console.error('Error en verificarConexionDrive:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al verificar conexion con Google Drive',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async detectarArchivosEnDrive(req: Request, res: Response): Promise<void> {
    try {
      const mesParam = req.query.mes as string | undefined;
      const anioParam = req.query.anio as string | undefined;

      const filtros: FiltrosMes = {};

      if (mesParam) {
        const mes = parseInt(mesParam, 10);
        const validacionMes = TareoUtils.validarParametrosMes(mes);
        
        if (!validacionMes.valido) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: validacionMes.error || 'Parametro mes invalido',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        filtros.mes = mes;
      }

      if (anioParam) {
        const anio = parseInt(anioParam, 10);
        const validacionAnio = TareoUtils.validarParametrosMes(undefined, anio);
        
        if (!validacionAnio.valido) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: validacionAnio.error || 'Parametro anio invalido',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        filtros.anio = anio;
      }

      const mesAnioActual = TareoUtils.obtenerMesActual();
      const mesFinal = filtros.mes || mesAnioActual.mes;
      const anioFinal = filtros.anio || mesAnioActual.anio;

      const archivosDetectados = await TareoService.detectarArchivosEnDrive(
        Object.keys(filtros).length > 0 ? filtros : undefined
      );

      const response: ApiResponse<any> = {
        success: true,
        message: `${archivosDetectados.length} archivos de tareo detectados para ${TareoUtils.obtenerNombreMes(mesFinal)} ${anioFinal}`,
        data: {
          mes_solicitado: {
            mes: mesFinal,
            anio: anioFinal,
            nombre_mes: TareoUtils.obtenerNombreMes(mesFinal),
            mes_anio: TareoUtils.formatearMesAnio(mesFinal, anioFinal)
          },
          archivos: archivosDetectados,
          total_detectados: archivosDetectados.length
        },
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en detectarArchivosEnDrive:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al detectar archivos en Google Drive',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async identificarArchivosPendientes(req: Request, res: Response): Promise<void> {
    try {
      const mesParam = req.query.mes as string | undefined;
      const anioParam = req.query.anio as string | undefined;

      const filtros: FiltrosMes = {};

      if (mesParam) {
        const mes = parseInt(mesParam, 10);
        const validacionMes = TareoUtils.validarParametrosMes(mes);
        
        if (!validacionMes.valido) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: validacionMes.error || 'Parametro mes invalido',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        filtros.mes = mes;
      }

      if (anioParam) {
        const anio = parseInt(anioParam, 10);
        const validacionAnio = TareoUtils.validarParametrosMes(undefined, anio);
        
        if (!validacionAnio.valido) {
          const errorResponse: ApiErrorResponse = {
            success: false,
            message: validacionAnio.error || 'Parametro anio invalido',
            timestamp: new Date().toISOString()
          };
          res.status(400).json(errorResponse);
          return;
        }
        
        filtros.anio = anio;
      }

      const mesAnioActual = TareoUtils.obtenerMesActual();
      const mesFinal = filtros.mes || mesAnioActual.mes;
      const anioFinal = filtros.anio || mesAnioActual.anio;

      const archivosPendientes = await TareoService.identificarArchivosPendientes(
        Object.keys(filtros).length > 0 ? filtros : undefined
      );

      const response: ApiResponse<any> = {
        success: true,
        message: `${archivosPendientes.length} archivos pendientes identificados para ${TareoUtils.obtenerNombreMes(mesFinal)} ${anioFinal}`,
        data: {
          mes_solicitado: {
            mes: mesFinal,
            anio: anioFinal,
            nombre_mes: TareoUtils.obtenerNombreMes(mesFinal),
            mes_anio: TareoUtils.formatearMesAnio(mesFinal, anioFinal)
          },
          archivos_pendientes: archivosPendientes,
          total_pendientes: archivosPendientes.length,
          ubicaciones_detectadas: [...new Set(archivosPendientes.map(a => a.ubicacion))],
          meses_detectados: [...new Set(archivosPendientes.map(a => a.mes_anio))]
        },
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en identificarArchivosPendientes:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al identificar archivos pendientes',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerInformacionCarpetaDrive(req: Request, res: Response): Promise<void> {
    try {
      const infoCarpeta = await TareoService.obtenerInformacionCarpetaDrive();

      if (!infoCarpeta) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No hay configuracion activa o no se pudo acceder a la carpeta de Drive',
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<typeof infoCarpeta> = {
        success: true,
        message: 'Informacion de carpeta de Drive obtenida exitosamente',
        data: infoCarpeta,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerInformacionCarpetaDrive:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al obtener informacion de carpeta de Drive',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerMesesDisponibles(req: Request, res: Response): Promise<void> {
    try {
      const meses = await TareoService.obtenerMesesDisponibles();

      const mesAnioActual = TareoUtils.obtenerMesActual();
      const aniosDisponibles = TareoUtils.obtenerAniosDisponibles(meses);

      const response: ApiResponse<{
        meses_disponibles: CarpetaMesInfo[];
        total_meses: number;
        anios_disponibles: number[];
        mes_actual: typeof mesAnioActual;
      }> = {
        success: true,
        message: `${meses.length} meses disponibles encontrados`,
        data: {
          meses_disponibles: meses,
          total_meses: meses.length,
          anios_disponibles: aniosDisponibles,
          mes_actual: mesAnioActual
        },
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerMesesDisponibles:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al obtener meses disponibles',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async buscarCarpetaMes(req: Request, res: Response): Promise<void> {
    try {
      const mesParam = req.query.mes as string | undefined;
      const anioParam = req.query.anio as string | undefined;

      if (!mesParam || !anioParam) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'Los parametros "mes" y "anio" son requeridos',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const mes = parseInt(mesParam, 10);
      const anio = parseInt(anioParam, 10);

      const validacion = TareoUtils.validarParametrosMes(mes, anio);
      if (!validacion.valido) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: validacion.error || 'Parametros invalidos',
          timestamp: new Date().toISOString()
        };
        res.status(400).json(errorResponse);
        return;
      }

      const resultado = await TareoService.buscarCarpetaMes(mes, anio);

      const response: ApiResponse<typeof resultado> = {
        success: resultado.encontrada,
        message: resultado.mensaje,
        data: resultado,
        timestamp: new Date().toISOString()
      };

      res.status(resultado.encontrada ? 200 : 404).json(response);
    } catch (error) {
      console.error('Error en buscarCarpetaMes:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al buscar carpeta de mes',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }

  static async obtenerInformacionCompleta(req: Request, res: Response): Promise<void> {
    try {
      const info = await TareoService.obtenerInformacionCarpetaCompleta();

      if (!info) {
        const errorResponse: ApiErrorResponse = {
          success: false,
          message: 'No hay configuracion activa o no se pudo acceder a la carpeta de Drive',
          timestamp: new Date().toISOString()
        };
        res.status(404).json(errorResponse);
        return;
      }

      const response: ApiResponse<typeof info> = {
        success: true,
        message: 'Informacion completa de tareos obtenida exitosamente',
        data: info,
        timestamp: new Date().toISOString()
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Error en obtenerInformacionCompleta:', error);
      
      const errorResponse: ApiErrorResponse = {
        success: false,
        message: 'Error al obtener informacion completa',
        error: process.env.NODE_ENV === 'development' ? error : undefined,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(errorResponse);
    }
  }
}
