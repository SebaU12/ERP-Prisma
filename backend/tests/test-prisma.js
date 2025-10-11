#!/usr/bin/env node

// Test simple de Prisma para verificar que funciona
import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

config();

const prisma = new PrismaClient();

async function testPrisma() {
  try {
    console.log('🔍 Testing Prisma client...');
    
    // Test conexión
    await prisma.$connect();
    console.log('✅ Conexión establecida');
    
    // Test count de empleados
    const empleadosCount = await prisma.empleados.count();
    console.log(`📊 Empleados en BD: ${empleadosCount}`);
    
    // Test query simple
    const empleados = await prisma.empleados.findMany({
      take: 1,
      select: {
        id: true,
        dni: true,
        nombres: true,
        apellido_paterno: true
      }
    });
    
    if (empleados.length > 0) {
      console.log(`👤 Empleado de prueba: ${empleados[0].nombres} ${empleados[0].apellido_paterno} (DNI: ${empleados[0].dni})`);
    }
    
    // Test query con includes
    const empleadoCompleto = await prisma.empleados.findFirst({
      include: {
        informacion_laboral: true,
        contacto: true,
        documentacion: true,
        contratos: true,
        informacion_hijos: true
      }
    });
    
    if (empleadoCompleto) {
      console.log('✅ Query con includes funciona correctamente');
      console.log(`📋 Datos incluidos:`);
      console.log(`   - Info laboral: ${empleadoCompleto.informacion_laboral ? '✅' : '❌'}`);
      console.log(`   - Contacto: ${empleadoCompleto.contacto ? '✅' : '❌'}`);
      console.log(`   - Documentación: ${empleadoCompleto.documentacion ? '✅' : '❌'}`);
      console.log(`   - Contratos: ${empleadoCompleto.contratos.length} contratos`);
      console.log(`   - Info hijos: ${empleadoCompleto.informacion_hijos ? '✅' : '❌'}`);
    } else {
      console.log('⚠️  No hay empleados en la BD. Ejecuta el seed.');
    }
    
    console.log('🎉 ¡Prisma funciona correctamente!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.code === 'P2021') {
      console.log('💡 La tabla no existe. Ejecuta: yarn db:migrate');
    } else if (error.message.includes('does not exist')) {
      console.log('💡 Modelo no encontrado. Ejecuta: yarn db:generate');
    }
  } finally {
    await prisma.$disconnect();
  }
}

testPrisma();
