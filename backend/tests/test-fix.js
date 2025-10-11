#!/usr/bin/env node

// Test con los nombres correctos de modelo
import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

config();

const prisma = new PrismaClient();

async function testFixed() {
  try {
    console.log('🔍 Testing con nombres correctos...');
    
    // Test con nombre correcto (empleado, no empleados)
    const count = await prisma.empleado.count();
    console.log(`📊 Total empleados: ${count}`);
    
    // Test query con includes usando nombres correctos
    const empleado = await prisma.empleado.findFirst({
      include: {
        informacion_laboral: true,
        contacto: true,
        documentacion: true,
        contratos: true,
        informacion_hijos: true
      }
    });
    
    if (empleado) {
      console.log('✅ Query con includes exitosa!');
      console.log(`👤 Empleado: ${empleado.nombres} ${empleado.apellido_paterno}`);
      console.log(`📋 Información laboral: ${empleado.informacion_laboral ? '✅' : '❌'}`);
      console.log(`📞 Contacto: ${empleado.contacto ? '✅' : '❌'}`);
      console.log(`📄 Documentación: ${empleado.documentacion ? '✅' : '❌'}`);
      console.log(`📝 Contratos: ${empleado.contratos.length}`);
      console.log(`👨‍👩‍👧‍👦 Info hijos: ${empleado.informacion_hijos ? '✅' : '❌'}`);
      
      if (empleado.informacion_laboral) {
        console.log(`🏢 Área: ${empleado.informacion_laboral.area}`);
        console.log(`💼 Cargo: ${empleado.informacion_laboral.cargo_ocupacion}`);
      }
      
      console.log('🎉 ¡Todo funciona correctamente!');
    } else {
      console.log('⚠️  No hay empleados. Ejecuta el seed:');
      console.log('npx tsx prisma/seed/empleado-seed.ts');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

testFixed();
