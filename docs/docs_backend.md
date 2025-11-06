## Actualización de docs_backend.md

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
- Generación dinámica de archivos Excel personalizados por tipo con datos completos
- Actualización masiva desde Excel con detección de cambios en todos los campos
- Sistema completo de información bancaria (haberes y CTS)
- Sistema completo de fondos de pensión con F.I SPP
- Integración de datos salariales en matriz personal
- Procesamiento automático de archivos de tareo desde Google Drive
- Validación y sanitización de datos
- Rate limiting y headers de seguridad
- Manejo robusto de errores
- Logging HTTP con Morgan
- CORS configurado
- Sistema de documentación automática

## Stack Tecnológico

### Core

- **Runtime:** Node.js v22.18.0
- **Framework:** Express.js 4.x
- **Lenguaje:** TypeScript 5.x
- **ORM:** Prisma 5.x
- **Base de Datos:** PostgreSQL 16

### Librerías Principales

- **ExcelJS:** Generación y lectura de archivos Excel
- **XLSX:** Procesamiento de archivos Excel
- **Multer:** Manejo de uploads de archivos
- **Google APIs:** Integración con Google Drive
- **Helmet:** Headers de seguridad
- **Express Rate Limit:** Rate limiting
- **Morgan:** HTTP request logging
- **CORS:** Cross-Origin Resource Sharing

## Estructura del Proyecto

```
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
```

## Configuración Inicial

### Variables de Entorno

Crear archivo `.env` en la raíz del backend:

```env
NODE_ENV=development
PORT=3001
DATABASE_URL="postgresql://erp_user:erp_password@localhost:5432/erp_prisma_db"
GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
TAREO_FOLDER_ID=tu_folder_id_aqui
```

### Instalación

```bash
cd backend
yarn install
yarn db:generate
yarn db:migrate
yarn db:seed
yarn dev
```

## API Endpoints

### Base URL

```
http://localhost:3001
```

### Health Check Endpoints

#### 1. Verificación de Estado de API

**Endpoint:** `GET /api/health/check`

**Descripción:** Verifica que la API esté funcionando correctamente y devuelve información del sistema.

**Respuesta Exitosa (200):**

```json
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
```

#### 2. Verificación de Conexión a Base de Datos

**Endpoint:** `GET /api/health/database`

**Descripción:** Verifica la conectividad y estado de la base de datos PostgreSQL.

**Respuesta Exitosa (200):**

```json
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
```

### Empleados - Matriz Personal Endpoints

#### 1. Obtener Matriz Personal Completa o Filtrada

**Endpoint:** `GET /api/empleados/matriz-personal`

**Descripción:** Devuelve la matriz personal de empleados con todos los datos incluyendo salarios, pensiones y datos bancarios. Opcionalmente puede filtrarse por tipo.

**Query Parameters (Opcionales):**
- `tipo` (string): Tipo de empleado. Valores: `OPERATIVO`, `ADMINISTRATIVO`, `CESADO`

**Ejemplo:**
```bash
curl "http://localhost:3001/api/empleados/matriz-personal?tipo=OPERATIVO"
```

**Respuesta Exitosa (200):**

```json
{
  "success": true,
  "message": "Matriz personal de tipo OPERATIVO obtenida exitosamente. 45 empleados encontrados.",
  "data": {
    "empleados": [
      {
        "estado": "PLANILLA",
        "nacionalidad": "PERUANA",
        "sexo": "M",
        "dni": "06740956",
        "apellido_paterno": "MARTEL",
        "apellido_materno": "CONDESA",
        "nombres": "JORGE LUIS",
        "cargo_ocupacion": "CHOFER DE RESIDUOS INDUSTRIALES",
        "fecha_nacimiento": "10/5/1966",
        "estado_civil": "CASADO",
        "area": "OPERACIONES",
        "ubicacion": "SEDAPAL",
        "turno": null,
        "fecha_ingreso": "23/4/2018",
        "fecha_ingreso_planilla": "23/04/2018",
        "direccion": "ASENT. H. NUEVA JERUSALEN MZ L LOTE 6- CARABAYLLO-LIMA-LIMA",
        "movil": "912771129",
        "f_16_ficha_registral": "X",
        "decl_jurada_domicilio": "X",
        "copia_dni": "22/09/2029",
        "copia_brevete": "A III-C / A Especial",
        "fecha_vencimiento_brevete": "11/11/2025",
        "carnet_sanidad": "05/05/2024",
        "ante_policiales_fecha_emision": "3/29/2016",
        "ante_penales_fecha_emision": null,
        "ante_judiciales_fecha_emision": null,
        "curriculum_vitae": "X",
        "alta_sunat": "X",
        "dni_hijos": "X",
        "certificados": "C. ESTUDIOS",
        "anexo_ii_contrato": "X",
        "cargo_politica_salarial": "X",
        "tipo_contrato": "INDETERMINADO",
        "vencimiento_contrato": "INDETERMINADO",
        "contrato_1": "23/04/2018",
        "contrato_2": "01/05/2020",
        "contrato_3": "01/01/2021",
        "contrato_4": "01/07/2021",
        "contrato_5": "01/01/2022",
        "contrato_6": "01/07/2022",
        "contrato_7": "01/01/2023",
        "observacion": null,
        "0_3": 0,
        "3_6": 0,
        "6_9": 0,
        "9_12": 2,
        "remuneracion_basico": "2800.00",
        "asignacion_familiar": "113.00",
        "afp": "SNP",
        "scui_spp": null,
        "comision": null,
        "fi_spp": null,
        "banco_cuenta_haberes": "BCP",
        "cuenta_haberes": "19195719658020",
        "cci_cuenta_haberes": "00219119571965802053",
        "banco_cts": "BBVA CONTINENTAL",
        "cuenta_cts": "00110057710731714003",
        "cci_cts": null
      }
    ],
    "maxContratos": 7,
    "totalEmpleados": 45
  },
  "timestamp": "2025-10-13T15:30:00.000Z"
}
```

#### 2-4. Endpoints por Tipo de Empleado

**Endpoints:**
- `GET /api/empleados/matriz-personal/operativos`
- `GET /api/empleados/matriz-personal/administrativos`
- `GET /api/empleados/matriz-personal/cesados`

**Descripción:** Obtienen la matriz personal filtrada por tipo específico de empleado.

#### 5. Obtener Tipos de Empleado

**Endpoint:** `GET /api/empleados/tipos`

**Respuesta:**
```json
{
  "success": true,
  "message": "3 tipos de empleado encontrados",
  "data": [
    {
      "id": 1,
      "nombre": "OPERATIVO",
      "descripcion": "Personal operativo de campo"
    },
    {
      "id": 2,
      "nombre": "ADMINISTRATIVO",
      "descripcion": "Personal administrativo de oficina"
    },
    {
      "id": 3,
      "nombre": "CESADO",
      "descripcion": "Personal que ha cesado sus funciones"
    }
  ]
}
```

#### 6. Obtener Empleado por ID

**Endpoint:** `GET /api/empleados/:id`

**Descripción:** Obtiene los datos completos de un empleado específico incluyendo salarios, pensiones y datos bancarios.

#### 7. Obtener Empleados Activos

**Endpoint:** `GET /api/empleados/activos`

**Descripción:** Obtiene todos los empleados con estado ACTIVO o PLANILLA.

#### 8. Obtener Empleados por Área

**Endpoint:** `GET /api/empleados/por-area?area=OPERACIONES`

**Query Parameters:**
- `area` (string, required): Nombre del área a filtrar

#### 9. Resumen Estadístico

**Endpoint:** `GET /api/empleados/matriz-personal/resumen`

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "totalEmpleados": 45,
    "maxContratos": 7,
    "distribuciones": {
      "porArea": { 
        "OPERACIONES": 32,
        "ADMINISTRACION": 13
      },
      "porSexo": { 
        "Masculino": 38, 
        "Femenino": 7 
      },
      "porEstadoCivil": { 
        "CASADO": 25,
        "SOLTERO": 15,
        "DIVORCIADO": 5
      }
    },
    "estadisticas": {
      "empleadosConHijos": 28,
      "porcentajeConHijos": 62,
      "promedioContratosActivosPorEmpleado": 4.2
    }
  }
}
```

### Descargas de Excel - Matriz Personal

#### 10. Descargar Matriz en Excel

**Endpoint:** `GET /api/empleados/matriz-personal/excel`

**Descripción:** Genera y descarga un archivo Excel con la matriz personal completa incluyendo todos los datos: personales, laborales, documentación, contratos, hijos, salarios, pensiones y datos bancarios (haberes y CTS).

**Query Parameters (Opcionales):**
- `tipo` (string): Tipo de empleado para filtrar

**Ejemplo:**
```bash
curl -O -J "http://localhost:3001/api/empleados/matriz-personal/excel?tipo=OPERATIVO"
```

**Características del Excel generado:**
- Formato personalizado por tipo de empleado
- Headers con estilos y colores corporativos
- Columnas dinámicas según tipo
- Columnas de contratos dinámicas (1-17)
- Rangos de hijos (0-3, 3-6, 6-9, 9-12) para operativos/administrativos
- Fecha de ceses para empleados cesados
- Columnas de datos salariales (remuneración básico, asignación familiar)
- Columnas de sistema de pensiones (AFP, SCUI-SPP, Comisión, F.I SPP)
- Columnas de datos bancarios (Banco, Cuenta, CCI para haberes y CTS)
- Validación de datos en celdas
- Ancho automático de columnas
- Protección de headers
- Formato lista para actualización masiva

**Colores por sección:**
- Datos personales y laborales: Blanco/Amarillo/Azul claro
- Documentación: Verde/Azul claro
- Contratos: Naranja
- Hijos: Naranja
- Salarios: Verde claro (C6E0B4)
- Pensiones: Amarillo claro (FFE699)
- Datos bancarios haberes: Azul claro (B4C7E7)
- Datos bancarios CTS: Naranja claro (F8CBAD)

#### 11-13. Descargas por Tipo

**Endpoints:**
- `GET /api/empleados/matriz-personal/operativos/excel`
- `GET /api/empleados/matriz-personal/administrativos/excel`
- `GET /api/empleados/matriz-personal/cesados/excel`

**Descripción:** Descargan archivos Excel filtrados por tipo específico con todas las columnas correspondientes.

**Diferencias por tipo:**
- **Operativos/Administrativos:** Incluyen columnas de rangos de hijos (0-3, 3-6, 6-9, 9-12)
- **Cesados:** Incluyen columna de fecha de ceses en lugar de rangos de hijos

### Actualización Masiva desde Excel

#### 14. Actualizar Empleados desde Excel

**Endpoint:** `PUT /api/empleados/matriz-personal/actualizar`

**Descripción:** Permite actualizar empleados de forma masiva subiendo un archivo Excel modificado. El sistema detecta automáticamente qué campos cambiaron y actualiza solo esos campos en la base de datos. **Ahora incluye soporte para actualizar datos salariales, de pensiones y bancarios.**

**Query Parameters:**
- `tipo` (required): Tipo de matriz. Valores: `OPERATIVO`, `ADMINISTRATIVO`, `CESADO`

**Body:**
- `archivo` (file): Archivo Excel (.xlsx, .xls) - máximo 10MB

**Headers:**
- `Content-Type: multipart/form-data`

**Flujo de trabajo:**
1. Usuario descarga matriz con endpoint GET
2. Modifica datos en Excel (puede modificar cualquier campo editable)
3. Sube archivo modificado a este endpoint
4. Sistema compara con base de datos
5. Actualiza solo los campos modificados en todas las tablas relacionadas

**Respuesta Exitosa (200):**

```json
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
            "campo": "sueldo_basico",
            "valorAnterior": 2800.00,
            "valorNuevo": 2900.00,
            "tabla": "salarios"
          },
          {
            "campo": "banco",
            "valorAnterior": "BCP",
            "valorNuevo": "BBVA CONTINENTAL",
            "tabla": "informacion_bancaria"
          },
          {
            "campo": "cuenta_cts",
            "valorAnterior": null,
            "valorNuevo": "00110057710731714003",
            "tabla": "informacion_bancaria"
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
```

**Respuesta de Error (400):**
```json
{
  "success": false,
  "message": "No se pudieron procesar empleados del archivo Excel",
  "error": [
    "Fila 8: DNI invalido '1234567'",
    "Fila 12: Error al procesar - Campo requerido faltante"
  ],
  "timestamp": "2025-10-13T15:30:00.000Z"
}
```

**Ejemplo con cURL:**
```bash
curl -X PUT "http://localhost:3001/api/empleados/matriz-personal/actualizar?tipo=OPERATIVO" \
  -F "archivo=@Matriz_Personal_Operativos_Modificado.xlsx"
```

**Ejemplo con Postman:**
1. Method: PUT
2. URL: `http://localhost:3001/api/empleados/matriz-personal/actualizar?tipo=OPERATIVO`
3. Body: form-data
4. Key: `archivo` (tipo: File)
5. Value: Seleccionar archivo Excel

**Campos que se pueden actualizar:**

**Tabla empleados:**
- `apellido_paterno`, `apellido_materno`, `nombres`
- `nacionalidad`, `sexo`, `estado_civil`, `fecha_nacimiento`

**Tabla informacion_laboral:**
- `cargo_ocupacion`, `area`, `ubicacion`, `turno`
- `estado`, `cargo_politica_salarial`
- `fecha_ingreso`, `fecha_ingreso_planilla`, `fecha_ceses` (cesados)

**Tabla contacto:**
- `direccion`, `telefono_movil`

**Tabla documentacion:**
- Todos los documentos (`f16_ficha_registral`, `copia_dni`, etc.)
- Fechas de vencimiento y emisión

**Tabla contratos:**
- Contratos 1-17
- Tipo de contrato (`PLAZO FIJO`, `INDETERMINADO`)

**Tabla informacion_hijos (operativos/administrativos):**
- Rangos de edad: `0_3`, `3_6`, `6_9`, `9_12`

**Tabla salarios (NUEVO v3.4):**
- `sueldo_basico` (remuneración básico)
- `asignacion_familiar`

**Tabla fondos_pension (NUEVO v3.4):**
- `afp_nombre` (AFP)
- `numero_cuspp` (SCUI - SPP)
- `comision_porcentaje` (Comisión)
- `fondo_inversion_spp` (F.I SPP)

**Tabla informacion_bancaria (NUEVO v3.4):**
- `banco` (Banco cuenta de haberes)
- `numero_cuenta` (Cuenta de haberes)
- `cci` (CCI cuenta de haberes)
- `banco_cts` (Banco CTS)
- `cuenta_cts` (Cuenta CTS)
- `cci_cts` (CCI CTS)

**Validaciones:**
- DNI debe existir en base de datos
- Formato de fechas: DD/MM/YYYY
- Tipos de contrato válidos
- Valores numéricos para rangos de hijos
- Valores decimales para salarios y comisiones
- Formato de cuentas bancarias preservado

**Detección inteligente:**
- El sistema detecta automáticamente las columnas de salarios, pensiones y datos bancarios
- No importa el orden exacto de las columnas
- Busca por palabras clave en los headers del Excel

### Tareos - Procesamiento Automático

#### 15. Verificar Conexión Google Drive

**Endpoint:** `GET /api/tareos/drive/verificar-conexion`

**Descripción:** Verifica la conectividad con Google Drive API.

#### 16. Listar Archivos de Tareo

**Endpoint:** `GET /api/tareos/drive/archivos`

**Descripción:** Lista todos los archivos disponibles en la carpeta de Google Drive configurada.

#### 17. Procesar Archivo de Tareo

**Endpoint:** `POST /api/tareos/procesar/:fileId`

**Descripción:** Descarga y procesa un archivo Excel de tareo desde Google Drive, validando datos e insertándolos en la base de datos.

**Respuesta Exitosa (200):**
```json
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
```

## Servicios

### EmpleadoService

**Ubicación:** `src/services/empleado.service.ts`

**Funcionalidades:**
- Obtención de matriz personal completa o filtrada con todos los datos
- Clasificación por tipo de empleado
- Estadísticas y resúmenes
- Actualización masiva desde Excel con soporte para todos los campos
- Integración de datos salariales, pensiones y bancarios

**Métodos principales:**
```typescript
static async obtenerMatrizPersonal(tipoFiltro?: string): Promise<MatrizPersonalResponse>
static async obtenerTiposEmpleado(): Promise<TipoEmpleado[]>
static async obtenerResumenMatrizPersonal(): Promise<ResumenMatrizPersonal>
static async actualizarEmpleadosDesdeExcel(empleados, tipo): Promise<ResumenActualizacionMasiva>
```

**Consultas incluidas en obtenerMatrizPersonal:**
- Datos personales (empleados)
- Información laboral con tipo de empleado
- Contacto
- Documentación
- Contratos ordenados
- Información de hijos
- Información bancaria (haberes y CTS)
- Fondos de pensión (con F.I SPP)
- Salarios vigentes (sueldo básico y asignación familiar)

### ExcelGeneratorService

**Ubicación:** `src/services/excelGenerator.service.ts`

**Funcionalidades:**
- Generación dinámica de archivos Excel con todos los campos
- Formatos personalizados por tipo de empleado
- Estilos y validación de celdas
- Columnas dinámicas según tipo
- Secciones coloreadas por categoría de datos

**Métodos principales:**
```typescript
static async generarMatrizOperativos(datos): Promise<Buffer>
static async generarMatrizAdministrativos(datos): Promise<Buffer>
static async generarMatrizCesados(datos): Promise<Buffer>
```

**Características del Excel generado:**
- Headers con estilos corporativos
- Columnas de contratos dinámicas (1-17)
- Rangos de hijos para operativos/administrativos
- Fecha de ceses para empleados cesados
- Sección de datos salariales (verde claro)
- Sección de sistema de pensiones (amarillo claro)
- Sección de datos bancarios haberes (azul claro)
- Sección de datos bancarios CTS (naranja claro)
- Validación de tipos de datos
- Protección de filas de encabezado
- Anchos de columna optimizados

### ExcelUpdateProcessorService

**Ubicación:** `src/services/excelUpdateProcessor.service.ts`

**Funcionalidades:**
- Procesamiento de archivos Excel para actualización
- Validación de estructura y datos
- Detección de campos modificados en todas las tablas
- Mapeo automático de columnas
- Detección inteligente de columnas de salarios, pensiones y datos bancarios

**Métodos principales:**
```typescript
static async procesarExcelActualizacion(buffer, tipo): Promise<ResultadoProcesamientoExcel>
```

**Características:**
- Detección automática de columnas dinámicas
- Validación de DNI y formatos
- Manejo robusto de errores por fila
- Soporte para 17 contratos dinámicos
- Procesamiento de rangos de edad de hijos
- Validación de fechas múltiples formatos
- Detección inteligente de columnas de salarios por palabras clave
- Detección inteligente de columnas de pensiones por palabras clave
- Detección inteligente de columnas bancarias por palabras clave
- Preservación de formato de números de cuenta

**Detección de columnas nuevas:**
```typescript
// Busca automáticamente en headers:
- "REMUNERACION BASICO" o "REMUNERACION" → remuneracion_basico
- "ASIGNACION FAMILIAR" → asignacion_familiar
- "AFP" → afp
- "SCUI - SPP" o "SPP" → scui_spp
- "Comision" → comision
- "F.I SPP" o "FONDO INVERSION" → fi_spp
- "BANCO CUENTA DE HABERES" → banco_cuenta_haberes
- "CUENTA DE HABERES" → cuenta_haberes
- "CCI CUENTA DE HABERES" → cci_cuenta_haberes
- "BANCO CTS" → banco_cts
- "CUENTA CTS" → cuenta_cts
- "CCI CTS" → cci_cts
```

### GoogleDriveService

**Ubicación:** `src/services/googleDrive.service.ts`

**Funcionalidades:**
- Autenticación con Service Account
- Listado de archivos en carpeta específica
- Descarga de archivos
- Detección de patrones en nombres

### TareoService

**Ubicación:** `src/services/tareo.service.ts`

**Funcionalidades:**
- Procesamiento de archivos de tareo
- Validación de datos
- Inserción masiva en base de datos
- Manejo de errores por registro

### XLSXProcessorService

**Ubicación:** `src/services/xlsxProcessor.service.ts`

**Funcionalidades:**
- Lectura y parsing de archivos Excel
- Detección automática de estructura
- Extracción de datos por columnas
- Validación de formatos

## Tipos y Modelos

### Tipos Principales

**api.types.ts:**
```typescript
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
```

**empleado.types.ts:**
```typescript
interface EmpleadoMatrizPersonal {
  dni: string | null;
  apellido_paterno: string | null;
  // ... otros campos básicos
  
  // Campos de salarios (NUEVO v3.4)
  remuneracion_basico: string | null;
  asignacion_familiar: string | null;
  
  // Campos de pensiones (NUEVO v3.4)
  afp: string | null;
  scui_spp: string | null;
  comision: string | null;
  fi_spp: string | null;
  
  // Campos bancarios (NUEVO v3.4)
  banco_cuenta_haberes: string | null;
  cuenta_haberes: string | null;
  cci_cuenta_haberes: string | null;
  banco_cts: string | null;
  cuenta_cts: string | null;
  cci_cts: string | null;
  
  [key: string]: string | number | null | undefined;
}

interface CambioDetectado {
  campo: string;
  valorAnterior: any;
  valorNuevo: any;
  tabla: string; // Puede ser: empleados, informacion_laboral, contacto, 
                  // documentacion, contratos, informacion_hijos, 
                  // salarios, fondos_pension, informacion_bancaria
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
```

### Modelos de Base de Datos

**Schema Prisma (v3.4):**
- `empleado` - Datos personales básicos
- `informacion_laboral` - Datos laborales y tipo
- `contacto` - Información de contacto
- `documentacion` - Control de documentos
- `contratos` - Historial de contratos
- `informacion_hijos` - Rangos de edad de hijos
- `salarios` - Estructura salarial con historial (ACTUALIZADO v3.4)
- `fondos_pension` - Sistema de pensiones SPP/SNP (ACTUALIZADO v3.4)
- `informacion_bancaria` - Datos bancarios haberes y CTS (ACTUALIZADO v3.4)
- `tipos_empleado` - Catálogo de tipos
- `tareos` - Registro de tareos procesados
- `tareo_empleados` - Detalle de empleados por tareo

## Seguridad Implementada

- **Rate Limiting:** 100 requests por 15 minutos por IP
- **CORS:** Configurado para frontend específico
- **Helmet:** Headers de seguridad automáticos
- **File Upload Validation:** Validación de tipo y tamaño (max 10MB)
- **Error Handling:** Manejo seguro sin exposición de stack traces
- **Environment Variables:** Secrets protegidos
- **Google Drive API:** Autenticación con Service Account
- **SQL Injection Prevention:** Uso de Prisma ORM
- **Data Sanitization:** Validación de datos antes de inserción/actualización

## Formato de Respuestas API

Todas las respuestas siguen el formato estandarizado:

### Respuesta Exitosa
```typescript
{
  success: true,
  message: string,
  data?: any,
  timestamp?: string
}
```

### Respuesta de Error
```typescript
{
  success: false,
  message: string,
  error?: any,
  timestamp?: string
}
```

## Nuevas Funcionalidades v3.4

### Sistema Completo de Información Bancaria

- Separación de cuentas de haberes y CTS
- Campos dedicados para cada tipo de cuenta
- Banco, número de cuenta y CCI para ambos tipos
- Actualización masiva de datos bancarios
- Exportación e importación desde Excel
- Validación de formato de cuentas

### Sistema Completo de Fondos de Pensión

- Campo F.I SPP para fondo de inversión
- Soporte completo para datos de AFP
- Número CUSPP, comisión y tipo de fondo
- Actualización masiva de datos de pensión
- Exportación e importación desde Excel

### Integración de Datos Salariales

- Sueldo básico y asignación familiar en matriz
- Consulta de salarios vigentes
- Actualización masiva de salarios
- Exportación e importación desde Excel
- Historial de cambios salariales

### Mejoras en Procesamiento de Excel

- Detección inteligente de columnas de salarios
- Detección inteligente de columnas de pensiones
- Detección inteligente de columnas bancarias
- Validación de formatos decimales
- Preservación de formato de cuentas
- Manejo robusto de valores nulos

### Sistema de Cambios Auditables Ampliado

- Registro detallado de cambios en todas las tablas
- Identificación de tabla afectada (9 tablas soportadas)
- Valores antes y después del cambio
- Tracking de fila en archivo Excel
- Resumen ejecutivo de actualizaciones
- Tiempo de procesamiento

## Verificación Rápida con curl

```bash
# Health check
curl -X GET http://localhost:3001/api/health/check

# Matriz personal con datos completos
curl -X GET http://localhost:3001/api/empleados/matriz-personal

# Descargar Excel operativos con todos los campos
curl -O -J http://localhost:3001/api/empleados/matriz-personal/operativos/excel

# Actualizar desde Excel (incluyendo salarios, pensiones y datos bancarios)
curl -X PUT "http://localhost:3001/api/empleados/matriz-personal/actualizar?tipo=OPERATIVO" \
  -F "archivo=@matriz_modificada.xlsx"

# Verificar tipos
curl -X GET http://localhost:3001/api/empleados/tipos
```

## Solución de Problemas Comunes

### Error: Puerto en uso
```bash
lsof -ti:3001
kill -9 $(lsof -ti:3001)
```

### Error: Conexión a base de datos
```bash
docker ps
docker-compose restart postgres
```

### Error: Migraciones de Prisma
```bash
yarn db:generate
yarn db:reset
yarn db:seed
```

### Error: Upload de archivos
```bash
# Verificar límite de tamaño (10MB)
# Verificar formato de archivo (.xlsx, .xls)
# Verificar headers Content-Type: multipart/form-data
```

### Error: Google Drive API
```bash
# Verificar credentials.json existe
ls -la credentials.json

# Verificar permisos de carpeta compartida
```

### Error: Campos de salarios/pensiones/bancarios no se actualizan
```bash
# Verificar que el Excel tenga los headers correctos
# Verificar que las columnas estén en el archivo
# Verificar formato de valores decimales (usar punto, no coma)
# Verificar formato de números de cuenta (texto, no número)
```

## Logging y Monitoreo

- **Morgan:** HTTP request logging formato combined
- **Console Logging:** Errores y eventos importantes
- **Development Mode:** Stack traces completos
- **Production Mode:** Logging mínimo y seguro
- **Auditoría de cambios:** Log detallado en actualizaciones masivas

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
- [ ] Validación avanzada de cuentas bancarias
- [ ] Cálculo automático de beneficios según salario
- [ ] Notificaciones de vencimiento de contratos

## Soporte

Para problemas técnicos o dudas sobre la implementación, contactar al equipo de desarrollo de Tecnologías Ecológicas Prisma SAC.

---

**Versión del documento:** 3.4  
**Fecha de actualización:** 13 de Noviembre, 2025  
**Cambios principales v3.4:**
- Sistema completo de información bancaria con CTS
- Sistema completo de fondos de pensión con F.I SPP
- Integración de datos salariales en matriz personal
- Actualización masiva ampliada para todos los campos nuevos
- Detección inteligente de columnas en Excel
- Servicios actualizados con consultas optimizadas
- Tipos nuevos para auditoría de cambios ampliada
- Documentación completa de flujo de actualización con campos nuevos
- Ejemplos actualizados con todos los campos
