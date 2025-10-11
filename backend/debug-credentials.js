// Script de debug avanzado para credentials
// Ejecutar con: node debug-credentials.js

import { google } from 'googleapis';
import fs from 'fs';

async function debugCredentials() {
  console.log('🔍 Debug avanzado de credentials...\n');

  try {
    // Leer y analizar credentials
    const credentialsPath = './credentials.json';
    const rawContent = fs.readFileSync(credentialsPath, 'utf8');
    const credentials = JSON.parse(rawContent);
    
    console.log('✅ Archivo leído y parseado correctamente');
    console.log(`🔑 Service Account: ${credentials.client_email}`);
    console.log(`📋 Project ID: ${credentials.project_id}`);
    
    // Analizar private_key
    const privateKey = credentials.private_key;
    console.log(`📏 Longitud private_key: ${privateKey.length} caracteres`);
    console.log(`🔤 Empieza con: ${privateKey.substring(0, 50)}...`);
    console.log(`🔤 Termina con: ...${privateKey.substring(privateKey.length - 50)}`);
    
    // Método 1: JWT con null (método original)
    console.log('\n🧪 Método 1: JWT con null...');
    try {
      const auth1 = new google.auth.JWT(
        credentials.client_email,
        null,
        credentials.private_key,
        ['https://www.googleapis.com/auth/drive.readonly']
      );
      
      console.log('✅ JWT creado exitosamente con null');
      await auth1.authorize();
      console.log('✅ Autorización exitosa con Método 1');
      
    } catch (error1) {
      console.log(`❌ Método 1 falló: ${error1.message}`);
    }
    
    // Método 2: JWT con undefined
    console.log('\n🧪 Método 2: JWT con undefined...');
    try {
      const auth2 = new google.auth.JWT(
        credentials.client_email,
        undefined,
        credentials.private_key,
        ['https://www.googleapis.com/auth/drive.readonly']
      );
      
      console.log('✅ JWT creado exitosamente con undefined');
      await auth2.authorize();
      console.log('✅ Autorización exitosa con Método 2');
      
    } catch (error2) {
      console.log(`❌ Método 2 falló: ${error2.message}`);
    }
    
    // Método 3: JWT desde archivo temporal
    console.log('\n🧪 Método 3: JWT desde archivo temporal...');
    try {
      // Crear archivo temporal
      const tempFile = './temp-credentials.json';
      fs.writeFileSync(tempFile, JSON.stringify(credentials, null, 2));
      
      const auth3 = new google.auth.JWT(
        credentials.client_email,
        tempFile,
        null,
        ['https://www.googleapis.com/auth/drive.readonly']
      );
      
      console.log('✅ JWT creado exitosamente desde archivo');
      await auth3.authorize();
      console.log('✅ Autorización exitosa con Método 3');
      
      // Limpiar archivo temporal
      fs.unlinkSync(tempFile);
      
    } catch (error3) {
      console.log(`❌ Método 3 falló: ${error3.message}`);
    }
    
    // Método 4: Usando GoogleAuth (método alternativo)
    console.log('\n🧪 Método 4: GoogleAuth desde archivo...');
    try {
      const auth4 = new google.auth.GoogleAuth({
        keyFile: credentialsPath,
        scopes: ['https://www.googleapis.com/auth/drive.readonly']
      });
      
      const client = await auth4.getClient();
      console.log('✅ GoogleAuth creado exitosamente');
      
      // Probar con Drive
      const drive = google.drive({ version: 'v3', auth: auth4 });
      const response = await drive.files.list({ pageSize: 1 });
      console.log('✅ Autorización exitosa con Método 4');
      
    } catch (error4) {
      console.log(`❌ Método 4 falló: ${error4.message}`);
    }
    
    // Método 5: Verificar formato de private_key
    console.log('\n🧪 Método 5: Verificando formato de private_key...');
    try {
      // Intentar procesar la private_key manualmente
      const keyLines = privateKey.split('\\n');
      console.log(`📋 Líneas en private_key: ${keyLines.length}`);
      
      if (keyLines[0] === '-----BEGIN PRIVATE KEY-----') {
        console.log('✅ Header correcto');
      } else {
        console.log(`❌ Header incorrecto: ${keyLines[0]}`);
      }
      
      if (keyLines[keyLines.length - 1] === '-----END PRIVATE KEY-----') {
        console.log('✅ Footer correcto');
      } else {
        console.log(`❌ Footer incorrecto: ${keyLines[keyLines.length - 1]}`);
      }
      
      // Convertir saltos de línea y probar
      const processedKey = privateKey.replace(/\\n/g, '\n');
      console.log('🔄 Probando con saltos de línea procesados...');
      
      const auth5 = new google.auth.JWT(
        credentials.client_email,
        null,
        processedKey,
        ['https://www.googleapis.com/auth/drive.readonly']
      );
      
      await auth5.authorize();
      console.log('✅ Método 5 exitoso con key procesada');
      
    } catch (error5) {
      console.log(`❌ Método 5 falló: ${error5.message}`);
    }
    
  } catch (error) {
    console.error('❌ Error general:', error.message);
  }
}

// Ejecutar debug
debugCredentials();
