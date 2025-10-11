// Script de prueba para verificar conexión con Google Drive API
// Ejecutar con: node test-drive-connection.js

import { google } from 'googleapis';
import fs from 'fs';

async function testDriveConnection() {
  console.log('🚀 Iniciando test de conexión con Google Drive API...\n');

  try {
    // Buscar credentials
    const credentialsPath = findCredentialsFile();
    if (!credentialsPath) {
      console.error('❌ No se encontró credentials.json');
      console.log('📍 Coloca tu archivo credentials.json en una de estas ubicaciones:');
      console.log('   - ./credentials.json');
      console.log('   - ./config/credentials.json');
      console.log('   - ../credentials.json');
      return;
    }

    console.log(`📁 Usando credentials desde: ${credentialsPath}`);

    // Cargar y mostrar info básica
    const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
    
    console.log(`🔑 Service Account: ${credentials.client_email}`);
    console.log(`📋 Project ID: ${credentials.project_id}`);
    
    // Usar GoogleAuth (método que funcionó en el debug)
    console.log('🔧 Inicializando con GoogleAuth...');
    const auth = new google.auth.GoogleAuth({
      keyFile: credentialsPath,
      scopes: ['https://www.googleapis.com/auth/drive.readonly']
    });

    const drive = google.drive({ version: 'v3', auth });

    console.log('🔑 Obteniendo cliente de autenticación...');
    const client = await auth.getClient();
    console.log('✅ Cliente obtenido exitosamente');

    // Test básico: listar archivos
    console.log('📋 Probando acceso a Drive...');
    const response = await drive.files.list({
      pageSize: 5,
      fields: 'files(id, name, mimeType)'
    });

    console.log('✅ Acceso a Drive exitoso');
    console.log(`📊 Archivos accesibles: ${response.data.files.length}`);

    if (response.data.files.length > 0) {
      console.log('\n📂 Primeros archivos encontrados:');
      response.data.files.forEach((file, index) => {
        console.log(`   ${index + 1}. ${file.name} (${file.mimeType})`);
      });
    }

    // Test específico: acceder a la carpeta configurada
    console.log('\n🎯 Probando acceso a tu carpeta específica...');
    const folderId = '1X5lXhw-_mzo1suUgfp6H0aWYCcwtv3K8';
    
    try {
      const folderResponse = await drive.files.get({
        fileId: folderId,
        fields: 'id, name, mimeType'
      });
      
      console.log(`✅ Carpeta accesible: "${folderResponse.data.name}"`);
      
      // Listar archivos en la carpeta
      const filesInFolder = await drive.files.list({
        q: `'${folderId}' in parents and trashed=false`,
        fields: 'files(id, name, mimeType, size, modifiedTime)'
      });
      
      console.log(`📁 Archivos en carpeta: ${filesInFolder.data.files.length}`);
      
      if (filesInFolder.data.files.length > 0) {
        console.log('📋 Archivos encontrados en tu carpeta:');
        filesInFolder.data.files.forEach((file, index) => {
          console.log(`   ${index + 1}. ${file.name} (${file.mimeType})`);
        });
      } else {
        console.log('📭 No hay archivos en la carpeta');
      }
      
    } catch (folderError) {
      console.error(`❌ Error accediendo a la carpeta: ${folderError.message}`);
      if (folderError.code === 404) {
        console.log('🔍 La carpeta no existe o no tienes permisos');
      } else if (folderError.code === 403) {
        console.log('🔒 Sin permisos para acceder a la carpeta');
        console.log('💡 Asegúrate de que la carpeta esté compartida con:');
        console.log(`   ${credentials.client_email}`);
      }
    }

    console.log('\n✅ Test completado exitosamente!');
    console.log('🎯 Tu configuración de Google Drive está funcionando correctamente');

  } catch (error) {
    console.error('\n❌ Error en el test:', error.message);
    
    if (error.code === 'ENOENT') {
      console.log('📍 Asegúrate de que el archivo credentials.json existe');
    } else if (error.code === 403) {
      console.log('🔒 Error de permisos. Verifica que:');
      console.log('   - El Service Account esté habilitado');
      console.log('   - Tenga permisos de Google Drive API');
      console.log('   - Las carpetas estén compartidas con el Service Account');
    } else if (error.code === 401) {
      console.log('🔑 Error de autenticación. Verifica que:');
      console.log('   - El archivo credentials.json sea válido');
      console.log('   - Las claves no hayan expirado');
    } else if (error.message.includes('invalid_grant')) {
      console.log('⏰ Error de tiempo. Verifica que:');
      console.log('   - La hora del sistema esté sincronizada');
      console.log('   - El Service Account no haya expirado');
    }
    
    console.log('\n🔧 Información técnica del error:');
    console.log(`   Código: ${error.code}`);
    console.log(`   Mensaje: ${error.message}`);
  }
}

function findCredentialsFile() {
  const possiblePaths = [
    './credentials.json',
    './config/credentials.json',
    '../credentials.json'
  ];

  for (const path of possiblePaths) {
    if (fs.existsSync(path)) {
      return path;
    }
  }

  return null;
}

// Ejecutar test
testDriveConnection();
