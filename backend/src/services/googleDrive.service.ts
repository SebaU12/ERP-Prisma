import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { TareoUtils } from '../utils/tareoUtils';
import type { CarpetaMesInfo } from '../types/tareo.types';

export interface DriveArchivo {
  id: string;
  name: string;
  mimeType: string;
  size: string;
  modifiedTime: string;
  webViewLink: string;
  downloadUrl?: string;
}

export interface ListarArchivosOptions {
  folderId: string;
  patron?: string;
  maxResults?: number;
  incluirCarpetas?: boolean;
}

export interface DescargaArchivoResult {
  success: boolean;
  data?: Buffer;
  error?: string;
  info?: {
    nombre: string;
    tamaño: number;
    mimeType: string;
  };
}

export class GoogleDriveService {
  private drive: any;
  private auth: any;
  private isInitialized = false;

  constructor() {
    this.initializeAuth();
  }

  private initializeAuth(): void {
    try {
      const credentialsPath = this.findCredentialsFile();
      
      if (!credentialsPath) {
        throw new Error('No se encontro el archivo credentials.json');
      }

      console.log(`Usando credentials desde: ${credentialsPath}`);

      const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
      console.log(`Service Account: ${credentials.client_email}`);
      console.log(`Project ID: ${credentials.project_id}`);

      this.auth = new google.auth.GoogleAuth({
        keyFile: credentialsPath,
        scopes: [
          'https://www.googleapis.com/auth/drive.readonly',
          'https://www.googleapis.com/auth/drive.file'
        ]
      });

      this.drive = google.drive({ version: 'v3', auth: this.auth });
      this.isInitialized = true;

      console.log('Google Drive API inicializado correctamente con GoogleAuth');
    } catch (error: unknown) {
      console.error('Error al inicializar Google Drive API:');
      const err = error as any;
      console.error('   Mensaje:', err.message);
      
      if (err.code === 'ENOENT') {
        console.error('Solucion: Coloca credentials.json en backend/credentials.json');
      } else if (err.message && typeof err.message === 'string' && err.message.includes('JSON')) {
        console.error('Solucion: Verifica que credentials.json tenga formato JSON valido');
      }
      
      throw new Error(`No se pudo inicializar Google Drive: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }

  private findCredentialsFile(): string | null {
    const possiblePaths = [
      './credentials.json',
      './config/credentials.json', 
      '../credentials.json',
      process.env.GOOGLE_CREDENTIALS_PATH || ''
    ];

    for (const credPath of possiblePaths) {
      if (credPath && fs.existsSync(credPath)) {
        return credPath;
      }
    }

    return null;
  }

  async verificarConexion(): Promise<boolean> {
    try {
      if (!this.isInitialized) {
        console.log('Inicializando Google Drive API...');
        this.initializeAuth();
      }

      console.log('Obteniendo cliente de autenticacion...');
      const client = await this.auth.getClient();
      console.log('Cliente obtenido exitosamente');
      
      console.log('Probando consulta basica...');
      const response = await this.drive.files.list({
        pageSize: 1,
        fields: 'files(id, name)'
      });

      console.log(`Consulta exitosa - Status: ${response.status}`);
      return response.status === 200;
    } catch (error: unknown) {
      console.error('Error detallado al verificar conexion con Google Drive:');
      const err = error as any;
      console.error('   Mensaje:', err.message);
      console.error('   Codigo:', err.code);
      
      if (err.message && typeof err.message === 'string' && err.message.includes('invalid_grant')) {
        console.error('Posible solucion: Verificar hora del sistema y validez del Service Account');
      } else if (err.code === 403) {
        console.error('Posible solucion: Verificar permisos del Service Account y APIs habilitadas');
      } else if (err.code === 401) {
        console.error('Posible solucion: Verificar credentials.json y autenticacion');
      }
      
      return false;
    }
  }

  async listarArchivos(options: ListarArchivosOptions): Promise<DriveArchivo[]> {
    try {
      if (!this.isInitialized) {
        this.initializeAuth();
      }

      await this.auth.getClient();

      let query = `'${options.folderId}' in parents and trashed=false`;
      
      if (!options.incluirCarpetas) {
        query += " and mimeType != 'application/vnd.google-apps.folder'";
      }

      const response = await this.drive.files.list({
        q: query,
        pageSize: options.maxResults || 100,
        fields: 'files(id, name, mimeType, size, modifiedTime, webViewLink, parents)',
        orderBy: 'modifiedTime desc'
      });

      let archivos: DriveArchivo[] = response.data.files.map((file: any) => ({
        id: file.id,
        name: file.name,
        mimeType: file.mimeType,
        size: file.size || '0',
        modifiedTime: file.modifiedTime,
        webViewLink: file.webViewLink,
        downloadUrl: `https://drive.google.com/uc?id=${file.id}&export=download`
      }));

      if (options.patron) {
        const regex = new RegExp(options.patron, 'i');
        archivos = archivos.filter(archivo => regex.test(archivo.name));
      }

      console.log(`Encontrados ${archivos.length} archivos en la carpeta ${options.folderId}`);
      
      return archivos;
    } catch (error: unknown) {
      console.error('Error al listar archivos de Google Drive:', error);
      const err = error as any;
      throw new Error(`Error al acceder a Google Drive: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }

  async listarSubcarpetas(folderId: string): Promise<CarpetaMesInfo[]> {
    try {
      if (!this.isInitialized) {
        console.log('Inicializando para listar subcarpetas...');
        this.initializeAuth();
      }

      await this.auth.getClient();

      console.log(`Listando subcarpetas de: ${folderId}`);

      const query = `'${folderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;

      const response = await this.drive.files.list({
        q: query,
        pageSize: 100,
        fields: 'files(id, name, mimeType, modifiedTime)',
        orderBy: 'name'
      });

      const carpetas: CarpetaMesInfo[] = [];

      for (const folder of response.data.files) {
        const carpetaInfo = TareoUtils.parsearNombreCarpetaMes(folder.name);
        
        if (carpetaInfo) {
          carpetaInfo.drive_id = folder.id;
          carpetas.push(carpetaInfo);
          console.log(`Carpeta detectada: ${folder.name} -> Mes: ${carpetaInfo.mes}, Año: ${carpetaInfo.anio}`);
        } else {
          console.log(`Carpeta ignorada (no coincide con patron de mes): ${folder.name}`);
        }
      }

      console.log(`Total subcarpetas de mes detectadas: ${carpetas.length}`);

      return TareoUtils.ordenarCarpetasPorMesAnio(carpetas);
    } catch (error: unknown) {
      console.error('Error al listar subcarpetas:', error);
      const err = error as any;
      throw new Error(`Error al listar subcarpetas: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }

  async buscarCarpetaPorMes(
    folderRaizId: string, 
    mes: number, 
    anio: number
  ): Promise<CarpetaMesInfo | null> {
    try {
      console.log(`Buscando carpeta para: Mes ${mes}, Año ${anio} en carpeta ${folderRaizId}`);

      const carpetas = await this.listarSubcarpetas(folderRaizId);

      const carpetaEncontrada = carpetas.find(carpeta => 
        TareoUtils.compararMesAnio(carpeta, mes, anio)
      );

      if (carpetaEncontrada) {
        console.log(`Carpeta encontrada: ${carpetaEncontrada.nombre} (${carpetaEncontrada.drive_id})`);
        return carpetaEncontrada;
      }

      console.log(`No se encontro carpeta para mes ${mes}, año ${anio}`);
      return null;
    } catch (error: unknown) {
      console.error('Error al buscar carpeta por mes:', error);
      const err = error as any;
      throw new Error(`Error al buscar carpeta: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }

  async obtenerCarpetasMesesDisponibles(folderRaizId: string): Promise<CarpetaMesInfo[]> {
    try {
      console.log(`Obteniendo carpetas de meses disponibles en: ${folderRaizId}`);

      const carpetas = await this.listarSubcarpetas(folderRaizId);

      console.log(`Carpetas de meses disponibles: ${carpetas.length}`);
      
      if (carpetas.length > 0) {
        const anios = TareoUtils.obtenerAniosDisponibles(carpetas);
        console.log(`Años disponibles: ${anios.join(', ')}`);
      }

      return carpetas;
    } catch (error: unknown) {
      console.error('Error al obtener carpetas de meses disponibles:', error);
      const err = error as any;
      throw new Error(`Error al obtener meses disponibles: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }

  async listarArchivosPorMes(
    folderRaizId: string,
    mes: number,
    anio: number,
    patron?: string,
    maxResults?: number
  ): Promise<DriveArchivo[]> {
    try {
      console.log(`Listando archivos para mes ${mes}, año ${anio}`);

      const carpetaMes = await this.buscarCarpetaPorMes(folderRaizId, mes, anio);

      if (!carpetaMes) {
        console.log(`No se encontro carpeta para mes ${mes}, año ${anio}. Retornando lista vacia.`);
        return [];
      }

      console.log(`Carpeta de mes encontrada: ${carpetaMes.nombre} (${carpetaMes.drive_id})`);

      const options: ListarArchivosOptions = {
        folderId: carpetaMes.drive_id,
        incluirCarpetas: false
      };

      if (patron !== undefined) {
        options.patron = patron;
      }

      if (maxResults !== undefined) {
        options.maxResults = maxResults;
      }

      const archivos = await this.listarArchivos(options);

      console.log(`Archivos encontrados en carpeta de mes: ${archivos.length}`);

      return archivos;
    } catch (error: unknown) {
      console.error('Error al listar archivos por mes:', error);
      const err = error as any;
      throw new Error(`Error al listar archivos por mes: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }

  async obtenerArchivoPorId(fileId: string): Promise<DriveArchivo | null> {
    try {
      if (!this.isInitialized) {
        this.initializeAuth();
      }

      await this.auth.getClient();

      const response = await this.drive.files.get({
        fileId: fileId,
        fields: 'id, name, mimeType, size, modifiedTime, webViewLink, parents'
      });

      const file = response.data;
      
      return {
        id: file.id,
        name: file.name,
        mimeType: file.mimeType,
        size: file.size || '0',
        modifiedTime: file.modifiedTime,
        webViewLink: file.webViewLink,
        downloadUrl: `https://drive.google.com/uc?id=${file.id}&export=download`
      };
    } catch (error: unknown) {
      console.error('Error al obtener archivo por ID:', error);
      return null;
    }
  }

  async descargarArchivo(fileId: string): Promise<Buffer | null> {
    try {
      if (!this.isInitialized) {
        this.initializeAuth();
      }

      await this.auth.getClient();

      const response = await this.drive.files.get({
        fileId: fileId,
        alt: 'media'
      }, {
        responseType: 'arraybuffer'
      });

      return Buffer.from(response.data);
    } catch (error: unknown) {
      console.error('Error al descargar archivo:', error);
      return null;
    }
  }

  async descargarArchivoDetallado(fileId: string): Promise<DescargaArchivoResult> {
    try {
      if (!this.isInitialized) {
        console.log('Inicializando para descarga...');
        this.initializeAuth();
      }

      await this.auth.getClient();

      console.log(`Iniciando descarga de archivo: ${fileId}`);

      const infoResponse = await this.drive.files.get({
        fileId: fileId,
        fields: 'id, name, mimeType, size'
      });

      const fileInfo = infoResponse.data;
      console.log(`Archivo a descargar: ${fileInfo.name} (${fileInfo.mimeType})`);

      if (!fileInfo.mimeType.includes('spreadsheet') && 
          !fileInfo.name.endsWith('.xlsx') && 
          !fileInfo.name.endsWith('.xls')) {
        console.warn('Advertencia: El archivo no parece ser un Excel');
      }

      const startTime = Date.now();
      const downloadResponse = await this.drive.files.get({
        fileId: fileId,
        alt: 'media'
      }, {
        responseType: 'arraybuffer'
      });

      const buffer = Buffer.from(downloadResponse.data);
      const downloadTime = Date.now() - startTime;

      console.log(`Descarga completada: ${buffer.length} bytes en ${downloadTime}ms`);

      return {
        success: true,
        data: buffer,
        info: {
          nombre: fileInfo.name,
          tamaño: buffer.length,
          mimeType: fileInfo.mimeType
        }
      };
    } catch (error: unknown) {
      console.error('Error al descargar archivo detallado:', error);
      const err = error as any;
      
      let errorMessage = 'Error desconocido';
      if (err.code === 404) {
        errorMessage = 'Archivo no encontrado o sin acceso';
      } else if (err.code === 403) {
        errorMessage = 'Sin permisos para descargar el archivo';
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  async verificarCarpetaExiste(folderId: string): Promise<boolean> {
    try {
      if (!this.isInitialized) {
        console.log('Inicializando para verificar carpeta...');
        this.initializeAuth();
      }

      console.log(`Verificando acceso a carpeta: ${folderId}`);
      await this.auth.getClient();

      const response = await this.drive.files.get({
        fileId: folderId,
        fields: 'id, name, mimeType'
      });

      const isFolder = response.data.mimeType === 'application/vnd.google-apps.folder';
      console.log(`Carpeta encontrada: ${response.data.name} (${isFolder ? 'Es carpeta' : 'No es carpeta'})`);
      
      return isFolder;
    } catch (error: unknown) {
      console.error('Error al verificar carpeta:');
      const err = error as any;
      console.error('   Mensaje:', err.message);
      console.error('   Codigo:', err.code);
      
      if (err.code === 404) {
        console.error('La carpeta no existe o no tienes acceso');
      } else if (err.code === 403) {
        console.error('Sin permisos para acceder a la carpeta');
        console.error('Asegurate de que este compartida con el Service Account');
      }
      
      return false;
    }
  }

  async obtenerInformacionCarpeta(folderId: string): Promise<{ id: string; nombre: string; totalArchivos: number } | null> {
    try {
      if (!this.isInitialized) {
        console.log('Inicializando para obtener info de carpeta...');
        this.initializeAuth();
      }

      console.log(`Obteniendo informacion de carpeta: ${folderId}`);
      await this.auth.getClient();

      const folderResponse = await this.drive.files.get({
        fileId: folderId,
        fields: 'id, name, mimeType'
      });

      if (folderResponse.data.mimeType !== 'application/vnd.google-apps.folder') {
        console.error(`El ID no corresponde a una carpeta: ${folderResponse.data.mimeType}`);
        return null;
      }

      console.log(`Carpeta encontrada: ${folderResponse.data.name}`);

      console.log('Contando archivos en la carpeta...');
      const filesResponse = await this.drive.files.list({
        q: `'${folderId}' in parents and trashed=false and mimeType != 'application/vnd.google-apps.folder'`,
        fields: 'files(id)'
      });

      const totalArchivos = filesResponse.data.files.length;
      console.log(`Informacion obtenida: ${totalArchivos} archivos en ${folderResponse.data.name}`);

      return {
        id: folderResponse.data.id,
        nombre: folderResponse.data.name,
        totalArchivos
      };
    } catch (error: unknown) {
      console.error('Error al obtener informacion de carpeta:');
      const err = error as any;
      console.error('   Mensaje:', err.message);
      console.error('   Codigo:', err.code);
      
      if (err.code === 404) {
        console.error('Carpeta no encontrada o sin acceso');
      } else if (err.code === 403) {
        console.error('Sin permisos para la carpeta');
      }
      
      return null;
    }
  }

  async obtenerInformacionCarpetaConSubcarpetas(folderId: string): Promise<{
    id: string;
    nombre: string;
    totalArchivos: number;
    totalSubcarpetas: number;
    subcarpetasMes: CarpetaMesInfo[];
  } | null> {
    try {
      console.log(`Obteniendo informacion completa de carpeta raiz: ${folderId}`);

      const infoBasica = await this.obtenerInformacionCarpeta(folderId);
      
      if (!infoBasica) {
        return null;
      }

      const subcarpetas = await this.listarSubcarpetas(folderId);

      console.log(`Carpeta raiz: ${infoBasica.nombre}`);
      console.log(`Total archivos directos: ${infoBasica.totalArchivos}`);
      console.log(`Total subcarpetas de mes: ${subcarpetas.length}`);

      return {
        id: infoBasica.id,
        nombre: infoBasica.nombre,
        totalArchivos: infoBasica.totalArchivos,
        totalSubcarpetas: subcarpetas.length,
        subcarpetasMes: subcarpetas
      };
    } catch (error: unknown) {
      console.error('Error al obtener informacion completa de carpeta:', error);
      const err = error as any;
      throw new Error(`Error al obtener informacion de carpeta: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }
  }
}
