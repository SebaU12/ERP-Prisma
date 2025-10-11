#!/usr/bin/env node

// Debug específico para el problema de Prisma
import { config } from 'dotenv';

config();

console.log('🔍 Debug específico de Prisma...\n');

try {
  // 1. Verificar importación
  console.log('1. Verificando importación de PrismaClient...');
  const { PrismaClient } = await import('@prisma/client');
  console.log('   ✅ PrismaClient importado correctamente');
  
  // 2. Verificar inicialización
  console.log('\n2. Inicializando cliente...');
  const prisma = new PrismaClient({
    log: ['error', 'warn'],
  });
  console.log('   ✅ Cliente inicializado');
  
  // 3. Verificar propiedades del cliente
  console.log('\n3. Verificando modelos disponibles...');
  console.log('   Propiedades del cliente prisma:');
  const properties = Object.getOwnPropertyNames(prisma);
  
  const models = properties.filter(prop => 
    !prop.startsWith('$') && 
    !prop.startsWith('_') && 
    typeof prisma[prop] === 'object'
  );
  
  console.log('   Modelos encontrados:', models);
  
  // 4. Verificar modelo específico
  console.log('\n4. Verificando modelo empleados...');
  console.log('   prisma.empleados:', typeof prisma.empleados);
  console.log('   prisma.empleados es undefined?', prisma.empleados === undefined);
  
  if (prisma.empleados) {
    console.log('   ✅ Modelo empleados disponible');
    console.log('   Métodos disponibles:', Object.getOwnPropertyNames(prisma.empleados));
  } else {
    console.log('   ❌ Modelo empleados NO disponible');
  }
  
  // 5. Verificar otros modelos
  console.log('\n5. Verificando otros modelos...');
  const expectedModels = [
    'empleados', 'informacion_laboral', 'contacto', 
    'documentacion', 'contratos', 'informacion_hijos', 
    'fondos_pension', 'salarios'
  ];
  
  expectedModels.forEach(model => {
    const exists = prisma[model] !== undefined;
    console.log(`   ${model}: ${exists ? '✅' : '❌'}`);
  });
  
  // 6. Test de conexión
  console.log('\n6. Test de conexión...');
  await prisma.$connect();
  console.log('   ✅ Conexión exitosa');
  
  // 7. Test de consulta básica si el modelo existe
  if (prisma.empleados) {
    console.log('\n7. Test de consulta básica...');
    const count = await prisma.empleados.count();
    console.log(`   ✅ Count exitoso: ${count} empleados`);
  } else {
    console.log('\n7. ❌ No se puede hacer consulta - modelo no disponible');
  }
  
  await prisma.$disconnect();
  
} catch (error) {
  console.error('\n❌ Error en debug:', error);
  console.error('Stack trace:', error.stack);
}

console.log('\n📋 ANÁLISIS:');
console.log('Si los modelos no están disponibles, ejecuta:');
console.log('  1. rm -rf node_modules/.prisma');
console.log('  2. yarn db:generate');
console.log('  3. node debug-prisma.js');
