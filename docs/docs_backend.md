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
		"express": "^5.1.0",
		"express-rate-limit": "^8.1.0",
		"helmet": "^8.1.0",
		"jsonwebtoken": "^9.0.2",
		"morgan": "^1.10.1",
		"multer": "^2.0.2",
		"prisma": "^6.16.2",
		"validator": "^13.15.15",
		"winston": "^3.17.0",
		"zod": "^4.1.11"
	},
	"devDependencies": {
		"@types/bcryptjs": "^3.0.0",
		"@types/compression": "^1.8.1",
		"@types/cors": "^2.8.19",
		"@types/express": "^5.0.3",
		"@types/jest": "^30.0.0",
		"@types/jsonwebtoken": "^9.0.10",
		"@types/morgan": "^1.9.10",
		"@types/multer": "^2.0.0",
		"@types/node": "^24.5.2",
		"@types/supertest": "^6.0.3",
		"@types/validator": "^13.15.3",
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
- `yarn db:seed` - Ejecuta seeds de datos de prueba (ACTUALIZADO)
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
│   │   └── health.controller.ts
│   ├── middleware/       # Middlewares personalizados
│   │   ├── errorHandler.ts
│   │   └── rateLimiter.ts
│   ├── routes/           # Definición de rutas API
│   │   └── health.routes.ts
│   ├── services/         # Lógica de negocio
│   ├── types/            # Tipos y interfaces TypeScript
│   │   └── api.types.ts
│   ├── utils/            # Utilidades y helpers
│   └── server.ts         # Punto de entrada de la aplicación
├── prisma/
│   ├── migrations/       # Migraciones de base de datos
│   ├── seed/            # Scripts de seed para datos de prueba
│   └── schema.prisma    # Esquema de la base de datos (ACTUALIZADO v2.0)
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
		"tablesCount": 8,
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

#### 1. Obtener Matriz Personal Completa (ACTUALIZADO v2.0)

**Endpoint:** `GET /api/empleados/matriz-personal`

**Descripción:** Devuelve todos los empleados con sus datos completos en formato de matriz personal operativa, incluyendo información personal, laboral, contratos, documentación e información familiar con campos corregidos.

**Respuesta Exitosa (200) - FORMATO ACTUALIZADO:**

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
				"f_16_ficha_registral": true,
				"decl_jurada_domicilio": true,
				"copia_dni": "2/11/2028",
				"copia_brevete": "A III-C",
				"fecha_vencimiento_brevete": "23/02/2027",
				"carnet_sanidad": "7/14/2024",
				"ante_policiales_fecha_emision": "5/4/2016",
				"ante_penales_fecha_emision": "6/10/2016",
				"ante_judiciales_fecha_emision": "",
				"curriculum_vitae": true,
				"alta_sunat": true,
				"dni_hijos": true,
				"certificados": "-",
				"anexo_ii_contrato": true,
				"tipo_contrato": "INDETERMINADO",
				"vencimiento_contrato": "INDETERMINADO",
				"contrato_1": "INDETERMINADO",
				"contrato_2": "",
				"contrato_3": "",
				"contrato_4": "",
				"contrato_5": "",
				"contrato_6": "",
				"contrato_7": "",
				"contrato_8": "",
				"contrato_9": "",
				"contrato_10": "",
				"contrato_11": "",
				"contrato_12": "",
				"contrato_13": "",
				"contrato_14": "",
				"contrato_15": "",
				"contrato_16": "",
				"contrato_17": "",
				"observacion": "",
				"0_3": 1,
				"3_6": 0,
				"6_9": 0,
				"9_12": 0
			}
		],
		"maxContratos": 17,
		"totalEmpleados": 4
	},
	"timestamp": "2024-09-24T15:30:00.000Z"
}
```

**Campos Actualizados en v2.0:**

- `f_16_ficha_registral` - Nombre con guion bajo
- `copia_dni` - Ahora devuelve fecha de entrega (ej: "2/11/2028")
- `copia_brevete` - Ahora devuelve tipo de brevete (ej: "A III-C")
- `carnet_sanidad` - Ahora devuelve fecha de emisión (ej: "7/14/2024")
- `ante_*_fecha_emision` - Nuevos campos con fechas específicas
- `certificados` - Ahora devuelve texto descriptivo (ej: "-", "Certificados IT")
- `anexo_ii_contrato` - Ahora boolean en lugar de string
- `contrato_1` a `contrato_17` - Formato extendido de contratos
- `0_3`, `3_6`, `6_9`, `9_12` - Formato de hijos con guiones bajos

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/matriz-personal
```

#### 2. Obtener Empleado Específico por ID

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

#### 3. Obtener Solo Empleados Activos

**Endpoint:** `GET /api/empleados/activos`

**Descripción:** Filtra y devuelve solo los empleados que tienen estado laboral "ACTIVO" o "PLANILLA" en su información laboral.

**Respuesta Exitosa (200):** Mismo formato que matriz personal completa

**Ejemplo de uso:**

```bash
curl http://localhost:3001/api/empleados/activos
```

#### 4. Obtener Empleados por Área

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
    "empleados": [...],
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

#### 5. Obtener Resumen Estadístico de Matriz Personal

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

# Test matriz personal (ACTUALIZADO)
curl -X GET http://localhost:3001/api/empleados/matriz-personal
```

### 2. Verificación con Navegador

Abrir en el navegador:

- http://localhost:3001/api/health/check
- http://localhost:3001/api/health/database
- http://localhost:3001/api/empleados/matriz-personal

### 3. Verificación con Herramientas GUI

- **Postman:** Importar endpoints para testing
- **Insomnia:** Crear workspace para API testing
- **Thunder Client:** Extensión de VSCode

## Datos de Prueba (ACTUALIZADO v2.0)

El seed incluye 4 empleados de prueba con datos completos:

### 1. CESAR GONZALES (16801286)

- **Área:** OPERACIONES
- **Estado:** PLANILLA
- **Ubicación:** SEDAPAL
- **Documentación:** Todos los campos con fechas específicas
- **Hijos:** 1 hijo entre 0-3 años
- **Contratos:** 1 contrato INDETERMINADO

### 2. JUAN CARLOS GARCIA (12345678)

- **Área:** TECNOLOGIA
- **Estado:** ACTIVO
- **Contratos:** 2 contratos (historial completo)
- **Hijos:** 2 hijos (0-3 y 6-9)

### 3. MARIA FERNANDA RODRIGUEZ (87654321)

- **Área:** RECURSOS HUMANOS
- **Estado:** ACTIVO
- **Hijos:** Sin hijos

### 4. CARLOS ALBERTO MENDOZA (11223344)

- **Área:** OPERACIONES
- **Estado:** ACTIVO
- **Contratos:** 3 contratos (historial completo)
- **Hijos:** 2 hijos (3-6 y 9-12)

## Seguridad Implementada

- **Rate Limiting:** 100 requests por 15 minutos por IP
- **CORS:** Configurado para frontend específico
- **Helmet:** Headers de seguridad automáticos
- **Error Handling:** Manejo seguro de errores sin exposición de stack traces en producción
- **Environment Variables:** Secrets manejados via variables de entorno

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
	error?: any; // Solo en desarrollo
	timestamp?: string;
}
```

## Cambios en v2.0

### Estructura de Base de Datos

- **Tabla documentación:** Tipos de datos corregidos para fechas específicas
- **Nuevos campos:** `ante_*_fecha_emision` para fechas de antecedentes
- **Campos modificados:** `copia_dni`, `copia_brevete`, `carnet_sanidad`, `certificados`

### Formato de Respuesta API

- **Nombres de campos:** Actualizados para coincidir con estructura real
- **Tipos de datos:** Fechas formateadas correctamente según campo
- **Contratos extendidos:** Hasta `contrato_17`
- **Campos de hijos:** Formato `0_3`, `3_6`, `6_9`, `9_12`

### Datos de Prueba

- **CESAR GONZALES:** Agregado como empleado de referencia
- **Datos completos:** Todos los empleados con información en todas las tablas
- **Fechas reales:** Documentación con fechas específicas de entrega/emisión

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

### Error: Tipos de datos incorrectos

```bash
# Verificar schema actualizado
cat prisma/schema.prisma | grep documentacion -A 20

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
- [ ] Endpoints CRUD para empleados
- [ ] Sistema de roles y permisos
- [ ] Upload de archivos
- [ ] Generación de reportes
- [ ] Integración con servicios externos
- [ ] Tests unitarios e integración
- [ ] Documentación Swagger/OpenAPI
- [ ] CI/CD pipeline
- [ ] Monitoreo con métricas

## Soporte

Para problemas técnicos o dudas sobre la implementación, contactar al equipo de desarrollo de Tecnologías Ecológicas Prisma SAC.

**Versión del documento:** 2.0  
**Fecha de actualización:** 24 de Septiembre, 2024  
**Cambios principales:** Actualización de tipos de datos y formato de respuesta API
