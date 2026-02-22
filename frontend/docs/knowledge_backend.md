# ERP Prisma SAC - API Documentation

**Sistema de Recursos Humanos - Backend API**
**Tecnologías Ecológicas Prisma SAC**

---

## 📋 Table of Contents

1. [General Information](#general-information)
2. [Technology Stack](#technology-stack)
3. [Architecture Overview](#architecture-overview)
4. [API Base URL](#api-base-url)
5. [Response Format](#response-format)
6. [Error Handling](#error-handling)
7. [API Endpoints](#api-endpoints)
   - [Health Check](#1-health-check)
   - [Employees (Empleados)](#2-employees-empleados)
   - [Timekeeping (Tareos)](#3-timekeeping-tareos)
   - [Payroll (Pagos)](#4-payroll-pagos)
   - [Payment Slips (Boletas de Pago)](#5-payment-slips-boletas-de-pago)
8. [Data Models](#data-models)
9. [Important Business Rules](#important-business-rules)
10. [Date Formats](#date-formats)

---

## General Information

This API provides a complete Human Resources management system with the following capabilities:

- **Employee Management**: Complete employee lifecycle (CRUD, bulk operations, termination)
- **Timekeeping**: Monthly attendance tracking with Google Drive integration
- **Payroll Processing**: Automated monthly payroll calculation
- **Payment Slips**: Individual and bulk payment slip generation

**API Version**: 1.0.0
**Base URL**: `http://localhost:3001/api`
**Environment**: Development/Production
**Database**: PostgreSQL with Prisma ORM

---

## Technology Stack

- **Runtime**: Node.js with TypeScript (ES2022)
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma Client
- **Security**: Helmet, CORS, Rate Limiting
- **Excel Processing**: xlsx, ExcelJS
- **External Integration**: Google Drive API

---

## Architecture Overview

### MVC Pattern

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐      ┌──────────────┐
│   Client    │─────▶│ Controllers  │─────▶│  Services   │─────▶│  Database    │
│ (Frontend)  │◀─────│  (Routes)    │◀─────│ (Business)  │◀─────│ (PostgreSQL) │
└─────────────┘      └──────────────┘      └─────────────┘      └──────────────┘
```

### Layers

1. **Routes**: Define HTTP endpoints
2. **Controllers**: Handle requests, validate inputs, format responses
3. **Services**: Business logic, data processing, calculations
4. **Database**: Prisma ORM for data persistence

---

## API Base URL

**Development**: `http://localhost:3001/api`
**Production**: `https://your-domain.com/api`

All endpoints are prefixed with `/api`.

---

## Response Format

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully"
}
```

### Error Response

```json
{
  "success": false,
  "error": "Error description",
  "message": "User-friendly error message"
}
```

### HTTP Status Codes

- `200 OK`: Successful GET request
- `201 Created`: Successful POST request (resource created)
- `400 Bad Request`: Invalid input parameters
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

---

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Technical error details",
  "message": "User-friendly message in Spanish"
}
```

Common error scenarios:
- Invalid DNI format
- Missing required fields
- Resource not found
- Database errors
- External API failures (Google Drive)

---

## API Endpoints

---

## 1. Health Check

### 1.1 Check API Status

**GET** `/api/health/check`

Check if the API is running.

**Response** (200):
```json
{
  "success": true,
  "message": "API funcionando correctamente",
  "timestamp": "2026-02-15T10:30:00.000Z"
}
```

### 1.2 Check Database Connection

**GET** `/api/health/database`

Check database connectivity.

**Response** (200):
```json
{
  "success": true,
  "message": "Base de datos conectada correctamente",
  "database": "Connected"
}
```

---

## 2. Employees (Empleados)

### 2.1 Get Personnel Matrix

**GET** `/api/empleados/matriz-personal`

Get complete personnel matrix with all employees.

**Query Parameters**:
- `tipo` (optional): Filter by employee type
  - `OPERATIVO`: Operations staff
  - `ADMINISTRATIVO`: Administrative staff
  - `CESADO`: Terminated employees

**Example**:
```bash
GET /api/empleados/matriz-personal?tipo=OPERATIVO
```

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "dni": "12345678",
      "apellido_paterno": "PEREZ",
      "apellido_materno": "GARCIA",
      "nombres": "JUAN",
      "fecha_nacimiento": "1990-01-15",
      "cargo_ocupacion": "OPERADOR",
      "area": "OPERACIONES",
      "ubicacion": "LIMA",
      "fecha_ingreso": "2020-01-01",
      "tipo_empleado": "OPERATIVO",
      "estado": "ACTIVO",
      "sueldo_basico": 3000.00,
      "asignacion_familiar": 113.00,
      "tipo_pension": "AFP INTEGRA",
      "numero_cuspp": "12345678901",
      "banco": "BCP",
      "numero_cuenta": "1234567890",
      "contratos": [
        {
          "numero_contrato": 1,
          "tipo_contrato": "PLAZO FIJO",
          "fecha_inicio": "2020-01-01",
          "fecha_vencimiento": "2020-12-31",
          "estado": "VENCIDO"
        }
      ]
    }
  ],
  "message": "Matriz de personal obtenida exitosamente"
}
```

### 2.2 Get Personnel Matrix (Specific Type)

**GET** `/api/empleados/matriz-personal/operativos`
**GET** `/api/empleados/matriz-personal/administrativos`
**GET** `/api/empleados/matriz-personal/cesados`

Get matrix filtered by employee type.

**Response**: Same as 2.1

### 2.3 Get Personnel Matrix Summary

**GET** `/api/empleados/matriz-personal/resumen`

Get summary statistics of personnel matrix.

**Response** (200):
```json
{
  "success": true,
  "data": {
    "total_empleados": 150,
    "operativos": 100,
    "administrativos": 40,
    "cesados": 10,
    "activos": 140,
    "por_area": {
      "OPERACIONES": 80,
      "ADMINISTRACION": 40,
      "MANTENIMIENTO": 20
    }
  }
}
```

### 2.4 Export Personnel Matrix to Excel

**GET** `/api/empleados/matriz-personal/excel`

Download personnel matrix as Excel file.

**Query Parameters**:
- `tipo` (optional): Filter by employee type

**Example**:
```bash
GET /api/empleados/matriz-personal/excel?tipo=OPERATIVO
```

**Response** (200):
- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- File download: `Matriz_Personal_OPERATIVO_YYYYMMDD.xlsx`

### 2.5 Get Active Employees

**GET** `/api/empleados/activos`

Get all active employees (not terminated).

**Response** (200):
```json
{
  "success": true,
  "data": [ ... ],
  "total": 140
}
```

### 2.6 Get Employees by Area

**GET** `/api/empleados/por-area`

Get employees filtered by area.

**Query Parameters**:
- `area` (required): Area name (e.g., "OPERACIONES", "ADMINISTRACION")

**Example**:
```bash
GET /api/empleados/por-area?area=OPERACIONES
```

**Response** (200):
```json
{
  "success": true,
  "data": [ ... ],
  "area": "OPERACIONES",
  "total": 80
}
```

### 2.7 Get Employee by ID

**GET** `/api/empleados/:id`

Get detailed information of a specific employee.

**Parameters**:
- `id`: Employee ID (number)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "dni": "12345678",
    "apellido_paterno": "PEREZ",
    "apellido_materno": "GARCIA",
    "nombres": "JUAN",
    "fecha_nacimiento": "1990-01-15",
    "informacion_laboral": { ... },
    "contacto": { ... },
    "contratos": [ ... ],
    "salarios": [ ... ],
    "fondos_pension": { ... },
    "informacion_bancaria": { ... }
  }
}
```

### 2.8 Get Employee Types

**GET** `/api/empleados/tipos`

Get all available employee types.

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nombre": "OPERATIVO",
      "descripcion": "Personal operativo de campo",
      "activo": true
    },
    {
      "id": 2,
      "nombre": "ADMINISTRATIVO",
      "descripcion": "Personal administrativo",
      "activo": true
    },
    {
      "id": 3,
      "nombre": "CESADO",
      "descripcion": "Personal cesado",
      "activo": true
    }
  ]
}
```

### 2.9 Update Personnel Matrix from Excel

**PUT** `/api/empleados/matriz-personal/actualizar`

Bulk update employees from Excel file.

**Content-Type**: `multipart/form-data`

**Form Data**:
- `file`: Excel file (.xlsx)
- `tipo`: Employee type (`OPERATIVO` | `ADMINISTRATIVO`)

**Example** (using curl):
```bash
curl -X PUT http://localhost:3001/api/empleados/matriz-personal/actualizar \
  -F "file=@matriz_operativos.xlsx" \
  -F "tipo=OPERATIVO"
```

**Response** (200):
```json
{
  "success": true,
  "message": "Actualización masiva completada",
  "total_procesados": 100,
  "actualizados": 95,
  "errores": 5,
  "detalle_errores": [
    "Fila 10: DNI inválido",
    "Fila 25: Fecha de nacimiento inválida"
  ]
}
```

### 2.10 Create Employee

**POST** `/api/empleados/empleado`

Create a new employee.

**Request Body**:
```json
{
  "dni": "12345678",
  "apellido_paterno": "PEREZ",
  "apellido_materno": "GARCIA",
  "nombres": "JUAN",
  "fecha_nacimiento": "1990-01-15",
  "sexo": "M",
  "informacion_laboral": {
    "tipo_empleado_id": 1,
    "cargo_ocupacion": "OPERADOR",
    "area": "OPERACIONES",
    "ubicacion": "LIMA",
    "fecha_ingreso": "2020-01-01"
  },
  "contacto": {
    "direccion": "Av. Principal 123",
    "telefono_movil": "987654321",
    "email_personal": "juan@email.com"
  }
}
```

**Response** (201):
```json
{
  "success": true,
  "data": { ... },
  "message": "Empleado creado exitosamente"
}
```

### 2.11 Update Employee

**PUT** `/api/empleados/empleado/:dni`

Update an existing employee.

**Parameters**:
- `dni`: Employee DNI

**Request Body**: Same structure as Create Employee (partial updates allowed)

**Response** (200):
```json
{
  "success": true,
  "data": { ... },
  "message": "Empleado actualizado exitosamente",
  "cambios_realizados": [
    "cargo_ocupacion: OPERADOR → SUPERVISOR",
    "sueldo_basico: 3000 → 3500"
  ]
}
```

### 2.12 Terminate Employee

**POST** `/api/empleados/empleado/:dni/cesar`

Terminate an employee (change type to CESADO).

**Parameters**:
- `dni`: Employee DNI

**Request Body**:
```json
{
  "fecha_cese": "2026-02-15",
  "motivo": "Renuncia voluntaria"
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Empleado cesado exitosamente",
  "data": {
    "dni": "12345678",
    "nombres_completos": "PEREZ GARCIA JUAN",
    "fecha_cese": "2026-02-15",
    "tipo_anterior": "OPERATIVO",
    "tipo_actual": "CESADO"
  }
}
```

---

## 3. Timekeeping (Tareos)

### 3.1 Get Tareo Configuration

**GET** `/api/tareos/configuracion`

Get all tareo configurations.

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "drive_folder_id": "1AbC123...",
      "patron_archivo": "TAREO*.xlsx",
      "activo": true,
      "created_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

### 3.2 Get Active Configuration

**GET** `/api/tareos/configuracion/activa`

Get the currently active tareo configuration.

**Response** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "drive_folder_id": "1AbC123...",
    "patron_archivo": "TAREO*.xlsx",
    "activo": true
  }
}
```

### 3.3 Create Configuration

**POST** `/api/tareos/configuracion`

Create a new tareo configuration.

**Request Body**:
```json
{
  "drive_folder_id": "1AbC123...",
  "patron_archivo": "TAREO*.xlsx",
  "activo": true
}
```

**Response** (201):
```json
{
  "success": true,
  "data": { ... },
  "message": "Configuración creada exitosamente"
}
```

### 3.4 Update Configuration

**PUT** `/api/tareos/configuracion/:id`

Update existing configuration.

**Parameters**:
- `id`: Configuration ID

**Request Body**: Same as Create Configuration

**Response** (200):
```json
{
  "success": true,
  "data": { ... },
  "message": "Configuración actualizada exitosamente"
}
```

### 3.5 Delete Configuration

**DELETE** `/api/tareos/configuracion/:id`

Delete a configuration.

**Parameters**:
- `id`: Configuration ID

**Response** (200):
```json
{
  "success": true,
  "message": "Configuración eliminada exitosamente"
}
```

### 3.6 Verify Google Drive Connection

**GET** `/api/tareos/drive/verificar-conexion`

Test connection to Google Drive.

**Response** (200):
```json
{
  "success": true,
  "message": "Conexión exitosa con Google Drive",
  "drive_connected": true
}
```

### 3.7 Detect Available Files

**GET** `/api/tareos/drive/detectar-archivos`

List available tareo files in Google Drive by month/year.

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "mes": "ENERO",
      "anio": "2026",
      "carpeta_id": "1AbC123...",
      "archivos": [
        {
          "id": "fileId123",
          "nombre": "TAREO_LIMA_ENE2026.xlsx",
          "ubicacion": "LIMA",
          "fecha_modificacion": "2026-02-01T10:00:00.000Z"
        }
      ]
    }
  ],
  "total_meses": 12,
  "total_archivos": 36
}
```

### 3.8 Get Pending Files

**GET** `/api/tareos/drive/archivos-pendientes`

Get files that haven't been processed yet.

**Response** (200):
```json
{
  "success": true,
  "data": [ ... ],
  "total_pendientes": 5
}
```

### 3.9 Get Folder Info

**GET** `/api/tareos/drive/info-carpeta`

Get information about the configured Drive folder.

**Response** (200):
```json
{
  "success": true,
  "data": {
    "folder_id": "1AbC123...",
    "folder_name": "Tareos 2026",
    "total_subfolders": 12,
    "total_files": 36
  }
}
```

### 3.10 Process Tareo File

**POST** `/api/tareos/procesar-archivo/:drive_id`

Process a specific tareo file from Google Drive.

**Parameters**:
- `drive_id`: Google Drive file ID

**Response** (200):
```json
{
  "success": true,
  "message": "Archivo procesado exitosamente",
  "data": {
    "tareo_id": 123,
    "mes_anio": "2026-01",
    "ubicacion": "LIMA",
    "total_empleados": 80,
    "empleados_vinculados": 75,
    "empleados_sin_vincular": 5,
    "feriados_trabajados_detectados": 2
  }
}
```

### 3.11 Parse Tareo File

**POST** `/api/tareos/parsear-archivo`

Parse and validate tareo file without saving to database.

**Content-Type**: `multipart/form-data`

**Form Data**:
- `file`: Excel file (.xlsx)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "estructura_detectada": true,
    "total_empleados": 80,
    "columnas_detectadas": ["DNI", "NOMBRE", "DIA_1", "DIA_2", ...],
    "preview": [ ... ]
  }
}
```

### 3.12 Get Locations

**GET** `/api/tareos/ubicaciones`

Get all locations with tareo records.

**Response** (200):
```json
{
  "success": true,
  "data": [
    { "ubicacion": "LIMA", "total_registros": 120 },
    { "ubicacion": "AREQUIPA", "total_registros": 45 },
    { "ubicacion": "CUSCO", "total_registros": 30 }
  ],
  "total_ubicaciones": 3
}
```

---

## 4. Payroll (Pagos)

### 4.1 Generate Monthly Payroll

**POST** `/api/pagos/remuneracion-mensual/generar`

Generate monthly payroll for all employees or a specific employee.

**Request Body**:
```json
{
  "mes": 1,
  "anio": 2026,
  "empleado_id": 123  // Optional: generate for specific employee
}
```

**Response** (200):
```json
{
  "mes": 1,
  "anio": 2026,
  "modo": "CREACION",
  "empleados_incluidos": 150,
  "registros_creados": 145,
  "registros_actualizados": 0,
  "registros_omitidos": 5,
  "total_dias_actualizados": 4500,
  "incidencias": [
    {
      "empleado_id": 10,
      "dni": "12345678",
      "mensaje": "No se encontró salario vigente para el periodo"
    },
    {
      "dni": "87654321",
      "mensaje": "No se encontró empleado con DNI en tareo"
    }
  ],
  "mensaje": "Proceso completado. 145 registros creados, 5 omitidos"
}
```

**Business Logic**:

The payroll generation follows these steps:

1. **Data Collection**:
   - Employee data (salary, pension, banking info)
   - Attendance data (tareo) for the month
   - Variable movements (bonuses, deductions)

2. **Calculations**:
   - Basic remuneration = (basic_salary / total_days_month) * days_worked
   - Gratification bonus = gratification * 0.09
   - **Base Previsional** (CRITICAL):
     ```
     base_previsional = total_remun - grati - grati_truncas - bonif_grati - bonif_grati_trunca
     ```
   - SNP/ONP = base_previsional * 0.13
   - AFP = base_previsional * (FP + Seguro + Comisión)
   - ESSALUD = base_previsional * 0.09

3. **Result**:
   - Total income (total_remun)
   - Total deductions (total_dscto)
   - Net to pay (neto_pagar = total_remun - total_dscto)
   - Employer contributions (essalud)

**Response Fields**:
- `modo`: `CREACION` (first time) or `ACTUALIZACION` (updating existing)
- `empleados_incluidos`: Total employees processed
- `registros_creados`: New payroll records created
- `registros_actualizados`: Existing records updated
- `registros_omitidos`: Employees skipped (with reasons in incidencias)
- `incidencias`: List of warnings/errors per employee

---

## 5. Payment Slips (Boletas de Pago)

### 5.1 Get Individual Payment Slip

**GET** `/api/boletas-pago/:dni/:mes/:anio`

Generate payment slip for a specific employee.

**Parameters**:
- `dni`: Employee DNI (7-8 digits)
- `mes`: Month (1-12)
- `anio`: Year (YYYY)

**Example**:
```bash
GET /api/boletas-pago/12345678/1/2026
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "datos_empleador": {
      "razon_social": "Tecnologias Ecologicas Prisma Sac",
      "ruc": "20502221796",
      "direccion": "Av Mariscal Castilla 819 Surco",
      "telefono": "2734463",
      "area": "OPERACIONES"
    },
    "datos_trabajador": {
      "apellidos_y_nombres": "PEREZ GARCIA JUAN",
      "dni": "12345678",
      "ocupacion": "OPERADOR",
      "afp_snp": "AFP INTEGRA",
      "sctr_spp": "12345678901",
      "fecha_ingreso": "01/01/2020",
      "dias_trabajados": 30
    },
    "detalle_sueldo": {
      "haber_basico": 3000.00,
      "asig_familiar": 113.00,
      "gratificacion": 0.00,
      "gratif_trunca": 0.00,
      "vacaciones": 0.00,
      "vac_truncas": 0.00,
      "bonif_extraord": 0.00,
      "bonif_extraord_trunca": 0.00,
      "feriado": 0.00,
      "horas_extras": 0.00,
      "total_bruto": 3113.00
    },
    "detalle_aportes_descuentos": {
      "essalud": 280.17,
      "onp_snp": 0.00,
      "quinta_categoria": 74.00,
      "afp_spp": 402.69,
      "dscto_judicial": 0.00,
      "inasistencias": 0.00,
      "prestamos": 0.00,
      "tardanzas": 0.00
    },
    "totales": {
      "total_aportes": 280.17,
      "total_descuentos": 476.69,
      "neto_a_recibir": 2636.31
    },
    "fecha_lugar": {
      "lugar": "LIMA",
      "dia": 31,
      "mes": "ENERO",
      "anio": 2026
    }
  },
  "message": "Boleta generada exitosamente para PEREZ GARCIA JUAN"
}
```

**Error Response** (404):
```json
{
  "success": false,
  "error": "No se encontró remuneración para DNI 12345678 en ENERO 2026"
}
```

### 5.2 Get Bulk Payment Slips

**GET** `/api/boletas-pago/masivo/:mes/:anio`

Generate payment slips for all employees in a month/year.

**Parameters**:
- `mes`: Month (1-12)
- `anio`: Year (YYYY)

**Example**:
```bash
GET /api/boletas-pago/masivo/1/2026
```

**Response** (200):
```json
{
  "success": true,
  "boletas": [
    {
      "datos_empleador": { ... },
      "datos_trabajador": { ... },
      "detalle_sueldo": { ... },
      "detalle_aportes_descuentos": { ... },
      "totales": { ... },
      "fecha_lugar": { ... }
    },
    // ... more boletas
  ],
  "total": 150,
  "errores": [
    "12345678: No se encontró remuneración",
    "87654321: Empleado sin datos completos"
  ],
  "message": "Se generaron 148 boletas exitosamente"
}
```

### 5.3 Generate Payment Slip (POST)

**POST** `/api/boletas-pago/generar`

Generate payment slip using JSON body (alternative to URL params).

**Request Body**:
```json
{
  "dni": "12345678",
  "mes": 1,
  "anio": 2026
}
```

**Response** (200): Same as 5.1

---

## Data Models

### Employee (Empleado)

```typescript
{
  id: number,
  dni: string,                    // Unique, 7-8 digits
  apellido_paterno: string,
  apellido_materno: string,
  nombres: string,
  fecha_nacimiento: Date,
  sexo: "M" | "F",
  nacionalidad?: string,
  estado_civil?: string,
  informacion_laboral: {
    tipo_empleado_id: number,     // 1=OPERATIVO, 2=ADMINISTRATIVO, 3=CESADO
    cargo_ocupacion: string,
    area: string,
    ubicacion: string,
    turno?: string,
    fecha_ingreso: Date,
    fecha_ingreso_planilla?: Date,
    fecha_ceses?: Date,
    estado: "ACTIVO" | "CESADO"
  },
  contacto: {
    direccion: string,
    telefono_movil?: string,
    telefono_fijo?: string,
    email_personal?: string,
    email_corporativo?: string,
    contacto_emergencia_nombre?: string,
    contacto_emergencia_telefono?: string,
    contacto_emergencia_relacion?: string
  },
  documentacion: {
    f16_ficha_registral?: string,
    copia_dni?: string,
    copia_brevete?: string,
    fecha_vencimiento_brevete?: Date,
    carnet_sanidad?: string,
    ante_policiales_fecha_emision?: Date,
    ante_penales_fecha_emision?: Date,
    ante_judiciales_fecha_emision?: Date
  },
  contratos: [
    {
      numero_contrato: number,
      tipo_contrato: string,
      fecha_inicio: Date,
      fecha_vencimiento?: Date,
      estado: "VIGENTE" | "VENCIDO",
      salario_contrato?: number
    }
  ],
  salarios: [
    {
      sueldo_basico: number,
      asignacion_familiar?: number,
      bonificacion_especial?: number,
      horas_extra_autorizadas?: number,
      tarifa_hora_extra?: number,
      fecha_vigencia_desde: Date,
      fecha_vigencia_hasta?: Date,
      estado: "VIGENTE"
    }
  ],
  fondos_pension: {
    tipo_pension: "SNP" | "ONP" | "AFP",
    afp_nombre?: string,            // e.g., "INTEGRA", "HABITAT"
    numero_cuspp?: string,          // 12 digits
    fecha_afiliacion?: Date,
    comision_porcentaje?: number,
    seguro_porcentaje?: number,
    fondo_tipo?: string,
    aporte_voluntario?: number
  },
  informacion_bancaria: {
    banco: string,
    numero_cuenta: string,
    cci: string,
    banco_cts?: string,
    cuenta_cts?: string,
    cci_cts?: string,
    descuento_judicial?: number
  },
  informacion_hijos: {
    rango_0_3: number,
    rango_3_6: number,
    rango_6_9: number,
    rango_9_12: number,
    total_hijos: number
  }
}
```

### Tareo (Timekeeping)

```typescript
{
  id: number,
  mes_anio: string,               // Format: "2026-01"
  ubicacion: string,
  turno?: string,
  nombre_archivo: string,
  archivo_drive_url?: string,
  archivo_drive_id?: string,
  total_empleados: number,
  estado: "PROCESANDO" | "COMPLETADO" | "ERROR",
  error_mensaje?: string,
  fecha_procesamiento?: Date,
  tareo_empleados: [
    {
      empleado_id?: number,
      dni: string,
      zona?: string,
      placa?: string,
      tipo_unidad?: string,
      vueltas: number,
      dias_trabajados: number,
      dias_doble_turno: number,
      dias_faltas: number,
      dias_permisos: number,
      dias_descanso_medico: number,
      dias_descanso_laboral: number,
      dias_vacaciones: number,
      dias_cesado: number,
      dias_licencia_paternidad: number,
      dias_licencia_sin_goce: number,
      dias_suspension: number,
      feriados_trabajados: number,
      observaciones?: string
    }
  ]
}
```

### Remuneración Mensual (Monthly Payroll)

```typescript
{
  id: number,
  empleado_id?: number,
  dni: string,
  apellido_paterno: string,
  apellido_materno: string,
  nombres: string,
  apellidos_nombres: string,
  tipo_pension?: string,
  fecha_pago?: Date,
  mes: number,                    // 1-12
  anio: number,                   // YYYY
  total_dias: number,

  // Income
  remun_basico: number,
  asig_familiar: number,
  feriados: number,
  horas_extras: number,
  grati: number,
  grati_truncas: number,
  vacac_truncas: number,
  vacac: number,
  bonific_extraord_trunca: number,
  bonific_extraord_remun: number,
  total_remun: number,

  // Deductions
  quinta_categoria: number,
  afp: number,                    // For SNP/ONP or AFP total
  fp: number,                     // Fondo de Pensiones (AFP only)
  seguro: number,                 // Seguro (AFP only)
  comis_remun: number,            // Comisión (AFP only)
  comis_mixta: number,            // Comisión Mixta (AFP only)
  afp_total: number,              // Total AFP deduction
  dscto_judicial: number,
  descto_inasist: number,
  prestamos: number,
  tardanzas: number,
  total_dscto: number,

  // Net and Employer Contributions
  neto_pagar: number,
  essalud: number,
  total_aportes: number
}
```

### Boleta de Pago (Payment Slip)

```typescript
{
  datos_empleador: {
    razon_social: string,
    ruc: string,
    direccion: string,
    telefono: string,
    area: string
  },
  datos_trabajador: {
    apellidos_y_nombres: string,
    dni: string,
    ocupacion: string,
    afp_snp: string,
    sctr_spp?: string,
    fecha_ingreso: string,
    fecha_cese?: string,
    dias_trabajados: number,
    total_horas_trabajadas?: number
  },
  detalle_sueldo: {
    haber_basico: number,
    asig_familiar: number,
    gratificacion: number,
    gratif_trunca: number,
    vacaciones: number,
    vac_truncas: number,
    bonif_extraord: number,
    bonif_extraord_trunca: number,
    feriado: number,
    horas_extras: number,
    total_bruto: number
  },
  detalle_aportes_descuentos: {
    essalud: number,
    onp_snp: number,
    quinta_categoria: number,
    afp_spp: number,
    dscto_judicial: number,
    inasistencias: number,
    prestamos: number,
    tardanzas: number
  },
  totales: {
    total_aportes: number,
    total_descuentos: number,
    neto_a_recibir: number
  },
  fecha_lugar: {
    lugar: string,
    dia: number,
    mes: string,
    anio: number
  }
}
```

---

## Important Business Rules

### 1. DNI as Unique Identifier
- **Format**: 7-8 digits
- **Unique**: Must be unique across all employees
- **Required**: Used for matching in tareo and payroll

### 2. Employee Types
- **OPERATIVO** (ID: 1): Operations staff
  - Has children information
  - Field-specific data
- **ADMINISTRATIVO** (ID: 2): Administrative staff
  - Office-based employees
- **CESADO** (ID: 3): Terminated employees
  - Has termination date (fecha_ceses)
  - Cannot be edited (except for corrections)

### 3. Contract Management
- **Limit**: Up to 17 contracts per employee
- **Auto-detection**: System detects next contract number
- **States**: VIGENTE (active), VENCIDO (expired)

### 4. Salary Periods
- **Validity**: fecha_vigencia_desde / fecha_vigencia_hasta
- **State**: VIGENTE for active salary
- **Multiple**: Can have multiple salary records (history)

### 5. Tareo Processing
- **Source**: Google Drive integration
- **Structure**: Dynamic Excel detection (no fixed columns)
- **Matching**: Employee-DNI matching with orphan handling
- **Holidays**: Automatic detection from calendar

### 6. Payroll Calculation

**Base Previsional Formula** (CRITICAL):
```
base_previsional = total_remun - grati - grati_truncas - bonif_grati - bonif_grati_trunca
```

This base is used for:
- SNP/ONP: base_previsional × 0.13
- AFP: base_previsional × (FP + Seguro + Comisión)
- ESSALUD: base_previsional × 0.09

**Process Flow**:
1. Must have tareo data for the month
2. Must have valid salary for the employee
3. Calculate income (basic + bonuses + extras)
4. Calculate base_previsional
5. Calculate deductions (pension, taxes, others)
6. Calculate net = total_income - total_deductions
7. Calculate employer contributions (ESSALUD)

### 7. Payment Slips
- **Prerequisite**: Must generate payroll first
- **Source**: Data from `remuneracion_mensual` table
- **Format**: Structured JSON (ready for PDF generation)

---

## Date Formats

### Input Formats (Excel/Forms)
- DD/MM/YYYY (preferred)
- MM/DD/YYYY (auto-detected)

### API Responses
- ISO 8601: `YYYY-MM-DDTHH:mm:ss.sssZ`
- Date only: `YYYY-MM-DD`

### Display Formats (Boletas)
- Spanish: `DD/MM/YYYY`
- Month names: `ENERO`, `FEBRERO`, etc. (uppercase)

---

## Common Workflows

### Workflow 1: Complete Monthly Process

```
1. Upload Tareo Files (Excel)
   POST /api/tareos/procesar-archivo/:drive_id

2. Generate Payroll
   POST /api/pagos/remuneracion-mensual/generar
   Body: { mes: 1, anio: 2026 }

3. Generate Payment Slips (Bulk)
   GET /api/boletas-pago/masivo/1/2026

4. Export Results
   - Download payment slips
   - Generate reports
   - Send to employees
```

### Workflow 2: New Employee Onboarding

```
1. Create Employee
   POST /api/empleados/empleado
   Body: { complete employee data }

2. Verify in Matrix
   GET /api/empleados/matriz-personal?tipo=OPERATIVO

3. Update if needed
   PUT /api/empleados/empleado/:dni
   Body: { updated fields }
```

### Workflow 3: Monthly Reporting

```
1. Get Personnel Summary
   GET /api/empleados/matriz-personal/resumen

2. Get Tareo Data
   GET /api/tareos/ubicaciones

3. Generate Payroll
   POST /api/pagos/remuneracion-mensual/generar

4. Export to Excel
   GET /api/empleados/matriz-personal/excel
```

---

## Frontend Integration Examples

### JavaScript/TypeScript

```typescript
// Get all employees
const response = await fetch('http://localhost:3001/api/empleados/matriz-personal');
const data = await response.json();

if (data.success) {
  console.log('Employees:', data.data);
}

// Generate payroll
const payrollResponse = await fetch('http://localhost:3001/api/pagos/remuneracion-mensual/generar', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ mes: 1, anio: 2026 })
});

const payrollResult = await payrollResponse.json();
console.log('Payroll result:', payrollResult);

// Get payment slip
const boletaResponse = await fetch('http://localhost:3001/api/boletas-pago/12345678/1/2026');
const boleta = await boletaResponse.json();

if (boleta.success) {
  // Render payment slip
  renderPaymentSlip(boleta.data);
}
```

### React Example

```tsx
import { useState, useEffect } from 'react';

function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:3001/api/empleados/matriz-personal')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setEmployees(data.data);
        }
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Cargando...</div>;

  return (
    <div>
      {employees.map(emp => (
        <div key={emp.dni}>
          {emp.nombres} {emp.apellido_paterno}
        </div>
      ))}
    </div>
  );
}
```

---

## Support & Documentation

For additional documentation, refer to:
- `/docs/empleado-servicios.md` - Employee service architecture
- `/docs/pagos.md` - Payroll calculation engine
- `/docs/pagos-usage.md` - Payroll usage examples
- `/docs/boletas-pago.md` - Payment slips documentation

**API Version**: 1.0.0
**Last Updated**: February 2026
**Contact**: Backend Development Team
