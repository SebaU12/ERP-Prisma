#!/usr/bin/env node

// Script de diagnóstico para verificar configuración de Prisma
// Ejecutar desde el directorio backend/

import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { existsSync } from 'fs';
import { join } from 'path';

console.log('🔍 Iniciando diagnóstico del sistema...\n');

// Cargar variables de entorno
config();

// 1. Verificar archivos necesarios
console.log('📁 Verificando archivos necesarios:');
const requiredFiles = [
  '.env',
  'prisma/schema.prisma',
  'node_modules/@prisma/client/index.js',
  'src/types/empleado.types.ts',
  'src/services/empleado.service.ts',
  'src/controllers/empleado.controller.ts',
  'src/routes/empleado.routes.ts'
];

let missingFiles = 0;
requiredFiles.forEach(file => {
  if (existsSync(file)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} (FALTA)`);
    missingFiles++;
  }
});

// 2. Verificar variables de entorno
console.log('\n🔧 Verificando variables de entorno:');
const DATABASE_URL = process.env.DATABASE_URL;
const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = process.env.PORT || 3001;

console.log(`   NODE_ENV: ${NODE_ENV}`);
console.log(`   PORT: ${PORT}`);
console.log(`   DATABASE_URL: ${DATABASE_URL ? '✅ Configurada' : '❌ No configurada'}`);

if (DATABASE_URL) {
  // Parsear URL de base de datos
  try {
    const url = new URL(DATABASE_URL);
    console.log(`   DB Host: ${url.hostname}`);
    console.log(`   DB Port: ${url.port}`);
    console.log(`   DB Name: ${url.pathname.substring(1)}`);
    console.log(`   DB User: ${url.username}`);
  } catch (error) {
    console.log(`   ⚠️  DATABASE_URL formato inválido: ${error.message}`);
  }
}

// 3. Verificar cliente Prisma
console.log('\n🗄️  Verificando cliente Prisma:');
try {
  const prisma = new PrismaClient({
    log: ['error']
  });
  
  console.log('   ✅ Cliente Prisma inicializado');
  
  // 4. Verificar conexión a base de datos
  console.log('\n🔌 Verificando conexión a base de datos:');
  
  try {
    await prisma.$connect();
    console.log('   ✅ Conexión exitosa');
    
    // 5. Verificar tablas
    console.log('\n📊 Verificando estructura de base de datos:');
    
    try {
      // Verificar tabla empleados
      const empleadosCount = await prisma.empleados.count();
      console.log(`   ✅ Tabla 'empleados': ${empleadosCount} registros`);
      
      // Verificar otras tablas relacionadas
      const tables = [
        { name: 'informacion_laboral', model: prisma.informacion_laboral },
        { name: 'contacto', model: prisma.contacto },
        { name: 'documentacion', model: prisma.documentacion },
        { name: 'contratos', model: prisma.contratos },
        { name: 'informacion_hijos', model: prisma.informacion_hijos }
      ];
      
      for (const table of tables) {
        try {
          const count = await table.model.count();
          console.log(`   ✅ Tabla '${table.name}': ${count} registros`);
        } catch (error) {
          console.log(`   ❌ Tabla '${table.name}': Error - ${error.message}`);
        }
      }
      
      // 6. Test de consulta completa
      console.log('\n🔍 Test de consulta con includes:');
      try {
        const testEmpleado = await prisma.empleados.findFirst({
          include: {
            informacion_laboral: true,
            contacto: true,
            documentacion: true,
            contratos: true,
            informacion_hijos: true
          }
        });
        
        if (testEmpleado) {
          console.log('   ✅ Consulta con includes exitosa');
          console.log(`   📋 Empleado de prueba: ${testEmpleado.nombres} ${testEmpleado.apellido_paterno}`);
        } else {
          console.log('   ⚠️  No hay empleados en la base de datos');
          console.log('   💡 Ejecuta: npx tsx prisma/seed/empleado-seed.ts');
        }
      } catch (error) {
        console.log(`   ❌ Error en consulta con includes: ${error.message}`);
      }
      
    } catch (error) {
      console.log(`   ❌ Error verificando tablas: ${error.message}`);
    }
    
  } catch (error) {
    console.log(`   ❌ Error de conexión: ${error.message}`);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('   💡 PostgreSQL no está corriendo. Ejecuta: docker-compose up -d');
    } else if (error.message.includes('database') && error.message.includes('does not exist')) {
      console.log('   💡 Base de datos no existe. Ejecuta: yarn db:migrate');
    }
  } finally {
    await prisma.$disconnect();
  }
  
} catch (error) {
  console.log(`   ❌ Error inicializando cliente Prisma: ${error.message}`);
  
  if (error.message.includes('not found')) {
    console.log('   💡 Cliente Prisma no generado. Ejecuta: yarn db:generate');
  }
}

// 7. Resumen
console.log('\n📋 RESUMEN:');
if (missingFiles > 0) {
  console.log(`   ❌ Faltan ${missingFiles} archivos necesarios`);
}
if (!DATABASE_URL) {
  console.log('   ❌ Variable DATABASE_URL no configurada');
}

console.log('\n🚀 PASOS SUGERIDOS PARA CORREGIR PROBLEMAS:');
console.log('   1. Verificar Docker: docker-compose up -d');
console.log('   2. Generar cliente: yarn db:generate');
console.log('   3. Ejecutar migraciones: yarn db:migrate');
console.log('   4. Poblar datos: npx tsx prisma/seed/empleado-seed.ts');
console.log('   5. Iniciar servidor: yarn dev');

console.log('\n✅ Diagnóstico completado');
