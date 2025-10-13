# Backend API - Sistema ERP Prisma SAC

Backend API REST para el Sistema de Planificación de Recursos Empresariales (ERP) de Tecnologías Ecológicas Prisma SAC, módulo de Recursos Humanos.

## Stack Tecnológico

- **Runtime:** Node.js v22+
- **Framework:** Express.js v5.1.0
- **Lenguaje:** TypeScript v5.9.2
- **Base de Datos:** PostgreSQL 15
- **ORM:** Prisma v6.16.2
- **Package Manager:** Yarn v1.22.22
- **Contenedores:** Docker & Docker Compose
- **Type System:** ES Modules

## Package.json

```json
{
	"name": "backend",
	"version": "1.0.0",
	"type": "module",
	"main": "dist/server.js",
	"scripts": {
		"build": "tsc",
		"start": "node dist/server.js",
		"dev": "tsx watch src/server.ts",
		"dev:watch": "ts-node-dev --respawn --transpile-only --watch src src/server.ts",
		"test": "jest",
		"test:watch": "jest --watch",
		"test:coverage": "jest --coverage",
		"db:generate": "prisma generate",
		"db:push": "prisma db push",
		"db:migrate": "prisma migrate dev",
		"db:migrate:prod": "prisma migrate deploy",
		"db:seed": "ts-node prisma/seed/seed.ts",
		"db:studio": "prisma studio",
		"db:reset": "prisma migrate reset",
		"lint": "eslint src/**/*.ts",
		"lint:fix": "eslint src/**/*.ts --fix",
		"clean": "rm -rf dist",
		"postbuild": "npm run db:generate"
	},
	"license": "MIT",
	"dependencies": {
		"@prisma/client": "^6.16.2",
		"bcryptjs": "^3.0.2",
		"compression": "^1.8.1",
		"cors": "^2.8.5",
		"dotenv": "^17.2.2",
		"exceljs": "^4.4.0",
		"express": "^5.1.0",
		"express-rate-limit": "^8.1.0",
		"googleapis": "^160.0.0",
		"helmet": "^8.1.0",
		"jsonwebtoken": "^9.0.2",
		"morgan": "^1.10.1",
		"multer": "^2.0.2",
		"node-fetch": "^3.3.2",
		"prisma": "^6.16.2",
		"validator": "^13.15.15",
		"winston": "^3.17.0",
		"xlsx": "^0.18.5",
		"zod": "^4.1.11"
	},
	"devDependencies": {
		"@types/bcryptjs": "^3.0.0",
		"@types/compression": "^1.8.1",
		"@types/cors": "^2.8.19",
		"@types/exceljs": "^1.3.2",
		"@types/express": "^5.0.3",
		"@types/jest": "^30.0.0",
		"@types/jsonwebtoken": "^9.0.10",
		"@types/morgan": "^1.9.10",
		"@types/multer": "^2.0.0",
		"@types/node": "^24.5.2",
		"@types/node-fetch": "^2.6.13",
		"@types/supertest": "^6.0.3",
		"@types/validator": "^13.15.3",
		"@types/xlsx": "^0.0.36",
		"@typescript-eslint/eslint-plugin": "^8.44.0",
		"@typescript-eslint/parser": "^8.44.0",
		"concurrently": "^9.2.1",
		"eslint": "^9.36.0",
		"eslint-config-prettier": "^10.1.8",
		"eslint-plugin-prettier": "^5.5.4",
		"jest": "^30.1.3",
		"nodemon": "^3.1.10",
		"prettier": "^3.6.2",
		"supertest": "^7.1.4",
		"ts-jest": "^29.4.4",
		"ts-node": "^10.9.2",
		"ts-node-dev": "^2.0.0",
		"tsconfig-paths": "^4.2.0",
		"tsx": "^4.20.5",
		"typescript": "^5.9.2"
	}
}
```

## Prerequisitos

- **Node.js:** v18.0.0 o superior (recomendado v22+)
- **Yarn:** v1.22.22 o superior
- **Docker:** v20.10.0 o superior
- **Docker Compose:** v2.0.0 o superior
- **Git:** v2.40.0 o superior

## Instalación y Configuración

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd erp-prisma/backend
```

### 2. Instalar Dependencias

```bash
yarn install
```

### 3. Configurar Variables de Entorno

```bash
cp .env.example .env
```

### 4. Iniciar Servicios de Base de Datos

Desde el directorio raíz del proyecto:

```bash
docker-compose up -d
```

### 5. Configurar Base de Datos

```bash
yarn db:generate
yarn db:migrate
yarn db:seed
```

### 6. Iniciar Servidor de Desarrollo

```bash
yarn dev
```

## Scripts Disponibles

### Scripts de Desarrollo

- `yarn dev` - Inicia servidor de desarrollo con hot reload usando tsx
- `yarn dev:watch` - Alternativa con ts-node-dev para desarrollo
- `yarn build` - Compila TypeScript a JavaScript
- `yarn start` - Ejecuta servidor de producción
- `yarn clean` - Limpia directorio de build

### Scripts de Base de Datos

- `yarn db:generate` - Genera cliente de Prisma
- `yarn db:push` - Sincroniza schema sin migraciones
- `yarn db:migrate` - Ejecuta migraciones de desarrollo
- `yarn db:migrate:prod` - Ejecuta migraciones de producción
- `yarn db:seed` - Ejecuta seeds de datos de prueba
- `yarn db:studio` - Abre Prisma Studio para administrar BD
- `yarn db:reset` - Resetea base de datos y ejecuta migraciones

### Scripts de Testing y Calidad

- `yarn test` - Ejecuta suite de tests
- `yarn test:watch` - Ejecuta tests en modo watch
- `yarn test:coverage` - Genera reporte de cobertura
- `yarn lint` - Ejecuta ESLint
- `yarn lint:fix` - Corrige errores de linting automáticamente

## Estructura del Proyecto

```
backend/
├── src/
│   ├── config/           # Configuraciones de la aplicación
│   │   └── config.ts     # Variables de entorno centralizadas
│   ├── controllers/      # Controladores de rutas
│   │   ├── empleado.controller.ts
│   │   ├── health.controller.ts
│   │   └── tareo.controller.ts
│   ├── middleware/       # Middlewares personalizados
│   │   ├── errorHandler.ts
│   │   └── rateLimiter.ts
│   ├── routes/           # Definición de rutas API
│   │   ├── empleado.routes.ts
│   │   ├── health.routes.ts
│   │   └── tareo.routes.ts
│   ├── services/         # Lógica de negocio
│   │   ├── empleado.service.ts
│   │   ├── excelGenerator.service.ts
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
│   └── schema.prisma    # Esquema de la base de datos (v3.3)
├── dist/                # Build de producción (auto-generado)
├── .env.example         # Template de variables de entorno
├── package.json         # Configuración del proyecto
├── tsconfig.json        # Configuración de TypeScript
└── README.md           # Documentación del proyecto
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
		"timestamp": "2024-09-24T15:30:00.000Z",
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

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/health/check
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
		"error": null,
		"tablesCount": 13,
		"timestamp": "2024-09-24T15:30:00.000Z"
	}
}
```

**Respuesta con Error (503):**

```json
{
	"success": false,
	"message": "Error de conexión a base de datos",
	"data": {
		"connected": false,
		"responseTime": 0,
		"error": "connect ECONNREFUSED 127.0.0.1:5432",
		"tablesCount": 0,
		"timestamp": "2024-09-24T15:30:00.000Z"
	}
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/health/database
```

### Empleados - Matriz Personal Endpoints

#### 1. Obtener Matriz Personal Completa o Filtrada

**Endpoint:** `GET /api/empleados/matriz-personal`

**Descripción:** Devuelve la matriz personal de empleados. Opcionalmente puede filtrarse por tipo de empleado usando query parameter.

**Query Parameters (Opcionales):**

- `tipo` (string): Tipo de empleado para filtrar. Valores permitidos: `OPERATIVO`, `ADMINISTRATIVO`, `CESADO`

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Matriz personal obtenida exitosamente. 4 empleados encontrados.",
	"data": {
		"empleados": [
			{
				"estado": "PLANILLA",
				"nacionalidad": "PERUANA",
				"sexo": "M",
				"dni": "16801286",
				"apellido_paterno": "GONZALES",
				"apellido_materno": "FARRO",
				"nombres": "CESAR",
				"cargo_ocupacion": "CHOFER DE RESIDUOS INDUSTRIALES",
				"fecha_nacimiento": "7/2/1976",
				"estado_civil": "SOLTERO",
				"area": "OPERACIONES",
				"ubicacion": "SEDAPAL",
				"turno": "",
				"fecha_ingreso": "7/2/2012",
				"fecha_ingreso_planilla": "02/07/2012",
				"direccion": "URB. LAS MORERAS AV.LA PAZ LA PERLA-CALLAO",
				"movil": "999437970",
				"f_16_ficha_registral": "X",
				"decl_jurada_domicilio": "X",
				"copia_dni": "2/11/2028",
				"copia_brevete": "A III-C",
				"fecha_vencimiento_brevete": "23/02/2027",
				"carnet_sanidad": "7/14/2024",
				"ante_policiales_fecha_emision": "5/4/2016",
				"ante_penales_fecha_emision": "6/10/2016",
				"ante_judiciales_fecha_emision": "",
				"curriculum_vitae": "X",
				"alta_sunat": "X",
				"dni_hijos": "X",
				"certificados": "-",
				"anexo_ii_contrato": "X",
				"cargo_politica_salarial": null,
				"tipo_contrato": "INDETERMINADO",
				"vencimiento_contrato": "INDETERMINADO",
				"contrato_1": "INDETERMINADO",
				"contrato_2": "",
				"observacion": "",
				"0_3": 1,
				"3_6": 0,
				"6_9": 0,
				"9_12": 0,
				"fecha_ceses": null
			}
		],
		"maxContratos": 17,
		"totalEmpleados": 4
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplos de uso:**

```bash
# Obtener todos los empleados
curl http://localhost:3001/api/empleados/matriz-personal

# Filtrar por tipo OPERATIVO
curl "http://localhost:3001/api/empleados/matriz-personal?tipo=OPERATIVO"

# Filtrar por tipo ADMINISTRATIVO
curl "http://localhost:3001/api/empleados/matriz-personal?tipo=ADMINISTRATIVO"

# Filtrar por tipo CESADO
curl "http://localhost:3001/api/empleados/matriz-personal?tipo=CESADO"
```

#### 2. Obtener Matriz Personal de Operativos

**Endpoint:** `GET /api/empleados/matriz-personal/operativos`

**Descripción:** Devuelve la matriz personal exclusivamente de empleados tipo OPERATIVO.

**Respuesta Exitosa (200):** Mismo formato que endpoint principal

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/matriz-personal/operativos
```

#### 3. Obtener Matriz Personal de Administrativos

**Endpoint:** `GET /api/empleados/matriz-personal/administrativos`

**Descripción:** Devuelve la matriz personal exclusivamente de empleados tipo ADMINISTRATIVO.

**Respuesta Exitosa (200):** Mismo formato que endpoint principal

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/matriz-personal/administrativos
```

#### 4. Obtener Matriz Personal de Cesados

**Endpoint:** `GET /api/empleados/matriz-personal/cesados`

**Descripción:** Devuelve la matriz personal exclusivamente de empleados tipo CESADO.

**Respuesta Exitosa (200):** Mismo formato que endpoint principal

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/matriz-personal/cesados
```

#### 5. Obtener Tipos de Empleado Disponibles

**Endpoint:** `GET /api/empleados/tipos`

**Descripción:** Devuelve el catálogo de tipos de empleado disponibles en el sistema.

**Respuesta Exitosa (200):**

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
	],
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/tipos
```

#### 6. Obtener Empleado Específico por ID

**Endpoint:** `GET /api/empleados/:id`

**Descripción:** Devuelve los datos completos de un empleado específico identificado por su ID interno.

**Parámetros:**

- `id` (path parameter): ID numérico del empleado

**Respuesta Exitosa (200):** Mismo formato que matriz personal pero con un solo empleado

**Respuesta de Error (404):**

```json
{
	"success": false,
	"message": "No se encontró empleado con ID 999",
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Respuesta de Error (400):**

```json
{
	"success": false,
	"message": "ID de empleado inválido. Debe ser un número.",
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/1
```

#### 7. Obtener Solo Empleados Activos

**Endpoint:** `GET /api/empleados/activos`

**Descripción:** Filtra y devuelve solo los empleados que tienen estado laboral "ACTIVO" en su información laboral.

**Respuesta Exitosa (200):** Mismo formato que matriz personal completa

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/activos
```

#### 8. Obtener Empleados por Área

**Endpoint:** `GET /api/empleados/por-area`

**Descripción:** Filtra empleados por área de trabajo. Realiza búsqueda case-insensitive y permite coincidencias parciales.

**Query Parameters:**

- `area` (required): Nombre del área o parte del nombre (ej: "OPERACIONES", "ADMIN", "opera")

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Empleados del área \"OPERACIONES\" obtenidos exitosamente. 2 empleados encontrados.",
	"data": {
		"empleados": [],
		"maxContratos": 17,
		"totalEmpleados": 2
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Respuesta de Error (400):**

```json
{
	"success": false,
	"message": "Parámetro \"area\" es requerido y debe ser una cadena de texto",
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplos de uso:**

```bash
# Buscar área exacta
curl "http://localhost:3001/api/empleados/por-area?area=OPERACIONES"

# Buscar área parcial
curl "http://localhost:3001/api/empleados/por-area?area=admin"
```

#### 9. Obtener Resumen Estadístico de Matriz Personal

**Endpoint:** `GET /api/empleados/matriz-personal/resumen`

**Descripción:** Proporciona estadísticas agregadas y distribución demográfica de todos los empleados en el sistema.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Resumen de matriz personal obtenido exitosamente",
	"data": {
		"totalEmpleados": 4,
		"maxContratos": 17,
		"distribuciones": {
			"porArea": {
				"OPERACIONES": 2,
				"TECNOLOGIA": 1,
				"RECURSOS HUMANOS": 1
			},
			"porSexo": {
				"Masculino": 3,
				"Femenino": 1
			},
			"porEstadoCivil": {
				"CASADO": 1,
				"SOLTERA": 1,
				"SOLTERO": 1,
				"DIVORCIADO": 1
			}
		},
		"estadisticas": {
			"empleadosConHijos": 3,
			"porcentajeConHijos": 75,
			"promedioContratosActivosPorEmpleado": 1.75
		}
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/matriz-personal/resumen
```

### Descargas de Excel - Matriz Personal

#### 10. Descargar Matriz Personal en Excel

**Endpoint:** `GET /api/empleados/matriz-personal/excel`

**Descripción:** Genera y descarga un archivo Excel con la matriz personal completa o filtrada por tipo.

**Query Parameters (Opcionales):**

- `tipo` (string): Tipo de empleado para filtrar. Valores permitidos: `OPERATIVO`, `ADMINISTRATIVO`, `CESADO`

**Respuesta Exitosa (200):**

- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="Matriz_Personal_Completa.xlsx"` (o según tipo)
- Archivo Excel descargable

**Ejemplos de uso:**

```bash
# Descargar matriz completa
curl -O -J http://localhost:3001/api/empleados/matriz-personal/excel

# Descargar solo operativos
curl -O -J "http://localhost:3001/api/empleados/matriz-personal/excel?tipo=OPERATIVO"

# Descargar solo administrativos
curl -O -J "http://localhost:3001/api/empleados/matriz-personal/excel?tipo=ADMINISTRATIVO"

# Descargar solo cesados
curl -O -J "http://localhost:3001/api/empleados/matriz-personal/excel?tipo=CESADO"
```

#### 11. Descargar Matriz de Operativos en Excel

**Endpoint:** `GET /api/empleados/matriz-personal/operativos/excel`

**Descripción:** Genera y descarga un archivo Excel exclusivamente con empleados tipo OPERATIVO.

**Respuesta Exitosa (200):**

- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="Matriz_Personal_Operativos.xlsx"`
- Archivo Excel descargable

**Formato Excel:**

- Título: "MATRIZ DE DATOS PERSONAL OPERATIVO"
- Encabezados con colores específicos por sección
- Columnas de rangos de edad de hijos (0-3, 3-6, 6-9, 9-12)
- Sin columna de fecha de ceses

**Ejemplo de uso:**

```bash
curl -O -J http://localhost:3001/api/empleados/matriz-personal/operativos/excel
```

#### 12. Descargar Matriz de Administrativos en Excel

**Endpoint:** `GET /api/empleados/matriz-personal/administrativos/excel`

**Descripción:** Genera y descarga un archivo Excel exclusivamente con empleados tipo ADMINISTRATIVO.

**Respuesta Exitosa (200):**

- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="Matriz_Personal_Administrativos.xlsx"`
- Archivo Excel descargable

**Formato Excel:** Mismo formato que operativos

**Ejemplo de uso:**

```bash
curl -O -J http://localhost:3001/api/empleados/matriz-personal/administrativos/excel
```

#### 13. Descargar Matriz de Cesados en Excel

**Endpoint:** `GET /api/empleados/matriz-personal/cesados/excel`

**Descripción:** Genera y descarga un archivo Excel exclusivamente con empleados tipo CESADO.

**Respuesta Exitosa (200):**

- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="Matriz_Personal_Cesados.xlsx"`
- Archivo Excel descargable

**Formato Excel:**

- Título: "MATRIZ DE DATOS PERSONAL CESADO"
- Encabezados con colores específicos por sección
- NO incluye columnas de rangos de edad de hijos
- Incluye columna de FECHA CESES (fondo rojo)

**Ejemplo de uso:**

```bash
curl -O -J http://localhost:3001/api/empleados/matriz-personal/cesados/excel
```

### Tareos - Configuración y Procesamiento

#### 14. Obtener Todas las Configuraciones de Tareo

**Endpoint:** `GET /api/tareos/configuracion`

**Descripción:** Devuelve todas las configuraciones de tareo creadas en el sistema.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "3 configuraciones de tareo encontradas",
	"data": [
		{
			"id": 1,
			"drive_folder_id": "1Abc123xyz",
			"patron_archivo": ".*\\.(xlsx|XLSX)$",
			"activo": true,
			"created_at": "2024-09-24T10:00:00.000Z",
			"updated_at": "2024-09-24T10:00:00.000Z"
		}
	],
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/configuracion
```

#### 15. Obtener Configuración Activa

**Endpoint:** `GET /api/tareos/configuracion/activa`

**Descripción:** Devuelve la configuración de tareo actualmente activa.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Configuración activa obtenida exitosamente",
	"data": {
		"id": 1,
		"drive_folder_id": "1Abc123xyz",
		"patron_archivo": ".*\\.(xlsx|XLSX)$",
		"activo": true,
		"created_at": "2024-09-24T10:00:00.000Z",
		"updated_at": "2024-09-24T10:00:00.000Z"
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/configuracion/activa
```

#### 16. Crear Nueva Configuración de Tareo

**Endpoint:** `POST /api/tareos/configuracion`

**Descripción:** Crea una nueva configuración de tareo para sincronización con Google Drive.

**Body (JSON):**

```json
{
	"drive_folder_id": "1Abc123xyz",
	"patron_archivo": ".*\\.(xlsx|XLSX)$",
	"activo": true
}
```

**Respuesta Exitosa (201):**

```json
{
	"success": true,
	"message": "Configuración de tareo creada exitosamente",
	"data": {
		"id": 2,
		"drive_folder_id": "1Abc123xyz",
		"patron_archivo": ".*\\.(xlsx|XLSX)$",
		"activo": true,
		"created_at": "2024-09-24T15:30:00.000Z",
		"updated_at": "2024-09-24T15:30:00.000Z"
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl -X POST http://localhost:3001/api/tareos/configuracion \
  -H "Content-Type: application/json" \
  -d '{
    "drive_folder_id": "1Abc123xyz",
    "patron_archivo": ".*\\.(xlsx|XLSX)$",
    "activo": true
  }'
```

#### 17. Actualizar Configuración de Tareo

**Endpoint:** `PUT /api/tareos/configuracion/:id`

**Descripción:** Actualiza una configuración de tareo existente.

**Parámetros:**

- `id` (path parameter): ID de la configuración

**Body (JSON):**

```json
{
	"activo": false
}
```

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Configuración actualizada exitosamente",
	"data": {
		"id": 1,
		"drive_folder_id": "1Abc123xyz",
		"patron_archivo": ".*\\.(xlsx|XLSX)$",
		"activo": false,
		"created_at": "2024-09-24T10:00:00.000Z",
		"updated_at": "2024-09-24T15:30:00.000Z"
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl -X PUT http://localhost:3001/api/tareos/configuracion/1 \
  -H "Content-Type: application/json" \
  -d '{"activo": false}'
```

#### 18. Eliminar Configuración de Tareo

**Endpoint:** `DELETE /api/tareos/configuracion/:id`

**Descripción:** Elimina una configuración de tareo del sistema.

**Parámetros:**

- `id` (path parameter): ID de la configuración

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Configuración eliminada exitosamente",
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl -X DELETE http://localhost:3001/api/tareos/configuracion/1
```

#### 19. Verificar Conexión con Google Drive

**Endpoint:** `GET /api/tareos/drive/verificar-conexion`

**Descripción:** Verifica que el sistema pueda conectarse correctamente con Google Drive.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Conexión con Google Drive exitosa",
	"data": {
		"conectado": true
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/drive/verificar-conexion
```

#### 20. Detectar Archivos de Tareo en Drive

**Endpoint:** `GET /api/tareos/drive/detectar-archivos`

**Descripción:** Escanea la carpeta de Google Drive y detecta archivos válidos de tareo.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "5 archivos de tareo detectados en Google Drive",
	"data": {
		"archivos": [
			{
				"nombre": "Puente Piedra Turno Dia Agosto 2025.xlsx",
				"ubicacion": "PUENTE PIEDRA",
				"turno": "DIA",
				"mes_anio": "2025-08",
				"drive_id": "1xyzAbc123",
				"drive_url": "https://drive.google.com/file/d/1xyzAbc123"
			}
		],
		"totalDetectados": 5
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/drive/detectar-archivos
```

#### 21. Identificar Archivos Pendientes de Procesamiento

**Endpoint:** `GET /api/tareos/drive/archivos-pendientes`

**Descripción:** Identifica archivos de tareo en Drive que aún no han sido procesados.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "3 archivos pendientes de procesamiento identificados",
	"data": {
		"archivos_pendientes": [
			{
				"nombre": "Puente Piedra Turno Dia Agosto 2025.xlsx",
				"ubicacion": "PUENTE PIEDRA",
				"turno": "DIA",
				"mes_anio": "2025-08",
				"drive_id": "1xyzAbc123",
				"drive_url": "https://drive.google.com/file/d/1xyzAbc123"
			}
		],
		"total_pendientes": 3,
		"ubicaciones_detectadas": ["PUENTE PIEDRA", "BASE SAN ANTONIO"],
		"meses_detectados": ["2025-08", "2025-09"]
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/drive/archivos-pendientes
```

#### 22. Obtener Información de Carpeta de Drive

**Endpoint:** `GET /api/tareos/drive/info-carpeta`

**Descripción:** Obtiene información detallada de la carpeta de Google Drive configurada.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Información de carpeta de Drive obtenida exitosamente",
	"data": {
		"id": "1Abc123xyz",
		"nombre": "Tareos 2025",
		"totalArchivos": 15
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/drive/info-carpeta
```

#### 23. Procesar Archivo Individual de Tareo

**Endpoint:** `POST /api/tareos/procesar-archivo/:drive_id`

**Descripción:** Procesa un archivo específico de tareo desde Google Drive, descargándolo, parseándolo e insertando los datos en la base de datos.

**Parámetros:**

- `drive_id` (path parameter): ID del archivo en Google Drive

**Body (JSON - Opcional):**

```json
{
	"forzar_reproceso": false
}
```

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Archivo procesado exitosamente: 25 empleados insertados",
	"data": {
		"success": true,
		"tareo_id": 1,
		"mensaje": "Archivo procesado exitosamente: 25 empleados insertados",
		"detalles": {
			"archivo_info": {
				"nombre": "Puente Piedra Turno Dia Agosto 2025.xlsx",
				"tamaño": 45678,
				"drive_id": "1xyzAbc123",
				"ubicacion": "PUENTE PIEDRA",
				"turno": "DIA",
				"mes_anio": "2025-08"
			},
			"procesamiento": {
				"total_filas_procesadas": 30,
				"empleados_validos": 25,
				"empleados_con_errores": 5,
				"campos_detectados": ["dni", "nombres", "dias_trabajados", "zona"],
				"tiempo_procesamiento_ms": 3450
			},
			"base_datos": {
				"empleados_insertados": 25,
				"empleados_actualizados": 0
			}
		}
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl -X POST http://localhost:3001/api/tareos/procesar-archivo/1xyzAbc123 \
  -H "Content-Type: application/json" \
  -d '{"forzar_reproceso": false}'
```

#### 24. Probar Parseo de Nombre de Archivo

**Endpoint:** `POST /api/tareos/parsear-archivo`

**Descripción:** Prueba el parseo de un nombre de archivo de tareo sin procesar el archivo completo.

**Body (JSON):**

```json
{
	"nombre_archivo": "Puente Piedra Turno Dia Agosto 2025.xlsx"
}
```

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "Archivo parseado exitosamente",
	"data": {
		"nombre_original": "Puente Piedra Turno Dia Agosto 2025.xlsx",
		"info_parseada": {
			"nombre": "Puente Piedra Turno Dia Agosto 2025.xlsx",
			"ubicacion": "PUENTE PIEDRA",
			"turno": "DIA",
			"mes_anio": "2025-08",
			"drive_id": "",
			"drive_url": ""
		},
		"es_valido": true
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl -X POST http://localhost:3001/api/tareos/parsear-archivo \
  -H "Content-Type: application/json" \
  -d '{"nombre_archivo": "Puente Piedra Turno Dia Agosto 2025.xlsx"}'
```

#### 25. Obtener Ubicaciones Disponibles

**Endpoint:** `GET /api/tareos/ubicaciones`

**Descripción:** Devuelve una lista de todas las ubicaciones distintas registradas en la base de datos.

**Respuesta Exitosa (200):**

```json
{
	"success": true,
	"message": "5 ubicaciones encontradas",
	"data": [
		"BASE SAN ANTONIO",
		"PUENTE PIEDRA",
		"SEDAPAL",
		"CENTRO LIMA",
		"CALLAO"
	],
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/tareos/ubicaciones
```

## Variables de Entorno

Configurar las siguientes variables en el archivo `.env`:

```env
# Configuración del servidor
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

# Base de datos PostgreSQL
DATABASE_URL="postgresql://erp_user:erp_password_2024@localhost:5432/erp_prisma_db"

# Autenticación (futuras implementaciones)
JWT_SECRET=tu_jwt_secret_super_secreto_aqui_2024
JWT_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Configuración de Prisma
PRISMA_QUERY_LOG=true
PRISMA_INFO_LOG=false
PRISMA_WARN_LOG=true
PRISMA_ERROR_LOG=true

# Google Drive API
GOOGLE_CREDENTIALS_PATH=./credentials.json
```

## Servicios Docker

### PostgreSQL Database

- **Puerto:** 5432
- **Usuario:** erp_user
- **Contraseña:** erp_password_2024
- **Base de datos:** erp_prisma_db

### pgAdmin Interface

- **URL:** http://localhost:8080
- **Email:** admin@tecnologiasprisma.com
- **Contraseña:** admin123

### Comandos Docker Útiles

```bash
# Iniciar servicios
docker-compose up -d

# Ver estado de contenedores
docker-compose ps

# Ver logs de PostgreSQL
docker-compose logs postgres

# Reiniciar servicios
docker-compose restart

# Detener servicios
docker-compose down
```

## Pruebas de Funcionamiento

### 1. Verificación Rápida con curl

```bash
# Test health check
curl -X GET http://localhost:3001/api/health/check

# Test database connection
curl -X GET http://localhost:3001/api/health/database

# Test matriz personal completa
curl -X GET http://localhost:3001/api/empleados/matriz-personal

# Test matriz personal operativos
curl -X GET http://localhost:3001/api/empleados/matriz-personal/operativos

# Test tipos de empleado
curl -X GET http://localhost:3001/api/empleados/tipos

# Test descarga Excel operativos
curl -O -J http://localhost:3001/api/empleados/matriz-personal/operativos/excel
```

### 2. Verificación con Navegador

Abrir en el navegador:

- http://localhost:3001/api/health/check
- http://localhost:3001/api/health/database
- http://localhost:3001/api/empleados/matriz-personal
- http://localhost:3001/api/empleados/tipos

### 3. Verificación con Herramientas GUI

- **Postman:** Importar endpoints para testing
- **Insomnia:** Crear workspace para API testing
- **Thunder Client:** Extensión de VSCode

## Datos de Prueba

El seed incluye 4 empleados de prueba con datos completos distribuidos por tipo:

### Empleados OPERATIVOS (2)

1. **CESAR GONZALES (16801286)**

   - Área: OPERACIONES
   - Estado: PLANILLA
   - Ubicación: SEDAPAL
   - Tipo: OPERATIVO

2. **CARLOS ALBERTO MENDOZA (11223344)**
   - Área: OPERACIONES
   - Estado: ACTIVO
   - Tipo: OPERATIVO

### Empleados ADMINISTRATIVOS (1)

3. **MARIA FERNANDA RODRIGUEZ (87654321)**
   - Área: RECURSOS HUMANOS
   - Estado: ACTIVO
   - Tipo: ADMINISTRATIVO

### Empleados por Clasificar (1)

4. **JUAN CARLOS GARCIA (12345678)**
   - Área: TECNOLOGIA
   - Estado: ACTIVO

## Seguridad Implementada

- **Rate Limiting:** 100 requests por 15 minutos por IP
- **CORS:** Configurado para frontend específico
- **Helmet:** Headers de seguridad automáticos
- **Error Handling:** Manejo seguro de errores sin exposición de stack traces en producción
- **Environment Variables:** Secrets manejados via variables de entorno
- **Google Drive API:** Autenticación mediante Service Account con credenciales protegidas

## Formato de Respuestas API

Todas las respuestas de la API siguen el siguiente formato estandarizado:

### Respuesta Exitosa

```typescript
interface ApiResponse<T = any> {
	success: true;
	message: string;
	data?: T;
	timestamp?: string;
}
```

### Respuesta de Error

```typescript
interface ApiErrorResponse {
	success: false;
	message: string;
	error?: any;
	timestamp?: string;
}
```

## Nuevas Funcionalidades v3.3

### Clasificación por Tipo de Empleado

- Tabla catálogo `tipos_empleado` con 3 tipos predefinidos
- Relación N:1 entre `informacion_laboral` y `tipos_empleado`
- Endpoints dedicados por tipo: operativos, administrativos, cesados
- Filtrado mediante query parameter `?tipo=OPERATIVO`

### Generación de Excel Personalizada

- Servicio `ExcelGeneratorService` con ExcelJS
- Matrices diferenciadas por tipo con formatos específicos
- Operativos/Administrativos: incluyen rangos de edad de hijos
- Cesados: incluyen fecha de ceses, sin rangos de hijos
- Descarga directa desde endpoints dedicados

### Procesamiento Automático de Tareos

- Integración completa con Google Drive API
- Detección automática de archivos mediante patrones
- Procesamiento XLSX con detección inteligente de columnas
- Validación y mapeo automático de empleados
- Inserción masiva en base de datos con auditoría

## Solución de Problemas Comunes

### Error: Puerto en uso

```bash
# Verificar que proceso usa el puerto 3001
lsof -ti:3001

# Matar proceso si es necesario
kill -9 $(lsof -ti:3001)

# O cambiar puerto en .env
PORT=3002
```

### Error: Conexión a base de datos

```bash
# Verificar que Docker esté corriendo
docker ps

# Reiniciar servicios de BD
docker-compose restart postgres

# Verificar conectividad
docker exec erp_postgres pg_isready -U erp_user -d erp_prisma_db
```

### Error: Migraciones de Prisma

```bash
# Regenerar cliente
yarn db:generate

# Resetear y ejecutar migraciones
yarn db:reset

# Ejecutar seed actualizado
yarn db:seed
```

### Error: Google Drive API

```bash
# Verificar que credentials.json existe
ls -la credentials.json

# Verificar permisos de la carpeta
# La carpeta debe estar compartida con el Service Account email

# Probar conexión
curl http://localhost:3001/api/tareos/drive/verificar-conexion
```

### Error: Tipos de datos incorrectos

```bash
# Verificar schema actualizado
cat prisma/schema.prisma | grep tipos_empleado -A 10

# Limpiar cache de Prisma
rm -rf node_modules/.prisma
yarn db:generate
```

### Error: Dependencias

```bash
# Limpiar cache de yarn
yarn cache clean

# Reinstalar dependencias
rm -rf node_modules yarn.lock
yarn install
```

## Logging y Monitoreo

- **Morgan:** HTTP request logging en formato combined
- **Console Logging:** Errores y eventos importantes
- **Development Mode:** Stack traces completos e información detallada
- **Production Mode:** Logging mínimo y seguro

## Próximos Desarrollos

- [ ] Autenticación JWT completa
- [ ] Endpoints CRUD completos para empleados
- [ ] Sistema de roles y permisos
- [ ] Upload de archivos de documentación
- [ ] Generación de reportes avanzados (planillas, boletas)
- [ ] Integración con SUNAT para declaraciones
- [ ] Tests unitarios e integración completos
- [ ] Documentación Swagger/OpenAPI
- [ ] CI/CD pipeline automatizado
- [ ] Monitoreo con métricas en tiempo real

## Soporte

Para problemas técnicos o dudas sobre la implementación, contactar al equipo de desarrollo de Tecnologías Ecológicas Prisma SAC.

**Versión del documento:** 3.3
**Fecha de actualización:** 12 de Octubre, 2025
**Cambios principales:**

- Nuevos endpoints de clasificación por tipo de empleado
- Endpoints de descarga de Excel por tipo
- Documentación completa de procesamiento de tareos
- Actualización de respuestas con v3.3 del esquema

```

```
