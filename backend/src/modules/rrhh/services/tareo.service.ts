import { prisma } from './prisma';
import type {
  TareoConfiguracion, 
  TareoConfiguracionRequest, 
  TareoConfiguracionUpdate,
  ArchivoTareoInfo,
  PatronNombre,
  ProcesamientoArchivoResult,
  EmpleadoProcesado,
  ValidacionEmpleado,
  CarpetaMesInfo,
  FiltrosMes,
  ResultadoBusquedaCarpeta,
  InfoMesAnio
} from '../types/tareo.types.js';
import { GoogleDriveService, type DriveArchivo } from './googleDrive.service.js';
import { XlsxProcessorService, type EmpleadoTareoData } from './xlsxProcessor.service.js';
import { TareoUtils } from '../utils/tareoUtils.js';
import { appendTareoErrorBlock, appendTareoLog } from '../utils/tareoLogger.js';

const googleDriveService = new GoogleDriveService();

export class TareoService {
  
  private static patronesNombre: PatronNombre[] = [
    {
      patron: /^TAREO\s*\(ADMINISTRATIVOS\)\s+(.+?)\s+([A-Za-záéíóúÁÉÍÓÚñÑ]+)\s+(\d{4})\.(xlsx|XLSX)$/i,
      grupos: {
        ubicacion: 1,
        mes: 2,
        anio: 3
      }
    },
    {
      patron: /^(?:\d+\.\s+)?(.+?)\s+Turno\s+(Dia|Noche|Madrugada)\s+([A-Za-záéíóúÁÉÍÓÚñÑ]+)\s+(\d{4})\.(xlsx|XLSX)$/i,
      grupos: {
        ubicacion: 1,
        turno: 2,
        mes: 3,
        anio: 4
      }
    },
    {
      patron: /^(?:\d+\.\s+)?(.+?)\s+([A-Za-záéíóúÁÉÍÓÚñÑ]+)\s+(\d{4})\.(xlsx|XLSX)$/i,
      grupos: {
        ubicacion: 1,
        mes: 2,
        anio: 3
      }
    }
  ];

  private static mesesMap: Record<string, string> = {
    'enero': '01', 'febrero': '02', 'marzo': '03', 'abril': '04',
    'mayo': '05', 'junio': '06', 'julio': '07', 'agosto': '08',
    'septiembre': '09', 'octubre': '10', 'noviembre': '11', 'diciembre': '12'
  };

  static async obtenerConfiguraciones(): Promise<TareoConfiguracion[]> {
    try {
      const configuraciones = await prisma.tareoConfiguracion.findMany({
        orderBy: { created_at: 'desc' }
      });

      return configuraciones;
    } catch (error) {
      console.error('Error al obtener configuraciones de tareo:', error);
      throw new Error(`Error interno del servidor: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async obtenerConfiguracionActiva(): Promise<TareoConfiguracion | null> {
    try {
      const configuracion = await prisma.tareoConfiguracion.findFirst({
        where: { activo: true },
        orderBy: { created_at: 'desc' }
      });

      return configuracion;
    } catch (error) {
      console.error('Error al obtener configuracion activa:', error);
      throw new Error(`Error interno del servidor: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async crearConfiguracion(data: TareoConfiguracionRequest): Promise<TareoConfiguracion> {
    try {
      const carpetaExiste = await googleDriveService.verificarCarpetaExiste(data.drive_folder_id);
      if (!carpetaExiste) {
        throw new Error('La carpeta de Google Drive especificada no existe o no es accesible');
      }

      if (data.activo !== false) {
        await prisma.tareoConfiguracion.updateMany({
          where: { activo: true },
          data: { activo: false }
        });
      }

      const configuracion = await prisma.tareoConfiguracion.create({
        data: {
          drive_folder_id: data.drive_folder_id,
          patron_archivo: data.patron_archivo || '.*\\.(xlsx|XLSX)$',
          activo: data.activo !== false
        }
      });

      console.log(`Configuracion de tareo creada: ${configuracion.id} para carpeta raiz ${data.drive_folder_id}`);

      return configuracion;
    } catch (error) {
      console.error('Error al crear configuracion de tareo:', error);
      
      if (error instanceof Error && error.message.includes('Drive')) {
        throw error;
      }
      
      if (error instanceof Error && error.message.includes('unique')) {
        throw new Error('Ya existe una configuracion con ese drive_folder_id');
      }
      
      throw new Error(`Error interno del servidor: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async actualizarConfiguracion(id: number, data: TareoConfiguracionUpdate): Promise<TareoConfiguracion | null> {
    try {
      if (data.drive_folder_id) {
        const carpetaExiste = await googleDriveService.verificarCarpetaExiste(data.drive_folder_id);
        if (!carpetaExiste) {
          throw new Error('La carpeta de Google Drive especificada no existe o no es accesible');
        }
      }

      if (data.activo === true) {
        await prisma.tareoConfiguracion.updateMany({
          where: { 
            activo: true,
            id: { not: id }
          },
          data: { activo: false }
        });
      }

      const configuracion = await prisma.tareoConfiguracion.update({
        where: { id },
        data: {
          ...(data.drive_folder_id && { drive_folder_id: data.drive_folder_id }),
          ...(data.patron_archivo && { patron_archivo: data.patron_archivo }),
          ...(data.activo !== undefined && { activo: data.activo })
        }
      });

      return configuracion;
    } catch (error) {
      console.error('Error al actualizar configuracion de tareo:', error);
      
      if (error instanceof Error && error.message.includes('Drive')) {
        throw error;
      }
      
      if (error instanceof Error && error.message.includes('not found')) {
        return null;
      }
      
      throw new Error(`Error interno del servidor: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async eliminarConfiguracion(id: number): Promise<boolean> {
    try {
      await prisma.tareoConfiguracion.delete({
        where: { id }
      });

      return true;
    } catch (error) {
      console.error('Error al eliminar configuracion de tareo:', error);
      
      if (error instanceof Error && error.message.includes('not found')) {
        return false;
      }
      
      throw new Error(`Error interno del servidor: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async procesarArchivoIndividual(driveId: string, forzarReproceso: boolean = false): Promise<ProcesamientoArchivoResult> {
    const tiempoInicio = Date.now();
    
    try {
      console.log(`Iniciando procesamiento de archivo: ${driveId}`);

      const infoArchivo = await googleDriveService.obtenerArchivoPorId(driveId);
      if (!infoArchivo) {
        return {
          success: false,
          mensaje: 'Archivo no encontrado en Google Drive o sin acceso'
        };
      }

      const datosParseo = this.parsearNombreArchivo(infoArchivo.name);
      if (!datosParseo) {
        return {
          success: false,
          mensaje: 'El nombre del archivo no sigue el formato esperado para tareos'
        };
      }

      const tareoExistente = await prisma.tareo.findFirst({
        where: {
          nombre_archivo: infoArchivo.name,
          mes_anio: datosParseo.mes_anio,
          ubicacion: datosParseo.ubicacion,
          turno: datosParseo.turno
        }
      });

      const debeReprocesar = forzarReproceso || tareoExistente?.estado === 'ERROR' || tareoExistente?.estado === 'PROCESANDO';

      if (tareoExistente && !debeReprocesar) {
        return {
          success: false,
          mensaje: `El archivo ya fue procesado previamente (Estado: ${tareoExistente.estado})`,
          tareo_id: tareoExistente.id
        };
      }

      let tareoId: number;

      if (tareoExistente && debeReprocesar) {
        console.log('Reprocesando tareo existente...');
        await prisma.tareoEmpleado.deleteMany({
          where: { tareo_id: tareoExistente.id }
        });
        
        await prisma.tareo.update({
          where: { id: tareoExistente.id },
          data: {
            estado: 'PROCESANDO',
            error_mensaje: null,
            fecha_procesamiento: null,
            total_empleados: 0
          }
        });
        
        tareoId = tareoExistente.id;
      } else {
        console.log('Creando nuevo registro de tareo...');
        const nuevoTareo = await prisma.tareo.create({
          data: {
            mes_anio: datosParseo.mes_anio,
            ubicacion: datosParseo.ubicacion,
            turno: datosParseo.turno,
            nombre_archivo: infoArchivo.name,
            archivo_drive_url: infoArchivo.webViewLink,
            archivo_drive_id: driveId,
            estado: 'PROCESANDO'
          }
        });
        
        tareoId = nuevoTareo.id;
      }

      console.log('Descargando archivo desde Drive...');
      const resultadoDescarga = await googleDriveService.descargarArchivoDetallado(driveId);
      
      if (!resultadoDescarga.success || !resultadoDescarga.data) {
        const errorMessage = resultadoDescarga.error || 'Error desconocido al descargar archivo';
        
        await prisma.tareo.update({
          where: { id: tareoId },
          data: {
            estado: 'ERROR',
            error_mensaje: `Error de descarga: ${errorMessage}`,
            fecha_procesamiento: new Date()
          }
        });

        return {
          success: false,
          mensaje: `Error al descargar archivo: ${errorMessage}`,
          tareo_id: tareoId
        };
      }

      console.log('Procesando contenido XLSX...');
      
      const parsedMesAnio = datosParseo.mes_anio.split('-');
      const anioArchivo = parseInt(parsedMesAnio[0] || '0', 10);
      const mesArchivo = parseInt(parsedMesAnio[1] || '0', 10);
      
      const resultadoXlsx = await XlsxProcessorService.procesarArchivo(
        resultadoDescarga.data,
        infoArchivo.name,
        mesArchivo,
        anioArchivo
      );

      if (!resultadoXlsx.success || !resultadoXlsx.empleados) {
        const errores = resultadoXlsx.errores || ['Error desconocido al procesar XLSX'];
        
        await prisma.tareo.update({
          where: { id: tareoId },
          data: {
            estado: 'ERROR',
            error_mensaje: errores.join('; '),
            fecha_procesamiento: new Date()
          }
        });

        return {
          success: false,
          mensaje: 'Error al procesar contenido del archivo XLSX',
          errores,
          tareo_id: tareoId
        };
      }

      appendTareoLog(`Procesando archivo ${infoArchivo.name} | driveId=${driveId} | tareoId=${tareoId}`);
      console.log('Validando empleados contra base de datos...');
      const empleadosValidados = await this.validarYPrepararEmpleados(resultadoXlsx.empleados, datosParseo.ubicacion);

      console.log('Insertando datos en base de datos...');
      let empleadosInsertados = 0;
      let empleadosConErrores = 0;
      const erroresProcesamiento: string[] = [];
      const parsedMesAnioDb = datosParseo.mes_anio.split('-');
      const anioDb = parseInt(parsedMesAnioDb[0] || '0', 10);
      const mesDb = parseInt(parsedMesAnioDb[1] || '0', 10);
      for (const empleadoData of empleadosValidados) {
        try {
          let vueltasValue: number = 0;
          
          if (empleadoData.vueltas !== undefined && empleadoData.vueltas !== null && empleadoData.vueltas !== '') {
            if (typeof empleadoData.vueltas === 'string') {
              const parsed = parseInt(empleadoData.vueltas, 10);
              vueltasValue = isNaN(parsed) ? 0 : parsed;
            } else if (typeof empleadoData.vueltas === 'number') {
              vueltasValue = empleadoData.vueltas;
            }
          }

          const tareoEmpleado = await prisma.tareoEmpleado.create({
            data: {
              tareo_id: tareoId,
              empleado_id: empleadoData.empleado_id,
              dni: empleadoData.dni,
              zona: empleadoData.zona || null,
              placa: empleadoData.placa || null,
              cut: empleadoData.cut || null,
              tipo_unidad: empleadoData.tipo_unidad || null,
              vueltas: vueltasValue,
              dias_trabajados: empleadoData.dias_trabajados,
              dias_doble_turno: empleadoData.dias_doble_turno,
              dias_faltas: empleadoData.dias_faltas,
              dias_permisos: empleadoData.dias_permisos,
              dias_descanso_medico: empleadoData.dias_descanso_medico,
              dias_descanso_laboral: empleadoData.dias_descanso_laboral,
              dias_vacaciones: empleadoData.dias_vacaciones,
              dias_cesado: empleadoData.dias_cesado,
              dias_licencia_paternidad: empleadoData.dias_licencia_paternidad,
              dias_licencia_fallecimiento: empleadoData.dias_licencia_fallecimiento,
              dias_licencia_sin_goce: empleadoData.dias_licencia_sin_goce,
              dias_suspension: empleadoData.dias_suspension,
              feriados_trabajados: empleadoData.feriados_trabajados,
              observaciones: empleadoData.observaciones || null
            }
          });

          if (empleadoData.detalle_dias && empleadoData.detalle_dias.length > 0) {
            await prisma.tareoEmpleadoDia.createMany({
              data: empleadoData.detalle_dias.map(detalle => ({
                tareo_empleado_id: tareoEmpleado.id,
                fecha: new Date(anioDb, mesDb - 1, detalle.dia),
                dia: detalle.dia,
                marca_original: detalle.marca_original,
                codigo_estado: detalle.codigo_estado,
                es_feriado: detalle.es_feriado,
              }))
            });
          }
          
          empleadosInsertados++;
        } catch (error) {
          empleadosConErrores++;
          const detalleCampos = [
            `zona="${empleadoData.zona || ''}" (len=${String(empleadoData.zona || '').length})`,
            `placa="${empleadoData.placa || ''}" (len=${String(empleadoData.placa || '').length})`,
            `cut="${empleadoData.cut || ''}" (len=${String(empleadoData.cut || '').length})`,
            `tipo_unidad="${empleadoData.tipo_unidad || ''}" (len=${String(empleadoData.tipo_unidad || '').length})`,
            `observaciones="${empleadoData.observaciones || ''}" (len=${String(empleadoData.observaciones || '').length})`,
            `vueltas="${empleadoData.vueltas || ''}"`,
          ].join(' | ');
          erroresProcesamiento.push(
            `Error al insertar empleado ${empleadoData.dni}: ${error instanceof Error ? error.message : 'Error desconocido'} | ${detalleCampos}`
          );
        }
      }

      const estadoFinal = empleadosInsertados > 0 ? 'COMPLETO' : 'ERROR';
      const mensajeError = empleadosConErrores > 0 ? erroresProcesamiento.join('; ') : null;

      await prisma.tareo.update({
        where: { id: tareoId },
        data: {
          estado: estadoFinal,
          total_empleados: empleadosInsertados,
          error_mensaje: mensajeError,
          fecha_procesamiento: new Date()
        }
      });

      const tiempoTotal = Date.now() - tiempoInicio;

      const resultado: ProcesamientoArchivoResult = {
        success: true,
        tareo_id: tareoId,
        mensaje: `Archivo procesado exitosamente: ${empleadosInsertados} empleados insertados`,
        detalles: {
          archivo_info: {
            nombre: infoArchivo.name,
            tamaño: resultadoDescarga.info?.tamaño || 0,
            drive_id: driveId,
            ubicacion: datosParseo.ubicacion,
            turno: datosParseo.turno || null,
            mes_anio: datosParseo.mes_anio
          },
          procesamiento: {
            total_filas_procesadas: resultadoXlsx.resumen?.totalFilasProcesadas || 0,
            empleados_validos: resultadoXlsx.resumen?.empleadosValidos || 0,
            empleados_con_errores: empleadosConErrores,
            campos_detectados: resultadoXlsx.resumen?.camposDetectados || [],
            tiempo_procesamiento_ms: tiempoTotal
          },
          base_datos: {
            empleados_insertados: empleadosInsertados,
            empleados_actualizados: 0
          }
        },
        ...(erroresProcesamiento.length > 0 && { errores: erroresProcesamiento }),
        ...(resultadoXlsx.errores && resultadoXlsx.errores.length > 0 && { advertencias: resultadoXlsx.errores })
      };

      console.log(`Procesamiento completado: ${empleadosInsertados}/${empleadosValidados.length} empleados insertados`);

      if (erroresProcesamiento.length > 0) {
        appendTareoErrorBlock(
          `ERRORES TAREO ${infoArchivo.name}`,
          [
            `tareoId=${tareoId}`,
            `driveId=${driveId}`,
            `ubicacion=${datosParseo.ubicacion}`,
            `turno=${datosParseo.turno || 'SIN TURNO'}`,
            `mes_anio=${datosParseo.mes_anio}`,
            `insertados=${empleadosInsertados}`,
            `con_errores=${empleadosConErrores}`,
            ...erroresProcesamiento,
          ]
        );
      } else {
        appendTareoLog(
          `Procesamiento exitoso ${infoArchivo.name} | tareoId=${tareoId} | insertados=${empleadosInsertados} | errores=0`
        );
      }

      return resultado;
    } catch (error) {
      console.error('Error critico en procesamiento de archivo:', error);
      appendTareoErrorBlock('ERROR CRITICO TAREO', [
        `driveId=${driveId}`,
        `mensaje=${error instanceof Error ? error.message : 'Error desconocido'}`,
      ]);
      
      return {
        success: false,
        mensaje: `Error critico durante el procesamiento: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        errores: [error instanceof Error ? error.message : 'Error desconocido']
      };
    }
  }

  private static async validarYPrepararEmpleados(empleadosXlsx: EmpleadoTareoData[], ubicacionTareo: string): Promise<EmpleadoProcesado[]> {
    const empleadosProcesados: EmpleadoProcesado[] = [];

    for (const empleadoXlsx of empleadosXlsx) {
      if (!empleadoXlsx.dni) {
        continue;
      }

      const empleadoBD = await prisma.empleado.findUnique({
        where: { dni: empleadoXlsx.dni },
        include: { informacion_laboral: true }
      });

      const empleadoProcesado: EmpleadoProcesado = {
        dni: empleadoXlsx.dni,
        empleado_id: empleadoBD?.id || null,
        nombres: empleadoXlsx.nombres,
        zona: empleadoXlsx.zona,
        placa: empleadoXlsx.placa,
        cut: empleadoXlsx.cut,
        tipo_unidad_maneja: empleadoXlsx.tipo_unidad_maneja,
        tipo_unidad: empleadoXlsx.tipo_unidad,
        vueltas: empleadoXlsx.vueltas,
        dias_trabajados: empleadoXlsx.dias_trabajados || 0,
        dias_doble_turno: empleadoXlsx.dias_doble_turno || 0,
        dias_faltas: empleadoXlsx.dias_faltas || 0,
        dias_permisos: empleadoXlsx.dias_permisos || 0,
        dias_descanso_medico: empleadoXlsx.dias_descanso_medico || 0,
        dias_descanso_laboral: empleadoXlsx.dias_descanso_laboral || 0,
        dias_vacaciones: empleadoXlsx.dias_vacaciones || 0,
        dias_cesado: empleadoXlsx.dias_cesado || 0,
        dias_licencia_paternidad: empleadoXlsx.dias_licencia_paternidad || 0,
        dias_licencia_fallecimiento: empleadoXlsx.dias_licencia_fallecimiento || 0,
        dias_licencia_sin_goce: empleadoXlsx.dias_licencia_sin_goce || 0,
        dias_suspension: empleadoXlsx.dias_suspension || 0,
        feriados_trabajados: empleadoXlsx.feriados_trabajados || 0,
        observaciones: empleadoXlsx.observaciones,
        detalle_dias: empleadoXlsx.detalleDias?.map(detalle => ({
          dia: detalle.dia,
          marca_original: detalle.marca_original,
          codigo_estado: detalle.codigo_estado,
          es_feriado: detalle.es_feriado,
        })),
        fila_original: empleadoXlsx.filaOriginal || 0
      };

      empleadosProcesados.push(empleadoProcesado);
    }

    console.log(`Validados ${empleadosProcesados.length} empleados para procesamiento`);
    return empleadosProcesados;
  }

  static async detectarArchivosEnDrive(filtros?: FiltrosMes): Promise<ArchivoTareoInfo[]> {
    try {
      const configuracion = await this.obtenerConfiguracionActiva();
      if (!configuracion) {
        throw new Error('No hay configuracion activa para Google Drive');
      }

      const mesAnioActual = TareoUtils.obtenerMesActual();
      const mes = filtros?.mes || mesAnioActual.mes;
      const anio = filtros?.anio || mesAnioActual.anio;

      console.log(`Detectando archivos para: ${TareoUtils.obtenerNombreMes(mes)} ${anio}`);
      console.log(`Carpeta raiz configurada: ${configuracion.drive_folder_id}`);

      const archivos = await googleDriveService.listarArchivosPorMes(
        configuracion.drive_folder_id,
        mes,
        anio,
        configuracion.patron_archivo,
        50
      );

      const archivosTareo: ArchivoTareoInfo[] = [];

      for (const archivo of archivos) {
        const infoArchivo = this.parsearNombreArchivo(archivo.name);
        
        if (infoArchivo) {
          archivosTareo.push({
            ...infoArchivo,
            drive_id: archivo.id,
            drive_url: archivo.webViewLink
          });
        } else {
          console.log(`Archivo ignorado (no coincide con patron): ${archivo.name}`);
        }
      }

      console.log(`Detectados ${archivosTareo.length} archivos de tareo validos de ${archivos.length} archivos totales`);

      return archivosTareo;
    } catch (error) {
      console.error('Error al detectar archivos en Drive:', error);
      throw new Error(`Error al escanear Google Drive: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async verificarConexionDrive(): Promise<boolean> {
    try {
      return await googleDriveService.verificarConexion();
    } catch (error) {
      console.error('Error al verificar conexion con Drive:', error);
      return false;
    }
  }

  static async obtenerInformacionCarpetaDrive(): Promise<{ id: string; nombre: string; totalArchivos: number } | null> {
    try {
      const configuracion = await this.obtenerConfiguracionActiva();
      if (!configuracion) {
        return null;
      }

      return await googleDriveService.obtenerInformacionCarpeta(configuracion.drive_folder_id);
    } catch (error) {
      console.error('Error al obtener informacion de carpeta:', error);
      return null;
    }
  }

  static async identificarArchivosPendientes(filtros?: FiltrosMes): Promise<ArchivoTareoInfo[]> {
    try {
      const archivosDetectados = await this.detectarArchivosEnDrive(filtros);
      const archivosPendientes: ArchivoTareoInfo[] = [];

      for (const archivoInfo of archivosDetectados) {
        const tareoExistente = await prisma.tareo.findFirst({
          where: {
            nombre_archivo: archivoInfo.nombre,
            mes_anio: archivoInfo.mes_anio,
            ubicacion: archivoInfo.ubicacion,
            turno: archivoInfo.turno
          }
        });

        // Se considera pendiente si no existe, si falló (ERROR) o si quedó atascado (PROCESANDO)
        if (!tareoExistente || tareoExistente.estado === 'ERROR' || tareoExistente.estado === 'PROCESANDO') {
          archivosPendientes.push(archivoInfo);
          console.log(`Archivo pendiente de procesar: ${archivoInfo.nombre}${tareoExistente ? ' (reintento por ERROR)' : ''}`);
        } else {
          console.log(`Archivo ya procesado: ${archivoInfo.nombre} (Estado: ${tareoExistente.estado})`);
        }
      }

      console.log(`Identificados ${archivosPendientes.length} archivos pendientes de procesamiento`);

      return archivosPendientes;
    } catch (error) {
      console.error('Error al identificar archivos pendientes:', error);
      throw new Error(`Error al identificar archivos pendientes: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async obtenerMesesDisponibles(): Promise<CarpetaMesInfo[]> {
    try {
      const configuracion = await this.obtenerConfiguracionActiva();
      if (!configuracion) {
        throw new Error('No hay configuracion activa para Google Drive');
      }

      console.log(`Obteniendo meses disponibles de carpeta raiz: ${configuracion.drive_folder_id}`);

      const carpetasMeses = await googleDriveService.obtenerCarpetasMesesDisponibles(
        configuracion.drive_folder_id
      );

      console.log(`Total meses disponibles: ${carpetasMeses.length}`);

      return carpetasMeses;
    } catch (error) {
      console.error('Error al obtener meses disponibles:', error);
      throw new Error(`Error al obtener meses disponibles: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  static async buscarCarpetaMes(mes: number, anio: number): Promise<ResultadoBusquedaCarpeta> {
    try {
      const configuracion = await this.obtenerConfiguracionActiva();
      if (!configuracion) {
        return {
          encontrada: false,
          mensaje: 'No hay configuracion activa para Google Drive'
        };
      }

      const validacion = TareoUtils.validarParametrosMes(mes, anio);
      if (!validacion.valido) {
        return {
          encontrada: false,
          mensaje: validacion.error || 'Parametros invalidos'
        };
      }

      console.log(`Buscando carpeta para: ${TareoUtils.obtenerNombreMes(mes)} ${anio}`);

      const carpeta = await googleDriveService.buscarCarpetaPorMes(
        configuracion.drive_folder_id,
        mes,
        anio
      );

      if (carpeta) {
        return {
          encontrada: true,
          carpeta_info: carpeta,
          mensaje: `Carpeta encontrada: ${carpeta.nombre}`
        };
      }

      const carpetasDisponibles = await googleDriveService.obtenerCarpetasMesesDisponibles(
        configuracion.drive_folder_id
      );

      return {
        encontrada: false,
        carpetas_disponibles: carpetasDisponibles,
        mensaje: `No se encontro carpeta para ${TareoUtils.obtenerNombreMes(mes)} ${anio}. Hay ${carpetasDisponibles.length} carpetas de meses disponibles.`
      };
    } catch (error) {
      console.error('Error al buscar carpeta de mes:', error);
      return {
        encontrada: false,
        mensaje: `Error al buscar carpeta: ${error instanceof Error ? error.message : 'Error desconocido'}`
      };
    }
  }

  static async obtenerInformacionCarpetaCompleta(): Promise<{
    carpeta_raiz: {
      id: string;
      nombre: string;
      totalArchivos: number;
      totalSubcarpetas: number;
    };
    meses_disponibles: CarpetaMesInfo[];
    mes_actual: InfoMesAnio;
    anios_disponibles: number[];
  } | null> {
    try {
      const configuracion = await this.obtenerConfiguracionActiva();
      if (!configuracion) {
        return null;
      }

      console.log(`Obteniendo informacion completa de carpeta raiz: ${configuracion.drive_folder_id}`);

      const infoCarpeta = await googleDriveService.obtenerInformacionCarpetaConSubcarpetas(
        configuracion.drive_folder_id
      );

      if (!infoCarpeta) {
        return null;
      }

      const mesActual = TareoUtils.obtenerMesActual();
      const aniosDisponibles = TareoUtils.obtenerAniosDisponibles(infoCarpeta.subcarpetasMes);

      return {
        carpeta_raiz: {
          id: infoCarpeta.id,
          nombre: infoCarpeta.nombre,
          totalArchivos: infoCarpeta.totalArchivos,
          totalSubcarpetas: infoCarpeta.totalSubcarpetas
        },
        meses_disponibles: infoCarpeta.subcarpetasMes,
        mes_actual: mesActual,
        anios_disponibles: aniosDisponibles
      };
    } catch (error) {
      console.error('Error al obtener informacion completa de carpeta:', error);
      return null;
    }
  }

  static parsearNombreArchivo(nombreArchivo: string): ArchivoTareoInfo | null {
    try {
      for (const patronInfo of this.patronesNombre) {
        const match = nombreArchivo.match(patronInfo.patron);
        
        if (match) {
          const ubicacion = match[patronInfo.grupos.ubicacion]?.trim().toUpperCase();
          const turno = patronInfo.grupos.turno ? match[patronInfo.grupos.turno]?.trim().toUpperCase() : null;
          const mesTexto = match[patronInfo.grupos.mes]?.trim().toLowerCase();
          const anio = match[patronInfo.grupos.anio];

          if (!ubicacion || !mesTexto || !anio) {
            continue;
          }

          const mesNumero = this.mesesMap[mesTexto];
          if (!mesNumero) {
            continue;
          }

          const mes_anio = `${anio}-${mesNumero}`;

          return {
            nombre: nombreArchivo,
            ubicacion,
            turno: turno || null,
            mes_anio,
            drive_id: '',
            drive_url: ''
          };
        }
      }

      return null;
    } catch (error) {
      console.error('Error al parsear nombre de archivo:', error);
      return null;
    }
  }

  static validarPatronArchivo(nombreArchivo: string, patron: string): boolean {
    try {
      const regex = new RegExp(patron);
      return regex.test(nombreArchivo);
    } catch (error) {
      console.error('Error al validar patron de archivo:', error);
      return false;
    }
  }

  static async verificarUbicacionExiste(ubicacion: string): Promise<boolean> {
    try {
      const count = await prisma.informacionLaboral.count({
        where: {
          ubicacion: {
            contains: ubicacion,
            mode: 'insensitive'
          }
        }
      });

      return count > 0;
    } catch (error) {
      console.error('Error al verificar ubicacion:', error);
      return false;
    }
  }

  static async obtenerUbicacionesDisponibles(): Promise<string[]> {
    try {
      const ubicaciones = await prisma.informacionLaboral.findMany({
        select: {
          ubicacion: true
        },
        distinct: ['ubicacion']
      });

      return ubicaciones.map(u => u.ubicacion).sort();
    } catch (error) {
      console.error('Error al obtener ubicaciones:', error);
      return [];
    }
  }

  static async disconnect(): Promise<void> {
    await prisma.$disconnect();
  }
}
