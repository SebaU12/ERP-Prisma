const BASE_URL = 'http://localhost:3001/api';

async function testProcesamientoTareo() {
  console.log('='.repeat(60));
  console.log('PRUEBAS DE PROCESAMIENTO DE TAREOS - FASE 3 (CORREGIDO)');
  console.log('='.repeat(60));

  try {
    console.log('\n1. Verificando conexion con Google Drive...');
    const driveTest = await fetch(`${BASE_URL}/tareos/drive/verificar-conexion`);
    const driveResult = await driveTest.json();
    
    if (!driveResult.success || !driveResult.data.conectado) {
      console.error('❌ Error: No hay conexion con Google Drive');
      console.error('   Detalle:', driveResult.message);
      return;
    }
    console.log('✅ Conexion con Google Drive exitosa');

    console.log('\n2. Obteniendo configuracion activa...');
    const configTest = await fetch(`${BASE_URL}/tareos/configuracion/activa`);
    const configResult = await configTest.json();
    
    if (!configResult.success) {
      console.error('❌ Error: No hay configuracion activa');
      console.error('   Detalle:', configResult.message);
      return;
    }
    console.log(`✅ Configuracion activa: Carpeta ${configResult.data.drive_folder_id}`);

    console.log('\n3. Detectando archivos pendientes...');
    const pendientesTest = await fetch(`${BASE_URL}/tareos/drive/archivos-pendientes`);
    const pendientesResult = await pendientesTest.json();
    
    if (!pendientesResult.success) {
      console.error('❌ Error al detectar archivos pendientes');
      console.error('   Detalle:', pendientesResult.message);
      return;
    }

    const archivosPendientes = pendientesResult.data.archivos_pendientes;
    console.log(`✅ Detectados ${archivosPendientes.length} archivos pendientes`);

    if (archivosPendientes.length === 0) {
      console.log('ℹ️  No hay archivos pendientes para procesar');
      console.log('   Puedes:');
      console.log('   - Subir archivos XLSX a la carpeta de Google Drive configurada');
      console.log('   - Verificar que los nombres sigan el formato: "Ubicacion Turno Dia/Noche Mes Año.xlsx"');
      
      await mostrarArchivosProcesados();
      return;
    }

    console.log('\nArchivos pendientes encontrados:');
    archivosPendientes.forEach((archivo, index) => {
      console.log(`   ${index + 1}. ${archivo.nombre}`);
      console.log(`      - Ubicacion: ${archivo.ubicacion}`);
      console.log(`      - Turno: ${archivo.turno || 'N/A'}`);
      console.log(`      - Periodo: ${archivo.mes_anio}`);
      console.log(`      - Drive ID: ${archivo.drive_id}`);
    });

    const archivoTest = archivosPendientes[0];
    console.log(`\n4. Procesando archivo de prueba: ${archivoTest.nombre}`);
    console.log(`   📋 Detalles del archivo:`);
    console.log(`      - Ubicacion: ${archivoTest.ubicacion}`);
    console.log(`      - Turno: ${archivoTest.turno || 'Sin turno'}`);
    console.log(`      - Periodo: ${archivoTest.mes_anio}`);
    console.log(`      - Drive ID: ${archivoTest.drive_id}`);

    console.log('\n   🚀 Iniciando procesamiento...');
    const startTime = Date.now();
    
    const procesamientoTest = await fetch(`${BASE_URL}/tareos/procesar-archivo/${archivoTest.drive_id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        forzar_reproceso: false
      })
    });

    const procesamientoResult = await procesamientoTest.json();
    const endTime = Date.now();

    console.log(`\n5. RESULTADO DEL PROCESAMIENTO (${endTime - startTime}ms):`);
    
    if (procesamientoResult.success) {
      console.log('🎉 ¡Procesamiento exitoso!');
      
      const detalles = procesamientoResult.data.detalles;
      if (detalles) {
        console.log(`\n   📁 INFORMACIÓN DEL ARCHIVO:`);
        console.log(`   - Nombre: ${detalles.archivo_info.nombre}`);
        console.log(`   - Tamaño: ${Math.round(detalles.archivo_info.tamaño / 1024)} KB`);
        console.log(`   - Ubicacion: ${detalles.archivo_info.ubicacion}`);
        console.log(`   - Turno: ${detalles.archivo_info.turno || 'N/A'}`);

        console.log(`\n   🔍 PROCESAMIENTO XLSX:`);
        console.log(`   - Filas procesadas: ${detalles.procesamiento.total_filas_procesadas}`);
        console.log(`   - Empleados validos: ${detalles.procesamiento.empleados_validos}`);
        console.log(`   - Empleados con errores: ${detalles.procesamiento.empleados_con_errores}`);
        console.log(`   - Tiempo de procesamiento: ${detalles.procesamiento.tiempo_procesamiento_ms}ms`);
        
        console.log(`\n   🗂️  CAMPOS DETECTADOS AUTOMATICAMENTE:`);
        detalles.procesamiento.campos_detectados.forEach((campo, index) => {
          console.log(`      ${index + 1}. ${campo}`);
        });

        console.log(`\n   💾 INSERCION EN BASE DE DATOS:`);
        console.log(`   - Empleados insertados: ${detalles.base_datos.empleados_insertados}`);
        console.log(`   - Empleados actualizados: ${detalles.base_datos.empleados_actualizados}`);

        if (procesamientoResult.data.errores && procesamientoResult.data.errores.length > 0) {
          console.log(`\n   ⚠️  ERRORES ENCONTRADOS (${procesamientoResult.data.errores.length}):`);
          procesamientoResult.data.errores.slice(0, 5).forEach((error, index) => {
            console.log(`      ${index + 1}. ${error}`);
          });
          
          if (procesamientoResult.data.errores.length > 5) {
            console.log(`      ... y ${procesamientoResult.data.errores.length - 5} errores mas`);
          }
        }

        if (procesamientoResult.data.advertencias && procesamientoResult.data.advertencias.length > 0) {
          console.log(`\n   📋 ADVERTENCIAS (${procesamientoResult.data.advertencias.length}):`);
          procesamientoResult.data.advertencias.slice(0, 3).forEach((advertencia, index) => {
            console.log(`      ${index + 1}. ${advertencia}`);
          });
        }
      }

      console.log(`\n   🆔 Tareo ID generado: ${procesamientoResult.data.tareo_id}`);
      
      await mostrarMuestraDatos(procesamientoResult.data.tareo_id);
      
    } else {
      console.log('❌ ERROR EN EL PROCESAMIENTO:');
      console.log(`   📝 Mensaje: ${procesamientoResult.data.mensaje}`);
      
      if (procesamientoResult.data.errores) {
        console.log('   🚨 Errores detallados:');
        procesamientoResult.data.errores.forEach((error, index) => {
          console.log(`      ${index + 1}. ${error}`);
        });
      }
    }

    console.log('\n6. Verificando estado actualizado...');
    const pendientesTest2 = await fetch(`${BASE_URL}/tareos/drive/archivos-pendientes`);
    const pendientesResult2 = await pendientesTest2.json();
    
    if (pendientesResult2.success) {
      const archivosPendientesNuevo = pendientesResult2.data.archivos_pendientes;
      console.log(`✅ Archivos pendientes actualizados: ${archivosPendientesNuevo.length}`);
      
      if (archivosPendientesNuevo.length < archivosPendientes.length) {
        console.log('🎯 El archivo fue marcado como procesado correctamente');
      }
    }

  } catch (error) {
    console.error('\n❌ ERROR CRITICO DURANTE LAS PRUEBAS:');
    console.error(`   Mensaje: ${error.message}`);
    if (error.stack) {
      console.error(`   Stack: ${error.stack.slice(0, 200)}...`);
    }
    console.error('\n🔧 VERIFICACIONES RECOMENDADAS:');
    console.error('   - El servidor está ejecutándose en http://localhost:3001');
    console.error('   - La base de datos PostgreSQL está funcionando');
    console.error('   - Google Drive está configurado correctamente');
    console.error('   - Los archivos XLSX están en la carpeta correcta');
    console.error('   - Las dependencias (xlsx, node-fetch) están instaladas');
  }

  console.log('\n' + '='.repeat(60));
  console.log('🏁 PRUEBAS COMPLETADAS');
  console.log('='.repeat(60));
}

async function mostrarArchivosProcesados() {
  try {
    console.log('\n--- ARCHIVOS YA PROCESADOS ---');
    console.log('ℹ️  Para ver archivos procesados, conectar directamente a la base de datos');
  } catch (error) {
    console.log('❌ No se pudo consultar archivos procesados');
  }
}

async function mostrarMuestraDatos(tareoId) {
  try {
    console.log(`\n   📊 MUESTRA DE DATOS INSERTADOS (Tareo ${tareoId}):`);
    
    console.log('      💡 Consulta en la base de datos:');
    console.log(`      SELECT dni, placa, tipo_unidad, cut, vueltas`);
    console.log(`      FROM tareo_empleados`);
    console.log(`      WHERE tareo_id = ${tareoId}`);
    console.log(`      LIMIT 5;`);
    
  } catch (error) {
    console.log('   ⚠️  No se pudo obtener muestra de datos');
  }
}

async function testParseoArchivos() {
  console.log('\n--- PRUEBA DE PARSEO DE NOMBRES ---');
  
  const archivosTest = [
    'Puente Piedra Turno Dia Agosto 2025.xlsx',
    'Puente Piedra Turno Noche Agosto 2025.xlsx',
    'Base San Antonio Agosto 2025.xlsx',
    'Centro Lima Turno Madrugada Septiembre 2025.xlsx',
    'archivo_invalido.txt'
  ];

  for (const archivo of archivosTest) {
    try {
      const response = await fetch(`${BASE_URL}/tareos/parsear-archivo`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ nombre_archivo: archivo })
      });

      const result = await response.json();
      
      if (result.success && result.data.es_valido) {
        const info = result.data.info_parseada;
        console.log(`✅ ${archivo}`);
        console.log(`   - Ubicacion: ${info.ubicacion}`);
        console.log(`   - Turno: ${info.turno || 'N/A'}`);
        console.log(`   - Periodo: ${info.mes_anio}`);
      } else {
        console.log(`❌ ${archivo} - No se pudo parsear`);
      }
    } catch (error) {
      console.log(`❌ ${archivo} - Error: ${error.message}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('🚀 Ejecutando pruebas de procesamiento de tareos mejoradas...\n');
  
  testParseoArchivos()
    .then(() => testProcesamientoTareo())
    .catch(error => {
      console.error('💥 Error crítico en las pruebas:', error);
      process.exit(1);
    });
}

export {
  testProcesamientoTareo,
  testParseoArchivos
};
