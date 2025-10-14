# Backend API - Sistema ERP Prisma SAC

Backend API REST para el Sistema de Planificación de Recursos Empresariales (ERP) de Tecnologías Ecológicas Prisma SAC, módulo de Recursos Humanos.

## Tabla de Contenidos

- [Características Principales](#características-principales)
- [Stack Tecnológico](#stack-tecnológico)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Configuración Inicial](#configuración-inicial)
- [API Endpoints](#api-endpoints)
- [Servicios](#servicios)
- [Tipos y Modelos](#tipos-y-modelos)
- [Seguridad](#seguridad-implementada)
- [Solución de Problemas](#solución-de-problemas-comunes)

## Características Principales

- API RESTful con Express.js y TypeScript
- Base de datos PostgreSQL con Prisma ORM (v3.4)
- Clasificación avanzada de empleados por tipo (Operativo, Administrativo, Cesado)
- Generación dinámica de archivos Excel personalizados por tipo
- Actualización masiva desde Excel con detección de cambios
- Procesamiento automático de archivos de tareo desde Google Drive
- Validación y sanitización de datos
- Rate limiting y headers de seguridad
- Manejo robusto de errores
- Logging HTTP con Morgan
- CORS configurado
- Sistema de documentación automática

## Stack Tecnológico

### Core

- *Runtime:* Node.js v22.18.0
- *Framework:* Express.js 4.x
- *Lenguaje:* TypeScript 5.x
- *ORM:* Prisma 5.x
- *Base de Datos:* PostgreSQL 16

### Librerías Principales

- *ExcelJS:* Generación y lectura de archivos Excel
- *XLSX:* Procesamiento de archivos Excel
- *Multer:* Manejo de uploads de archivos
- *Google APIs:* Integración con Google Drive
- *Helmet:* Headers de seguridad
- *Express Rate Limit:* Rate limiting
- *Morgan:* HTTP request logging
- *CORS:* Cross-Origin Resource Sharing

## Estructura del Proyecto


backend/
├── src/
│   ├── config/           # Configuraciones globales
│   │   └── database.ts
│   ├── controllers/      # Controladores de endpoints
│   │   ├── empleado.controller.ts
│   │   ├── health.controller.ts
│   │   └── tareo.controller.ts
│   ├── middleware/       # Middlewares personalizados
│   │   ├── errorHandler.ts
│   │   └── rateLimiter.ts
│   ├── routes/           # Definición de rutas
│   │   ├── empleado.routes.ts
│   │   ├── health.routes.ts
│   │   ├── index.ts
│   │   └── tareo.routes.ts
│   ├── services/         # Lógica de negocio
│   │   ├── empleado.service.ts
│   │   ├── excelGenerator.service.ts
│   │   ├── excelUpdateProcessor.service.ts
│   │   ├── googleDrive.service.ts
│   │   ├── tareo.service.ts
│   │   └── xlsxProcessor.service.ts
│   ├── types/            # Tipos y interfaces TypeScript
│   │   ├── api.types.ts
│   │   ├── empleado.types.ts
│   │   └── tareo.types.ts
│   ├── utils/            # Utilidades y helpers
│   └── server.ts         # Punto de entrada de la aplicación
├── prisma/
│   ├── migrations/       # Migraciones de base de datos
│   ├── seed/            # Scripts de seed para datos de prueba
│   └── schema.prisma    # Esquema de la base de datos (v3.4)
├── dist/                # Build de producción (auto-generado)
├── .env.example         # Template de variables de entorno
├── package.json         # Configuración del proyecto
├── tsconfig.json        # Configuración de TypeScript
└── README.md           # Documentación del proyecto


## Configuración Inicial

### Variables de Entorno

Crear archivo .env en la raíz del backend:

env
NODE_ENV=development
PORT=3001
DATABASE_URL="postgresql://erp_user:erp_password@localhost:5432/erp_prisma_db"
GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
TAREO_FOLDER_ID=tu_folder_id_aqui


### Instalación

bash
cd backend
yarn install
yarn db:generate
yarn db:migrate
yarn db:seed
yarn dev


## API Endpoints

### Base URL


http://localhost:3001


### Health Check Endpoints

#### 1. Verificación de Estado de API

*Endpoint:* GET /api/health/check

*Descripción:* Verifica que la API esté funcionando correctamente y devuelve información del sistema.

*Respuesta Exitosa (200):*

json
{
  "success": true,
  "message": "API funcionando correctamente",
  "data": {
    "timestamp": "2025-10-13T15:30:00.000Z",
    "uptime": "12 minutos 45 segundos",
    "memory": {
      "rss": "58 MB",
      "heapTotal": "32 MB",
      "heapUsed": "24 MB"
    },
    "nodeVersion": "v22.18.0",
    "platform": "linux"
  }
}


#### 2. Verificación de Conexión a Base de Datos

*Endpoint:* GET /api/health/database

*Descripción:* Verifica la conectividad y estado de la base de datos PostgreSQL.

*Respuesta Exitosa (200):*

json
{
  "success": true,
  "message": "Conexión a base de datos exitosa",
  "data": {
    "connected": true,
    "responseTime": 23,
    "tablesCount": 13,
    "timestamp": "2025-10-13T15:30:00.000Z"
  }
}


### Empleados - Matriz Personal Endpoints

#### 1. Obtener Matriz Personal Completa o Filtrada

*Endpoint:* GET /api/empleados/matriz-personal

*Descripción:* Devuelve la matriz personal de empleados. Opcionalmente puede filtrarse por tipo.

*Query Parameters (Opcionales):*
- tipo (string): Tipo de empleado. Valores: OPERATIVO, ADMINISTRATIVO, CESADO

*Ejemplo:*
bash
curl "http://localhost:3001/api/empleados/matriz-personal?tipo=OPERATIVO"


#### 2-4. Endpoints por Tipo de Empleado

*Endpoints:*
- GET /api/empleados/matriz-personal/operativos
- GET /api/empleados/matriz-personal/administrativos
- GET /api/empleados/matriz-personal/cesados

#### 5. Obtener Tipos de Empleado

*Endpoint:* GET /api/empleados/tipos

*Respuesta:*
json
{
  "success": true,
  "message": "3 tipos de empleado encontrados",
  "data": [
    {
      "id": 1,
      "nombre": "OPERATIVO",
      "descripcion": "Personal operativo de campo"
    }
  ]
}


#### 6. Obtener Empleado por ID

*Endpoint:* GET /api/empleados/:id

#### 7. Obtener Empleados Activos

*Endpoint:* GET /api/empleados/activos

#### 8. Obtener Empleados por Área

*Endpoint:* GET /api/empleados/por-area?area=OPERACIONES

#### 9. Resumen Estadístico

*Endpoint:* GET /api/empleados/matriz-personal/resumen

*Respuesta:*
json
{
  "success": true,
  "data": {
    "totalEmpleados": 4,
    "distribuciones": {
      "porArea": { "OPERACIONES": 2 },
      "porSexo": { "Masculino": 3, "Femenino": 1 },
      "porEstadoCivil": { "CASADO": 1 }
    },
    "estadisticas": {
      "empleadosConHijos": 3,
      "porcentajeConHijos": 75
    }
  }
}


### Descargas de Excel - Matriz Personal

#### 10. Descargar Matriz en Excel

*Endpoint:* GET /api/empleados/matriz-personal/excel

*Query Parameters (Opcionales):*
- tipo (string): Tipo de empleado para filtrar

*Ejemplo:*
bash
curl -O -J "http://localhost:3001/api/empleados/matriz-personal/excel?tipo=OPERATIVO"


#### 11-13. Descargas por Tipo

*Endpoints:*
- GET /api/empleados/matriz-personal/operativos/excel
- GET /api/empleados/matriz-personal/administrativos/excel
- GET /api/empleados/matriz-personal/cesados/excel

*Características de los archivos Excel:*
- Formato personalizado por tipo de empleado
- Headers con estilos y colores corporativos
- Columnas dinámicas según tipo
- Validación de datos en celdas
- Ancho automático de columnas
- Protección de headers

### Actualización Masiva desde Excel

#### 14. Actualizar Empleados desde Excel

*Endpoint:* PUT /api/empleados/matriz-personal/actualizar

*Descripción:* Permite actualizar empleados de forma masiva subiendo un archivo Excel modificado. El sistema detecta automáticamente qué campos cambiaron y actualiza solo esos campos en la base de datos.

*Query Parameters:*
- tipo (required): Tipo de matriz. Valores: OPERATIVO, ADMINISTRATIVO, CESADO

*Body:*
- archivo (file): Archivo Excel (.xlsx, .xls) - máximo 10MB

*Headers:*
- Content-Type: multipart/form-data

*Flujo de trabajo:*
1. Usuario descarga matriz con endpoint GET
2. Modifica datos en Excel
3. Sube archivo modificado a este endpoint
4. Sistema compara con base de datos
5. Actualiza solo los campos modificados

*Respuesta Exitosa (200):*
json
{
  "success": true,
  "message": "Actualización completada: 15 empleados actualizados, 5 sin cambios, 2 con errores",
  "data": {
    "total_procesados": 22,
    "exitosos": 15,
    "con_errores": 2,
    "sin_cambios": 5,
    "detalles": [
      {
        "dni": "16801286",
        "nombre_completo": "GONZALES FARRO, CESAR",
        "fila_excel": 7,
        "actualizado": true,
        "cambios": [
          {
            "campo": "direccion",
            "valorAnterior": "URB. LAS MORERAS AV.LA PAZ LA PERLA-CALLAO",
            "valorNuevo": "URB. LAS MORERAS AV.LA PAZ 123 LA PERLA-CALLAO",
            "tabla": "contacto"
          },
          {
            "campo": "telefono_movil",
            "valorAnterior": "999437970",
            "valorNuevo": "999437971",
            "tabla": "contacto"
          }
        ],
        "errores": []
      }
    ],
    "errores_generales": [],
    "tiempo_procesamiento_ms": 1234
  },
  "timestamp": "2025-10-13T15:30:00.000Z"
}


*Respuesta de Error (400):*
json
{
  "success": false,
  "message": "No se pudieron procesar empleados del archivo Excel",
  "error": [
    "Fila 8: DNI invalido '1234567'",
    "Fila 12: Error al procesar - Campo requerido faltante"
  ],
  "timestamp": "2025-10-13T15:30:00.000Z"
}


*Ejemplo con cURL:*
bash
curl -X PUT "http://localhost:3001/api/empleados/matriz-personal/actualizar?tipo=OPERATIVO" \
  -F "archivo=@Matriz_Personal_Operativos_Modificado.xlsx"


*Ejemplo con Postman:*
1. Method: PUT
2. URL: http://localhost:3001/api/empleados/matriz-personal/actualizar?tipo=OPERATIVO
3. Body: form-data
4. Key: archivo (tipo: File)
5. Value: Seleccionar archivo Excel

*Campos que se pueden actualizar:*

*Tabla empleados:*
- apellido_paterno, apellido_materno, nombres
- nacionalidad, sexo, estado_civil, fecha_nacimiento

*Tabla informacion_laboral:*
- cargo_ocupacion, area, ubicacion, turno
- estado, cargo_politica_salarial
- fecha_ingreso, fecha_ingreso_planilla, fecha_ceses (cesados)

*Tabla contacto:*
- direccion, telefono_movil

*Tabla documentacion:*
- Todos los documentos (f16_ficha_registral, copia_dni, etc.)
- Fechas de vencimiento y emisión

*Tabla contratos:*
- Contratos 1-17
- Tipo de contrato (PLAZO FIJO, INDETERMINADO)

*Tabla informacion_hijos (operativos/administrativos):*
- Rangos de edad: 0_3, 3_6, 6_9, 9_12

*Validaciones:*
- DNI debe existir en base de datos
- Formato de fechas: DD/MM/YYYY
- Tipos de contrato válidos
- Valores numéricos para rangos de hijos

### Tareos - Procesamiento Automático

#### 15. Verificar Conexión Google Drive

*Endpoint:* GET /api/tareos/drive/verificar-conexion

#### 16. Listar Archivos de Tareo

*Endpoint:* GET /api/tareos/drive/archivos

#### 17. Procesar Archivo de Tareo

*Endpoint:* POST /api/tareos/procesar/:fileId

*Descripción:* Descarga y procesa un archivo Excel de tareo desde Google Drive, validando datos y insertándolos en la base de datos.

*Respuesta Exitosa (200):*
json
{
  "success": true,
  "message": "Tareo procesado exitosamente",
  "data": {
    "archivo": "SEDAPAL_ABRIL_2024.xlsx",
    "registrosProcesados": 45,
    "registrosExitosos": 43,
    "registrosConErrores": 2,
    "tiempoProcesamiento": 2345
  }
}


## Servicios

### EmpleadoService

*Ubicación:* src/services/empleado.service.ts

*Funcionalidades:*
- Obtención de matriz personal completa o filtrada
- Clasificación por tipo de empleado
- Estadísticas y resúmenes
- Actualización masiva desde Excel

*Métodos principales:*
typescript
static async obtenerMatrizPersonal(tipoFiltro?: string): Promise<MatrizPersonalResponse>
static async obtenerTiposEmpleado(): Promise<TipoEmpleado[]>
static async obtenerResumenMatrizPersonal(): Promise<ResumenMatrizPersonal>
static async actualizarEmpleadosDesdeExcel(empleados, tipo): Promise<ResumenActualizacionMasiva>


### ExcelGeneratorService

*Ubicación:* src/services/excelGenerator.service.ts

*Funcionalidades:*
- Generación dinámica de archivos Excel
- Formatos personalizados por tipo de empleado
- Estilos y validación de celdas
- Columnas dinámicas según tipo

*Métodos principales:*
typescript
static async generarExcelMatrizPersonal(datos, tipo): Promise<Buffer>


*Características del Excel generado:*
- Headers con estilos corporativos
- Columnas de contratos dinámicas (1-17)
- Rangos de hijos para operativos/administrativos
- Fecha de ceses para empleados cesados
- Validación de tipos de datos
- Protección de filas de encabezado

### ExcelUpdateProcessorService (NUEVO)

*Ubicación:* src/services/excelUpdateProcessor.service.ts

*Funcionalidades:*
- Procesamiento de archivos Excel para actualización
- Validación de estructura y datos
- Detección de campos modificados
- Mapeo automático de columnas

*Métodos principales:*
typescript
static async procesarExcelActualizacion(buffer, tipo): Promise<ResultadoProcesamientoExcel>


*Características:*
- Detección automática de columnas dinámicas
- Validación de DNI y formatos
- Manejo robusto de errores por fila
- Soporte para 17 contratos dinámicos
- Procesamiento de rangos de edad de hijos
- Validación de fechas múltiples formatos

### GoogleDriveService

*Ubicación:* src/services/googleDrive.service.ts

*Funcionalidades:*
- Autenticación con Service Account
- Listado de archivos en carpeta específica
- Descarga de archivos
- Detección de patrones en nombres

### TareoService

*Ubicación:* src/services/tareo.service.ts

*Funcionalidades:*
- Procesamiento de archivos de tareo
- Validación de datos
- Inserción masiva en base de datos
- Manejo de errores por registro

### XLSXProcessorService

*Ubicación:* src/services/xlsxProcessor.service.ts

*Funcionalidades:*
- Lectura y parsing de archivos Excel
- Detección automática de estructura
- Extracción de datos por columnas
- Validación de formatos

## Tipos y Modelos

### Tipos Principales

*api.types.ts:*
typescript
interface ApiResponse<T = any> {
  success: true;
  message: string;
  data?: T;
  timestamp?: string;
}

interface ApiErrorResponse {
  success: false;
  message: string;
  error?: any;
  timestamp?: string;
}


*empleado.types.ts:*
typescript
interface EmpleadoMatrizPersonal {
  dni: string | null;
  apellido_paterno: string | null;
  // ... otros campos básicos
  [key: string]: string | number | null | undefined;
}

interface CambioDetectado {
  campo: string;
  valorAnterior: any;
  valorNuevo: any;
  tabla: string;
}

interface ResultadoActualizacionEmpleado {
  dni: string;
  nombre_completo: string;
  fila_excel: number;
  actualizado: boolean;
  cambios: CambioDetectado[];
  errores: string[];
}

interface ResumenActualizacionMasiva {
  total_procesados: number;
  exitosos: number;
  con_errores: number;
  sin_cambios: number;
  detalles: ResultadoActualizacionEmpleado[];
  errores_generales: string[];
  tiempo_procesamiento_ms: number;
}


### Modelos de Base de Datos

*Schema Prisma (v3.4):*
- empleado
- informacion_laboral
- contacto
- documentacion
- contratos
- informacion_hijos
- tipos_empleado
- areas
- ubicaciones
- cargos
- tareos
- registros_tareo

## Seguridad Implementada

- *Rate Limiting:* 100 requests por 15 minutos por IP
- *CORS:* Configurado para frontend específico
- *Helmet:* Headers de seguridad automáticos
- *File Upload Validation:* Validación de tipo y tamaño (max 10MB)
- *Error Handling:* Manejo seguro sin exposición de stack traces
- *Environment Variables:* Secrets protegidos
- *Google Drive API:* Autenticación con Service Account
- *SQL Injection Prevention:* Uso de Prisma ORM

## Formato de Respuestas API

Todas las respuestas siguen el formato estandarizado:

### Respuesta Exitosa
typescript
{
  success: true,
  message: string,
  data?: any,
  timestamp?: string
}


### Respuesta de Error
typescript
{
  success: false,
  message: string,
  error?: any,
  timestamp?: string
}


## Nuevas Funcionalidades v3.4

### Actualización Masiva desde Excel

- Procesamiento completo de archivos Excel modificados
- Comparación campo por campo con base de datos
- Detección inteligente de cambios
- Actualización selectiva de tablas relacionadas
- Soporte para todos los tipos de empleado
- Respuesta detallada con cambios por empleado
- Validación robusta de formatos y datos

### Mejoras en Procesamiento de Excel

- Servicio dedicado para procesamiento de actualizaciones
- Manejo de columnas dinámicas (contratos 1-17)
- Soporte para rangos de edad de hijos
- Validación de fechas múltiples formatos
- Detección automática de estructura de columnas
- Manejo de errores por fila con continuación

### Sistema de Cambios Auditables

- Registro detallado de cada cambio
- Identificación de tabla afectada
- Valores antes y después del cambio
- Tracking de fila en archivo Excel
- Resumen ejecutivo de actualizaciones

## Verificación Rápida con curl

bash
# Health check
curl -X GET http://localhost:3001/api/health/check

# Matriz personal
curl -X GET http://localhost:3001/api/empleados/matriz-personal

# Descargar Excel operativos
curl -O -J http://localhost:3001/api/empleados/matriz-personal/operativos/excel

# Actualizar desde Excel
curl -X PUT "http://localhost:3001/api/empleados/matriz-personal/actualizar?tipo=OPERATIVO" \
  -F "archivo=@matriz_modificada.xlsx"

# Verificar tipos
curl -X GET http://localhost:3001/api/empleados/tipos


## Solución de Problemas Comunes

### Error: Puerto en uso
bash
lsof -ti:3001
kill -9 $(lsof -ti:3001)


### Error: Conexión a base de datos
bash
docker ps
docker-compose restart postgres


### Error: Migraciones de Prisma
bash
yarn db:generate
yarn db:reset
yarn db:seed


### Error: Upload de archivos
bash
# Verificar límite de tamaño (10MB)
# Verificar formato de archivo (.xlsx, .xls)
# Verificar headers Content-Type: multipart/form-data


### Error: Google Drive API
bash
# Verificar credentials.json existe
ls -la credentials.json

# Verificar permisos de carpeta compartida


## Logging y Monitoreo

- *Morgan:* HTTP request logging formato combined
- *Console Logging:* Errores y eventos importantes
- *Development Mode:* Stack traces completos
- *Production Mode:* Logging mínimo y seguro

## Próximos Desarrollos

- [ ] Autenticación JWT completa
- [ ] Sistema de roles y permisos
- [ ] Versionado de cambios con histórico
- [ ] Rollback de actualizaciones masivas
- [ ] Exportación de reportes de auditoría
- [ ] Tests unitarios e integración completos
- [ ] Documentación Swagger/OpenAPI
- [ ] CI/CD pipeline automatizado
- [ ] Dashboard de monitoreo en tiempo real

## Soporte

Para problemas técnicos o dudas sobre la implementación, contactar al equipo de desarrollo de Tecnologías Ecológicas Prisma SAC.

---

*Versión del documento:* 3.4  
*Fecha de actualización:* 13 de Octubre, 2025  
*Cambios principales v3.4:*
- Nuevo endpoint PUT para actualización masiva desde Excel
- Servicio ExcelUpdateProcessorService para procesamiento de actualizaciones
- Sistema de detección y tracking de cambios
- Tipos nuevos para auditoría de cambios
- Configuración de multer para uploads
- Validaciones mejoradas de formatos y datos
- Documentación completa de flujo de actualización masiva
