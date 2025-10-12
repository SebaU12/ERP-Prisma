# ESPECIFICACIÓN TÉCNICA

## BASE DE DATOS SISTEMA ERP

### MÓDULO DE RECURSOS HUMANOS

**Cliente:** TECNOLOGÍAS ECOLÓGICAS PRISMA SAC  
**Proyecto:** Sistema ERP - Especificación Base de Datos  
**Fecha:** [Fecha actual]  
**Versión:** 3.0  
**Tipo:** Especificación Técnica con Módulo Tareos

_Documento Técnico Confidencial_  
_Especificación para implementación de base de datos PostgreSQL_

---

## Índice

- [Introducción](#introducción)
- [Especificación de Tablas](#especificación-de-tablas)
- [Relaciones entre Tablas](#relaciones-entre-tablas)
- [Procesamiento Automático de Tareos](#procesamiento-automático-de-tareos)
- [Consideraciones Técnicas](#consideraciones-técnicas)
- [Guía de Migración v2.0 -> v3.0](#guía-de-migración-v20---v30)
- [Resumen](#resumen)

---

## Introducción

### Propósito del Documento

Este documento especifica la estructura completa y actualizada de la base de datos PostgreSQL para el Sistema ERP de Recursos Humanos de **TECNOLOGÍAS ECOLÓGICAS PRISMA SAC**. Contiene las definiciones técnicas necesarias para la implementación correcta del esquema de base de datos con las mejoras aplicadas en la versión 3.0, incluyendo el nuevo módulo de procesamiento automático de tareos.

### Alcance

La especificación incluye:

- Definición de 11 tablas principales del sistema
- Especificación de tipos de datos y restricciones actualizadas
- Índices requeridos para optimización
- Claves primarias y foráneas
- Relaciones entre entidades
- Módulo completo de procesamiento de tareos
- Integración con Google Drive para archivos XLSX

### Cambios en Versión 3.0

- **Nuevo módulo tareos:** 3 tablas adicionales para procesamiento automático
- **Integración Google Drive:** Configuración y procesamiento de archivos
- **Procesamiento XLSX:** Conversión automática de archivos Excel
- **Optimización campos:** Eliminación de campo tipo_unidad_maneja redundante
- **Índices especializados:** Optimización para consultas de tareos

### Tecnología Base

- **Motor de Base de Datos:** PostgreSQL 15.x
- **Codificación:** UTF-8
- **Zona Horaria:** UTC
- **Esquema:** public
- **ORM:** Prisma 6.16.2+
- **Procesamiento:** SheetJS (XLSX) + Google Drive API

## Especificación de Tablas

### Tabla: empleados

**Propósito:** Almacena información personal básica e inmutable del empleado.

| Campo            | Tipo         | Restricciones                      | Descripción                     |
| ---------------- | ------------ | ---------------------------------- | ------------------------------- |
| id               | SERIAL       | PRIMARY KEY                        | Identificador único interno     |
| dni              | VARCHAR(8)   | UNIQUE, NOT NULL                   | Documento Nacional de Identidad |
| apellido_paterno | VARCHAR(50)  | NOT NULL                           | Apellido paterno                |
| apellido_materno | VARCHAR(50)  | NOT NULL                           | Apellido materno                |
| nombres          | VARCHAR(100) | NOT NULL                           | Nombres completos               |
| fecha_nacimiento | DATE         | NOT NULL                           | Fecha de nacimiento             |
| sexo             | CHAR(1)      | NOT NULL, CHECK(sexo IN ('M','F')) | Sexo del empleado               |
| nacionalidad     | VARCHAR(30)  | NOT NULL, DEFAULT 'PERUANA'        | Nacionalidad                    |
| estado_civil     | VARCHAR(20)  | NOT NULL                           | Estado civil actual             |
| created_at       | TIMESTAMP    | NOT NULL, DEFAULT NOW()            | Fecha de creación del registro  |
| updated_at       | TIMESTAMP    | NOT NULL, DEFAULT NOW()            | Última actualización            |

**Índices:**

- `UNIQUE INDEX idx_empleados_dni ON empleados(dni)`
- `INDEX idx_empleados_apellidos ON empleados(apellido_paterno, apellido_materno)`
- `INDEX idx_empleados_nombre_completo ON empleados(apellido_paterno, apellido_materno, nombres)`

### Tabla: informacion_laboral

**Propósito:** Contiene datos del empleo actual y ubicación laboral.

| Campo                  | Tipo         | Restricciones              | Descripción                             |
| ---------------------- | ------------ | -------------------------- | --------------------------------------- |
| id                     | SERIAL       | PRIMARY KEY                | Identificador único                     |
| empleado_id            | INTEGER      | FOREIGN KEY, NOT NULL      | Referencia a empleados(id)              |
| cargo_ocupacion        | VARCHAR(100) | NOT NULL                   | Cargo o ocupación actual                |
| area                   | VARCHAR(50)  | NOT NULL                   | Área de trabajo                         |
| ubicacion              | VARCHAR(100) | NOT NULL                   | Ubicación física de trabajo             |
| turno                  | VARCHAR(50)  | NULL                       | Turno de trabajo                        |
| fecha_ingreso          | DATE         | NOT NULL                   | Fecha de ingreso a la empresa           |
| fecha_ingreso_planilla | DATE         | NOT NULL                   | Fecha de ingreso a planilla             |
| estado                 | VARCHAR(20)  | NOT NULL, DEFAULT 'ACTIVO' | Estado laboral (ACTIVO, PLANILLA, etc.) |
| created_at             | TIMESTAMP    | NOT NULL, DEFAULT NOW()    | Fecha de creación                       |
| updated_at             | TIMESTAMP    | NOT NULL, DEFAULT NOW()    | Última actualización                    |

**Índices:**

- `UNIQUE INDEX idx_info_laboral_empleado ON informacion_laboral(empleado_id)`
- `INDEX idx_info_laboral_area ON informacion_laboral(area)`
- `INDEX idx_info_laboral_estado ON informacion_laboral(estado)`
- `INDEX idx_empleados_activos ON informacion_laboral(empleado_id, area) WHERE estado IN ('ACTIVO', 'PLANILLA')`

### Tabla: contratos

**Propósito:** Historial completo de contratos laborales con numeración automática.

| Campo             | Tipo          | Restricciones               | Descripción                                  |
| ----------------- | ------------- | --------------------------- | -------------------------------------------- |
| id                | SERIAL        | PRIMARY KEY                 | Identificador único interno                  |
| empleado_id       | INTEGER       | FOREIGN KEY, NOT NULL       | Referencia a empleados(id)                   |
| numero_contrato   | INTEGER       | NOT NULL                    | Número secuencial del contrato por empleado  |
| tipo_contrato     | VARCHAR(50)   | NOT NULL                    | Tipo de contrato (INDETERMINADO, PLAZO FIJO) |
| fecha_inicio      | DATE          | NOT NULL                    | Fecha de inicio del contrato                 |
| fecha_vencimiento | DATE          | NULL                        | Fecha de vencimiento                         |
| estado            | VARCHAR(20)   | NOT NULL, DEFAULT 'VIGENTE' | Estado del contrato                          |
| observaciones     | TEXT          | NULL                        | Observaciones de RRHH                        |
| motivo_renovacion | VARCHAR(100)  | NULL                        | Motivo de renovación                         |
| salario_contrato  | DECIMAL(10,2) | NULL                        | Salario acordado                             |
| created_at        | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Fecha de creación                            |
| updated_at        | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Última actualización                         |
| created_by        | INTEGER       | NULL                        | Usuario que creó el contrato                 |

**Restricciones Únicas:**

- `UNIQUE(empleado_id, numero_contrato)` - Evita duplicados en numeración

**Índices:**

- `INDEX idx_contratos_empleado_numero ON contratos(empleado_id, numero_contrato DESC)`
- `INDEX idx_contratos_vigencia ON contratos(fecha_vencimiento, estado)`
- `INDEX idx_contratos_activos ON contratos(empleado_id, estado) WHERE estado = 'VIGENTE'`

### Tabla: documentacion (ACTUALIZADA v2.0)

**Propósito:** Control de documentos requeridos por empleado con tipos de datos corregidos.

| Campo                         | Tipo         | Restricciones           | Descripción                                           |
| ----------------------------- | ------------ | ----------------------- | ----------------------------------------------------- |
| id                            | SERIAL       | PRIMARY KEY             | Identificador único                                   |
| empleado_id                   | INTEGER      | FOREIGN KEY, NOT NULL   | Referencia a empleados(id)                            |
| f16_ficha_registral           | BOOLEAN      | NOT NULL, DEFAULT FALSE | Ficha registral F16                                   |
| decl_jurada_domicilio         | BOOLEAN      | NOT NULL, DEFAULT FALSE | Declaración jurada                                    |
| copia_dni                     | DATE         | NULL                    | Fecha de entrega de copia DNI                         |
| copia_brevete                 | VARCHAR(50)  | NULL                    | Tipo de brevete (ej: 'A III-C', 'B IIc')              |
| fecha_vencimiento_brevete     | DATE         | NULL                    | Fecha vencimiento brevete                             |
| carnet_sanidad                | DATE         | NULL                    | Fecha de emisión carnet sanidad                       |
| ante_policiales_fecha_emision | DATE         | NULL                    | Fecha emisión antecedentes policiales                 |
| ante_penales_fecha_emision    | DATE         | NULL                    | Fecha emisión antecedentes penales                    |
| ante_judiciales_fecha_emision | DATE         | NULL                    | Fecha emisión antecedentes judiciales                 |
| curriculum_vitae              | BOOLEAN      | NOT NULL, DEFAULT FALSE | CV presentado                                         |
| alta_sunat                    | BOOLEAN      | NOT NULL, DEFAULT FALSE | Alta en SUNAT                                         |
| dni_hijos                     | BOOLEAN      | NOT NULL, DEFAULT FALSE | DNI de hijos                                          |
| certificados                  | VARCHAR(100) | NULL                    | Descripción certificados (ej: '-', 'Certificados IT') |
| anexo_ii_contrato             | BOOLEAN      | NOT NULL, DEFAULT FALSE | Anexo II contrato                                     |
| created_at                    | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creación                                     |
| updated_at                    | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Última actualización                                  |

**Índices:**

- `UNIQUE INDEX idx_documentacion_empleado ON documentacion(empleado_id)`
- `INDEX idx_documentacion_brevete_venc ON documentacion(fecha_vencimiento_brevete)`
- `INDEX idx_documentacion_carnet ON documentacion(carnet_sanidad)`

### Tabla: contacto

**Propósito:** Información de contacto actualizable del empleado.

| Campo                        | Tipo         | Restricciones           | Descripción                  |
| ---------------------------- | ------------ | ----------------------- | ---------------------------- |
| id                           | SERIAL       | PRIMARY KEY             | Identificador único          |
| empleado_id                  | INTEGER      | FOREIGN KEY, NOT NULL   | Referencia a empleados(id)   |
| direccion                    | TEXT         | NOT NULL                | Dirección completa           |
| telefono_movil               | VARCHAR(15)  | NULL                    | Teléfono móvil               |
| telefono_fijo                | VARCHAR(15)  | NULL                    | Teléfono fijo                |
| email_personal               | VARCHAR(100) | NULL                    | Email personal               |
| email_corporativo            | VARCHAR(100) | NULL                    | Email corporativo            |
| contacto_emergencia_nombre   | VARCHAR(100) | NULL                    | Nombre contacto emergencia   |
| contacto_emergencia_telefono | VARCHAR(15)  | NULL                    | Teléfono contacto emergencia |
| contacto_emergencia_relacion | VARCHAR(50)  | NULL                    | Relación contacto emergencia |
| created_at                   | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creación            |
| updated_at                   | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Última actualización         |

**Índices:**

- `UNIQUE INDEX idx_contacto_empleado ON contacto(empleado_id)`
- `INDEX idx_contacto_email ON contacto(email_corporativo)`

### Tabla: fondos_pension

**Propósito:** Información de fondos de pensión y AFP.

| Campo               | Tipo          | Restricciones                                  | Descripción                |
| ------------------- | ------------- | ---------------------------------------------- | -------------------------- |
| id                  | SERIAL        | PRIMARY KEY                                    | Identificador único        |
| empleado_id         | INTEGER       | FOREIGN KEY, NOT NULL                          | Referencia a empleados(id) |
| tipo_pension        | VARCHAR(10)   | NOT NULL, CHECK(tipo_pension IN ('SPP','SNP')) | Sistema pensión            |
| afp_nombre          | VARCHAR(50)   | NULL                                           | Nombre de la AFP           |
| numero_cuspp        | VARCHAR(12)   | NULL                                           | Número CUSPP               |
| fecha_afiliacion    | DATE          | NULL                                           | Fecha de afiliación        |
| comision_porcentaje | DECIMAL(5,4)  | NULL                                           | Porcentaje comisión        |
| seguro_porcentaje   | DECIMAL(5,4)  | NULL                                           | Porcentaje seguro          |
| fondo_tipo          | VARCHAR(10)   | NULL                                           | Tipo de fondo              |
| aporte_voluntario   | DECIMAL(10,2) | NULL, DEFAULT 0                                | Aporte voluntario mensual  |
| estado              | VARCHAR(20)   | NOT NULL, DEFAULT 'ACTIVO'                     | Estado afiliación          |
| created_at          | TIMESTAMP     | NOT NULL, DEFAULT NOW()                        | Fecha de creación          |
| updated_at          | TIMESTAMP     | NOT NULL, DEFAULT NOW()                        | Última actualización       |

**Índices:**

- `UNIQUE INDEX idx_fondos_empleado ON fondos_pension(empleado_id)`
- `INDEX idx_fondos_afp ON fondos_pension(afp_nombre)`
- `INDEX idx_fondos_cuspp ON fondos_pension(numero_cuspp)`

### Tabla: salarios

**Propósito:** Estructura salarial y beneficios del empleado.

| Campo                     | Tipo          | Restricciones               | Descripción                |
| ------------------------- | ------------- | --------------------------- | -------------------------- |
| id                        | SERIAL        | PRIMARY KEY                 | Identificador único        |
| empleado_id               | INTEGER       | FOREIGN KEY, NOT NULL       | Referencia a empleados(id) |
| sueldo_basico             | DECIMAL(10,2) | NOT NULL                    | Sueldo básico mensual      |
| asignacion_familiar       | DECIMAL(10,2) | NULL, DEFAULT 0             | Asignación familiar        |
| bonificacion_especial     | DECIMAL(10,2) | NULL, DEFAULT 0             | Bonificación especial      |
| horas_extra_autorizadas   | INTEGER       | NULL, DEFAULT 0             | Horas extra autorizadas    |
| tarifa_hora_extra         | DECIMAL(8,2)  | NULL                        | Tarifa por hora extra      |
| bonificacion_movilidad    | DECIMAL(8,2)  | NULL, DEFAULT 0             | Bonificación movilidad     |
| bonificacion_alimentacion | DECIMAL(8,2)  | NULL, DEFAULT 0             | Bonificación alimentación  |
| otros_ingresos            | DECIMAL(10,2) | NULL, DEFAULT 0             | Otros ingresos fijos       |
| descuento_tardanzas       | DECIMAL(8,2)  | NULL, DEFAULT 0             | Descuento tardanzas        |
| descuento_faltas          | DECIMAL(8,2)  | NULL, DEFAULT 0             | Descuento faltas           |
| prestamos_empresa         | DECIMAL(10,2) | NULL, DEFAULT 0             | Préstamos empresa          |
| otros_descuentos          | DECIMAL(10,2) | NULL, DEFAULT 0             | Otros descuentos           |
| fecha_vigencia_desde      | DATE          | NOT NULL                    | Inicio vigencia            |
| fecha_vigencia_hasta      | DATE          | NULL                        | Fin vigencia               |
| estado                    | VARCHAR(20)   | NOT NULL, DEFAULT 'VIGENTE' | Estado registro            |
| created_at                | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Fecha de creación          |
| updated_at                | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Última actualización       |

**Índices:**

- `INDEX idx_salarios_empleado ON salarios(empleado_id, fecha_vigencia_desde)`
- `INDEX idx_salarios_vigencia ON salarios(fecha_vigencia_desde, fecha_vigencia_hasta, estado)`
- `INDEX idx_salarios_area_periodo ON salarios(empleado_id, fecha_vigencia_desde, estado) INCLUDE (sueldo_basico, asignacion_familiar)`

### Tabla: informacion_hijos

**Propósito:** Registro de hijos por empleado según rangos de edad para beneficios.

| Campo               | Tipo      | Restricciones                                                               | Descripción                |
| ------------------- | --------- | --------------------------------------------------------------------------- | -------------------------- |
| id                  | SERIAL    | PRIMARY KEY                                                                 | Identificador único        |
| empleado_id         | INTEGER   | FOREIGN KEY, NOT NULL                                                       | Referencia a empleados(id) |
| rango_0_3           | INTEGER   | NOT NULL, DEFAULT 0                                                         | Hijos entre 0-3 años       |
| rango_3_6           | INTEGER   | NOT NULL, DEFAULT 0                                                         | Hijos entre 3-6 años       |
| rango_6_9           | INTEGER   | NOT NULL, DEFAULT 0                                                         | Hijos entre 6-9 años       |
| rango_9_12          | INTEGER   | NOT NULL, DEFAULT 0                                                         | Hijos entre 9-12 años      |
| total_hijos         | INTEGER   | GENERATED ALWAYS AS (rango_0_3 + rango_3_6 + rango_6_9 + rango_9_12) STORED | Total calculado            |
| fecha_actualizacion | DATE      | NOT NULL, DEFAULT CURRENT_DATE                                              | Fecha actualización        |
| observaciones       | TEXT      | NULL                                                                        | Observaciones cambios      |
| created_at          | TIMESTAMP | NOT NULL, DEFAULT NOW()                                                     | Fecha de creación          |
| updated_at          | TIMESTAMP | NOT NULL, DEFAULT NOW()                                                     | Última actualización       |

**Restricciones:**

- `CHECK (rango_0_3 >= 0 AND rango_3_6 >= 0 AND rango_6_9 >= 0 AND rango_9_12 >= 0)`

**Índices:**

- `UNIQUE INDEX idx_hijos_empleado ON informacion_hijos(empleado_id)`
- `INDEX idx_hijos_total ON informacion_hijos(total_hijos) WHERE total_hijos > 0`

### Tabla: tareo_configuracion (NUEVA v3.0)

**Propósito:** Configuración para procesamiento automático de tareos desde Google Drive.

| Campo           | Tipo         | Restricciones           | Descripción                            |
| --------------- | ------------ | ----------------------- | -------------------------------------- |
| id              | SERIAL       | PRIMARY KEY             | Identificador único                    |
| drive_folder_id | VARCHAR(100) | NOT NULL                | ID de carpeta en Google Drive          |
| patron_archivo  | VARCHAR(200) | NOT NULL                | Patrón regex para identificar archivos |
| activo          | BOOLEAN      | NOT NULL, DEFAULT TRUE  | Configuración activa                   |
| created_at      | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creación                      |
| updated_at      | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Última actualización                   |

**Funcionalidad:**

- **Integración Google Drive:** Configuración de carpeta para archivos XLSX
- **Patrones flexibles:** Regex personalizable para nombres de archivo
- **Configuración múltiple:** Soporte para diferentes carpetas por periodo
- **Estado activo:** Control de configuraciones vigentes

### Tabla: tareos (NUEVA v3.0)

**Propósito:** Registro maestro de archivos de tareo procesados desde Google Drive.

| Campo               | Tipo         | Restricciones                  | Descripción                           |
| ------------------- | ------------ | ------------------------------ | ------------------------------------- |
| id                  | SERIAL       | PRIMARY KEY                    | Identificador único                   |
| mes_anio            | VARCHAR(7)   | NOT NULL                       | Periodo formato "2025-08"             |
| ubicacion           | VARCHAR(100) | NOT NULL                       | Ubicación extraída del nombre archivo |
| turno               | VARCHAR(20)  | NULL                           | Turno extraído del nombre archivo     |
| nombre_archivo      | VARCHAR(200) | NOT NULL                       | Nombre completo archivo original      |
| archivo_drive_url   | TEXT         | NULL                           | URL completa en Google Drive          |
| archivo_drive_id    | VARCHAR(100) | NULL                           | ID del archivo en Google Drive        |
| total_empleados     | INTEGER      | NOT NULL, DEFAULT 0            | Total empleados procesados            |
| estado              | VARCHAR(20)  | NOT NULL, DEFAULT 'PROCESANDO' | Estado procesamiento                  |
| error_mensaje       | TEXT         | NULL                           | Mensaje de error si falla             |
| fecha_procesamiento | TIMESTAMP    | NULL                           | Fecha/hora de procesamiento           |
| created_at          | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Fecha de creación                     |
| updated_at          | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Última actualización                  |

**Estados válidos:**

- `PROCESANDO` - Archivo en proceso de lectura y conversión
- `COMPLETO` - Procesamiento exitoso, datos insertados
- `ERROR` - Error en procesamiento, ver error_mensaje

**Índices:**

- `INDEX idx_tareos_mes_ubicacion ON tareos(mes_anio, ubicacion)`
- `INDEX idx_tareos_estado ON tareos(estado)`
- `INDEX idx_tareos_periodo ON tareos(mes_anio, fecha_procesamiento)`

### Tabla: tareo_empleados (NUEVA v3.0)

**Propósito:** Detalle de empleados por tareo con días trabajados y conceptos laborales.

| Campo                    | Tipo         | Restricciones           | Descripción                              |
| ------------------------ | ------------ | ----------------------- | ---------------------------------------- |
| id                       | SERIAL       | PRIMARY KEY             | Identificador único                      |
| tareo_id                 | INTEGER      | FOREIGN KEY, NOT NULL   | Referencia a tareos(id)                  |
| empleado_id              | INTEGER      | FOREIGN KEY, NULL       | Referencia a empleados(id)               |
| dni                      | VARCHAR(8)   | NOT NULL                | DNI del empleado                         |
| zona                     | VARCHAR(100) | NULL                    | Zona de trabajo del empleado             |
| placa                    | VARCHAR(20)  | NULL                    | Placa del vehículo asignado              |
| cut                      | VARCHAR(50)  | NULL                    | Código único trabajador                  |
| tipo_unidad              | VARCHAR(100) | NULL                    | Tipo de unidad (COMPACTA, BARANDA, etc.) |
| vueltas                  | INTEGER      | NOT NULL, DEFAULT 0     | Número de vueltas realizadas             |
| dias_trabajados          | INTEGER      | NOT NULL, DEFAULT 0     | Días trabajados en el periodo            |
| dias_doble_turno         | INTEGER      | NOT NULL, DEFAULT 0     | Días con doble turno                     |
| dias_faltas              | INTEGER      | NOT NULL, DEFAULT 0     | Días de inasistencia                     |
| dias_permisos            | INTEGER      | NOT NULL, DEFAULT 0     | Días con permiso                         |
| dias_descanso_medico     | INTEGER      | NOT NULL, DEFAULT 0     | Días de descanso médico                  |
| dias_vacaciones          | INTEGER      | NOT NULL, DEFAULT 0     | Días de vacaciones                       |
| dias_cesado              | INTEGER      | NOT NULL, DEFAULT 0     | Días como cesado                         |
| dias_licencia_paternidad | INTEGER      | NOT NULL, DEFAULT 0     | Días licencia paternidad                 |
| dias_licencia_sin_goce   | INTEGER      | NOT NULL, DEFAULT 0     | Días licencia sin goce                   |
| dias_suspension          | INTEGER      | NOT NULL, DEFAULT 0     | Días de suspensión                       |
| feriados_trabajados      | INTEGER      | NOT NULL, DEFAULT 0     | Feriados trabajados                      |
| observaciones            | TEXT         | NULL                    | Observaciones del periodo                |
| created_at               | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creación                        |
| updated_at               | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Última actualización                     |

**Características especiales:**

- **Empleado opcional:** empleado_id puede ser NULL para empleados no registrados
- **DNI obligatorio:** Siempre se registra DNI para identificación
- **Campos numéricos:** Validación automática >= 0 para todos los días
- **Integridad referencial:** Cascade delete con tareo padre

**Índices:**

- `INDEX idx_tareo_empleados_tareo ON tareo_empleados(tareo_id)`
- `INDEX idx_tareo_empleados_dni ON tareo_empleados(dni)`
- `INDEX idx_tareo_empleados_empleado ON tareo_empleados(empleado_id)`
- `INDEX idx_tareo_empleados_zona ON tareo_empleados(zona, tareo_id)`

## Relaciones entre Tablas

### Diagrama de Relaciones Actualizado

```
empleados (1) ----> (1) informacion_laboral
empleados (1) ----> (N) contratos
empleados (1) ----> (1) documentacion
empleados (1) ----> (1) contacto
empleados (1) ----> (1) fondos_pension
empleados (1) ----> (N) salarios
empleados (1) ----> (1) informacion_hijos
empleados (1) ----> (N) tareo_empleados
tareos (1) ----> (N) tareo_empleados
```

### Definición de Claves Foráneas

| Tabla               | Campo       | Referencia                       |
| ------------------- | ----------- | -------------------------------- |
| informacion_laboral | empleado_id | empleados(id) ON DELETE CASCADE  |
| contratos           | empleado_id | empleados(id) ON DELETE CASCADE  |
| documentacion       | empleado_id | empleados(id) ON DELETE CASCADE  |
| contacto            | empleado_id | empleados(id) ON DELETE CASCADE  |
| fondos_pension      | empleado_id | empleados(id) ON DELETE CASCADE  |
| salarios            | empleado_id | empleados(id) ON DELETE CASCADE  |
| informacion_hijos   | empleado_id | empleados(id) ON DELETE CASCADE  |
| tareo_empleados     | tareo_id    | tareos(id) ON DELETE CASCADE     |
| tareo_empleados     | empleado_id | empleados(id) ON DELETE SET NULL |

### Relaciones Módulo Tareos

**Integridad de datos:**

- **tareo_empleados.tareo_id:** Cascade delete - si se elimina tareo, se eliminan empleados
- **tareo_empleados.empleado_id:** Set NULL - si se elimina empleado, mantiene registro tareo
- **Búsqueda bidireccional:** Empleado puede tener múltiples registros tareo
- **Periodo único:** Un tareo por ubicación/turno/mes

## Procesamiento Automático de Tareos

### Flujo de Procesamiento

1. **Configuración:** Sistema configurado con carpeta Google Drive
2. **Detección:** Búsqueda automática de archivos XLSX según patrón
3. **Parseo:** Extracción ubicación/turno/periodo del nombre archivo
4. **Descarga:** Descarga automática archivo desde Google Drive
5. **Conversión:** Conversión XLSX a datos estructurados con SheetJS
6. **Mapeo:** Detección inteligente columnas (DNI, días trabajados, etc.)
7. **Validación:** Validación datos empleados y conceptos laborales
8. **Inserción:** Inserción en tablas tareos y tareo_empleados
9. **Auditoría:** Registro estado procesamiento y errores

### Patrones de Nombres Soportados

- **Con turno:** `Ubicacion Turno Dia/Noche Mes Año.xlsx`
- **Sin turno:** `Ubicacion Mes Año.xlsx`
- **Ejemplos válidos:**
  - Puente Piedra Turno Dia Agosto 2025.xlsx
  - Base San Antonio Agosto 2025.xlsx
  - Centro Lima Turno Noche Septiembre 2025.xlsx

### Detección Automática de Columnas

| Campo           | Variaciones Detectadas                        |
| --------------- | --------------------------------------------- |
| DNI             | dni, documento, doc, cedula, numero documento |
| Nombres         | nombres, trabajador, empleado, personal       |
| Zona            | zona, area, sector, ubicacion, ruta           |
| Placa           | placa, placas, vehiculo, numero placa         |
| CUT             | cut, codigo, codigo trabajador                |
| Tipo Unidad     | tipo unidad, tipo, categoria, clase unidad    |
| Dias Trabajados | dias trabajados, trabajados, dt               |
| Faltas          | faltas, inasistencias, df                     |
| Permisos        | permisos, permiso, dp                         |
| Vacaciones      | vacaciones, vacac, dv                         |

## Consideraciones Técnicas

### Tipos de Datos Específicos

| Tipo         | Descripción                                          |
| ------------ | ---------------------------------------------------- |
| SERIAL       | Auto-incremental de 4 bytes, rango 1 a 2,147,483,647 |
| VARCHAR(n)   | Cadena de caracteres variable hasta n caracteres     |
| TEXT         | Cadena de caracteres de longitud ilimitada           |
| DATE         | Fecha en formato YYYY-MM-DD                          |
| TIMESTAMP    | Fecha y hora con zona horaria                        |
| DECIMAL(p,s) | Número decimal con p dígitos totales y s decimales   |
| BOOLEAN      | Valor lógico verdadero/falso                         |
| INTEGER      | Número entero de 4 bytes                             |
| CHAR(n)      | Cadena de caracteres fija de n caracteres            |

### Convenciones de Nomenclatura

- **Tablas:** Nombres en plural, minúsculas, separados por guion bajo
- **Campos:** Nombres descriptivos, minúsculas, separados por guion bajo
- **Índices:** Prefijo `idx_` seguido de tabla y campos
- **Claves Foráneas:** Prefijo `fk_` seguido de tabla origen
- **Restricciones:** Prefijo `chk_` para validaciones

### Configuraciones Requeridas

- **Zona Horaria:** UTC para campos timestamp
- **Codificación:** UTF-8 para soporte completo de caracteres
- **Collation:** es_PE.UTF-8 para ordenamiento en español
- **Backup:** Configuración de WAL para Point-in-Time Recovery
- **Google Drive API:** Service Account con permisos de lectura
- **Procesamiento XLSX:** SheetJS para conversión de archivos

### Rendimiento y Optimización

- **Índices Compuestos:** Configurados para consultas frecuentes multi-columna
- **Índices Parciales:** WHERE clauses para filtros comunes (estado = 'ACTIVO')
- **Campos Calculados:** total_hijos como campo GENERATED para performance
- **Índices Tareos:** Optimización para consultas por periodo y ubicación
- **Particionamiento:** Considerar particionamiento por mes_anio para tareos grandes

## Guía de Migración v2.0 -> v3.0

### Cambios Estructurales

| Cambio              | Tipo            | Impacto | Acción                     |
| ------------------- | --------------- | ------- | -------------------------- |
| tareo_configuracion | NUEVA TABLA     | Ninguno | Crear tabla y seed inicial |
| tareos              | NUEVA TABLA     | Ninguno | Crear tabla con índices    |
| tareo_empleados     | NUEVA TABLA     | Ninguno | Crear tabla con FK         |
| tipo_unidad_maneja  | CAMPO ELIMINADO | Bajo    | Migrar datos si existen    |

### Script de Migración

Para migrar de v2.0 a v3.0, ejecutar el script `migrate_v3.sql` que:

1. Crea las 3 nuevas tablas del módulo tareos
2. Agrega índices especializados para tareos
3. Elimina campo tipo_unidad_maneja si existe
4. Inserta configuración inicial Google Drive
5. Verifica integridad referencial

### Validaciones Post-Migración

- Verificar existencia de 11 tablas totales
- Confirmar nuevos índices de tareos
- Validar configuración Google Drive
- Probar endpoints API de tareos
- Verificar procesamiento XLSX
- Confirmar datos de prueba

## Resumen

### Especificación Completa v3.0

Este documento proporciona la especificación técnica actualizada para implementar la base de datos del Sistema ERP de Recursos Humanos con el nuevo módulo de procesamiento automático de tareos, incluyendo:

- **11 tablas principales** con definiciones actualizadas
- **65+ campos** especializados para gestión de RRHH y tareos
- **25+ índices** optimizados para performance
- **9 relaciones** de integridad referencial
- **Procesamiento automático** de archivos XLSX desde Google Drive
- **Detección inteligente** de estructura de tareos
- **Mapeo automático** de columnas de empleados
- **Validación completa** de datos laborales

### Cumplimiento de Requerimientos v3.0

La especificación v3.0 cumple con todos los requerimientos del sistema ERP:

- Gestión completa de recursos humanos (v1.0-v2.0)
- Procesamiento automático de tareos desde Google Drive
- Conversión automática XLSX a datos estructurados
- Detección inteligente de columnas y empleados
- Validación de datos laborales y conceptos
- Integración con empleados existentes
- Auditoría completa de procesamiento
- Escalabilidad para volúmenes grandes de tareos
- Integridad de datos garantizada
- APIs REST optimizadas para consultas

### Módulo Tareos - Funcionalidades

- **Configuración flexible:** Múltiples carpetas Google Drive
- **Procesamiento masivo:** Archivos XLSX automático
- **Parseo inteligente:** Ubicación/turno desde nombre archivo
- **Mapeo automático:** 20+ tipos de columnas detectadas
- **Validación robusta:** DNI, placas, tipos unidad, días laborales
- **Manejo errores:** Logging detallado y recuperación
- **Integración empleados:** Vinculación automática por DNI
- **Auditoría completa:** Estados, fechas, errores por archivo

---

**Documento técnico v3.0 listo para implementación**  
_Base de datos optimizada para PostgreSQL 15.x con Prisma ORM_  
_Incluye módulo completo de procesamiento automático de tareos_  
_Versión 3.0 - Septiembre 2025_
