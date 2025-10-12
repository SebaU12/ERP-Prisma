# ESPECIFICACION TECNICA

## BASE DE DATOS SISTEMA ERP

### MODULO DE RECURSOS HUMANOS

**Cliente:** TECNOLOGIAS ECOLOGICAS PRISMA SAC  
**Proyecto:** Sistema ERP - Especificacion Base de Datos  
**Fecha:** [Fecha actual]  
**Version:** 3.3  
**Tipo:** Especificacion Tecnica con Modulo Tareos, Informacion Bancaria y Tipos de Empleado

_Documento Tecnico Confidencial_  
_Especificacion para implementacion de base de datos PostgreSQL_

---

## Indice

- [Introduccion](#introduccion)
- [Especificacion de Tablas](#especificacion-de-tablas)
- [Relaciones entre Tablas](#relaciones-entre-tablas)
- [Procesamiento Automatico de Tareos](#procesamiento-automatico-de-tareos)
- [Consideraciones Tecnicas](#consideraciones-tecnicas)
- [Guia de Migracion v3.2 -> v3.3](#guia-de-migracion-v32---v33)
- [Resumen](#resumen)

---

## Introduccion

### Proposito del Documento

Este documento especifica la estructura completa y actualizada de la base de datos PostgreSQL para el Sistema ERP de Recursos Humanos de **TECNOLOGIAS ECOLOGICAS PRISMA SAC**. Contiene las definiciones tecnicas necesarias para la implementacion correcta del esquema de base de datos con las mejoras aplicadas en la version 3.3, incluyendo el modulo completo de procesamiento automatico de tareos, la tabla de informacion bancaria, y la clasificacion de empleados por tipo.

### Alcance

La especificacion incluye:

- Definicion de 13 tablas principales del sistema
- Especificacion de tipos de datos y restricciones actualizadas
- Indices requeridos para optimizacion
- Claves primarias y foraneas
- Relaciones entre entidades
- Modulo completo de procesamiento de tareos
- Tabla de informacion bancaria para datos de nomina
- Tabla de tipos de empleado para clasificacion operativa
- Integracion con Google Drive para archivos XLSX

### Cambios en Version 3.3

- **Nueva tabla tipos_empleado:** Tabla catalogo para clasificacion de empleados
- **Campo agregado en informacion_laboral:** tipo_empleado_id para relacion con tipos
- **Indices especializados:** Optimizacion para consultas por tipo de empleado
- **Relacion N:1:** Informacion laboral con tipo de empleado
- **Datos predefinidos:** OPERATIVO (id=1), ADMINISTRATIVO (id=2), CESADO (id=3)

### Tecnologia Base

- **Motor de Base de Datos:** PostgreSQL 15.x
- **Codificacion:** UTF-8
- **Zona Horaria:** UTC
- **Esquema:** public
- **ORM:** Prisma 6.16.2+
- **Procesamiento:** SheetJS (XLSX) + Google Drive API

## Especificacion de Tablas

### Tabla: tipos_empleado

**Proposito:** Catalogo de tipos de empleado para clasificacion operativa y administrativa.

| Campo       | Tipo         | Restricciones           | Descripcion                    |
| ----------- | ------------ | ----------------------- | ------------------------------ |
| id          | SERIAL       | PRIMARY KEY             | Identificador unico            |
| nombre      | VARCHAR(50)  | UNIQUE, NOT NULL        | Nombre del tipo de empleado    |
| descripcion | VARCHAR(200) | NULL                    | Descripcion del tipo           |
| activo      | BOOLEAN      | NOT NULL, DEFAULT TRUE  | Estado del tipo                |
| created_at  | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creacion del registro |
| updated_at  | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Ultima actualizacion           |

**Tipos Predefinidos:**

| ID  | Nombre         | Descripcion                          |
| --- | -------------- | ------------------------------------ |
| 1   | OPERATIVO      | Personal operativo de campo          |
| 2   | ADMINISTRATIVO | Personal administrativo de oficina   |
| 3   | CESADO         | Personal que ha cesado sus funciones |

**Indices:**

- `UNIQUE INDEX idx_tipos_empleado_nombre ON tipos_empleado(nombre)`

### Tabla: empleados

**Proposito:** Almacena informacion personal basica e inmutable del empleado.

| Campo            | Tipo         | Restricciones                  | Descripcion                     |
| ---------------- | ------------ | ------------------------------ | ------------------------------- |
| id               | SERIAL       | PRIMARY KEY                    | Identificador unico interno     |
| dni              | VARCHAR(8)   | UNIQUE, NOT NULL               | Documento Nacional de Identidad |
| apellido_paterno | VARCHAR(50)  | NOT NULL                       | Apellido paterno                |
| apellido_materno | VARCHAR(50)  | NOT NULL                       | Apellido materno                |
| nombres          | VARCHAR(100) | NOT NULL                       | Nombres completos               |
| fecha_nacimiento | DATE         | NOT NULL                       | Fecha de nacimiento             |
| sexo             | CHAR(1)      | NULL, CHECK(sexo IN ('M','F')) | Sexo del empleado               |
| nacionalidad     | VARCHAR(30)  | NULL, DEFAULT 'PERUANA'        | Nacionalidad                    |
| estado_civil     | VARCHAR(20)  | NULL                           | Estado civil actual             |
| created_at       | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Fecha de creacion del registro  |
| updated_at       | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Ultima actualizacion            |

**Indices:**

- `UNIQUE INDEX idx_empleados_dni ON empleados(dni)`
- `INDEX idx_empleados_apellidos ON empleados(apellido_paterno, apellido_materno)`
- `INDEX idx_empleados_nombre_completo ON empleados(apellido_paterno, apellido_materno, nombres)`

### Tabla: informacion_laboral

**Proposito:** Contiene datos del empleo actual, ubicacion laboral y clasificacion por tipo.

| Campo                   | Tipo         | Restricciones              | Descripcion                             |
| ----------------------- | ------------ | -------------------------- | --------------------------------------- |
| id                      | SERIAL       | PRIMARY KEY                | Identificador unico                     |
| empleado_id             | INTEGER      | FOREIGN KEY, NOT NULL      | Referencia a empleados(id)              |
| tipo_empleado_id        | INTEGER      | FOREIGN KEY, NOT NULL      | Referencia a tipos_empleado(id)         |
| cargo_ocupacion         | VARCHAR(100) | NOT NULL                   | Cargo o ocupacion actual                |
| area                    | VARCHAR(50)  | NOT NULL                   | Area de trabajo                         |
| ubicacion               | VARCHAR(100) | NOT NULL                   | Ubicacion fisica de trabajo             |
| turno                   | VARCHAR(50)  | NULL                       | Turno de trabajo                        |
| fecha_ingreso           | DATE         | NOT NULL                   | Fecha de ingreso a la empresa           |
| fecha_ingreso_planilla  | DATE         | NULL                       | Fecha de ingreso a planilla             |
| estado                  | VARCHAR(20)  | NOT NULL, DEFAULT 'ACTIVO' | Estado laboral (ACTIVO, PLANILLA, etc.) |
| cargo_politica_salarial | VARCHAR(200) | NULL                       | Cargo segun politica salarial           |
| fecha_ceses             | DATE         | NULL                       | Fecha de cese del empleado              |
| created_at              | TIMESTAMP    | NOT NULL, DEFAULT NOW()    | Fecha de creacion                       |
| updated_at              | TIMESTAMP    | NOT NULL, DEFAULT NOW()    | Ultima actualizacion                    |

**Indices:**

- `UNIQUE INDEX idx_info_laboral_empleado ON informacion_laboral(empleado_id)`
- `INDEX idx_info_laboral_area ON informacion_laboral(area)`
- `INDEX idx_info_laboral_estado ON informacion_laboral(estado)`
- `INDEX idx_empleados_activos ON informacion_laboral(empleado_id, area) WHERE estado IN ('ACTIVO', 'PLANILLA')`
- `INDEX idx_info_laboral_ceses ON informacion_laboral(fecha_ceses)`
- `INDEX idx_info_laboral_tipo ON informacion_laboral(tipo_empleado_id)`
- `INDEX idx_info_laboral_tipo_estado ON informacion_laboral(tipo_empleado_id, estado)`

### Tabla: contratos

**Proposito:** Historial completo de contratos laborales con numeracion automatica.

| Campo             | Tipo          | Restricciones               | Descripcion                                  |
| ----------------- | ------------- | --------------------------- | -------------------------------------------- |
| id                | SERIAL        | PRIMARY KEY                 | Identificador unico interno                  |
| empleado_id       | INTEGER       | FOREIGN KEY, NOT NULL       | Referencia a empleados(id)                   |
| numero_contrato   | INTEGER       | NOT NULL                    | Numero secuencial del contrato por empleado  |
| tipo_contrato     | VARCHAR(50)   | NOT NULL                    | Tipo de contrato (INDETERMINADO, PLAZO FIJO) |
| fecha_inicio      | DATE          | NOT NULL                    | Fecha de inicio del contrato                 |
| fecha_vencimiento | DATE          | NULL                        | Fecha de vencimiento                         |
| estado            | VARCHAR(20)   | NOT NULL, DEFAULT 'VIGENTE' | Estado del contrato                          |
| observaciones     | TEXT          | NULL                        | Observaciones de RRHH                        |
| motivo_renovacion | VARCHAR(100)  | NULL                        | Motivo de renovacion                         |
| salario_contrato  | DECIMAL(10,2) | NULL                        | Salario acordado                             |
| created_at        | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Fecha de creacion                            |
| updated_at        | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Ultima actualizacion                         |
| created_by        | INTEGER       | NULL                        | Usuario que creo el contrato                 |

**Restricciones Unicas:**

- `UNIQUE(empleado_id, numero_contrato)` - Evita duplicados en numeracion

**Indices:**

- `INDEX idx_contratos_empleado_numero ON contratos(empleado_id, numero_contrato DESC)`
- `INDEX idx_contratos_vigencia ON contratos(fecha_vencimiento, estado)`
- `INDEX idx_contratos_activos ON contratos(empleado_id, estado) WHERE estado = 'VIGENTE'`

### Tabla: documentacion

**Proposito:** Control de documentos requeridos por empleado con tipos de datos flexibles.

| Campo                         | Tipo         | Restricciones           | Descripcion                                               |
| ----------------------------- | ------------ | ----------------------- | --------------------------------------------------------- |
| id                            | SERIAL       | PRIMARY KEY             | Identificador unico                                       |
| empleado_id                   | INTEGER      | FOREIGN KEY, NOT NULL   | Referencia a empleados(id)                                |
| f16_ficha_registral           | VARCHAR(100) | NULL                    | Ficha registral F16 (puede ser fecha, texto o indicador)  |
| decl_jurada_domicilio         | VARCHAR(100) | NULL                    | Declaracion jurada (puede ser fecha, texto o indicador)   |
| copia_dni                     | VARCHAR(100) | NULL                    | Copia DNI (puede ser fecha de entrega o indicador)        |
| copia_brevete                 | VARCHAR(100) | NULL                    | Tipo de brevete o indicador (ej: 'A III-C', 'B IIc', 'X') |
| fecha_vencimiento_brevete     | DATE         | NULL                    | Fecha vencimiento brevete                                 |
| carnet_sanidad                | VARCHAR(100) | NULL                    | Carnet sanidad (puede ser fecha de emision o indicador)   |
| ante_policiales_fecha_emision | DATE         | NULL                    | Fecha emision antecedentes policiales                     |
| ante_penales_fecha_emision    | DATE         | NULL                    | Fecha emision antecedentes penales                        |
| ante_judiciales_fecha_emision | DATE         | NULL                    | Fecha emision antecedentes judiciales                     |
| curriculum_vitae              | VARCHAR(100) | NULL                    | CV presentado (puede ser fecha, texto o indicador)        |
| alta_sunat                    | VARCHAR(100) | NULL                    | Alta en SUNAT (puede ser fecha, texto o indicador)        |
| dni_hijos                     | VARCHAR(100) | NULL                    | DNI de hijos (puede ser fecha, texto o indicador)         |
| certificados                  | VARCHAR(100) | NULL                    | Descripcion certificados (ej: '-', 'Certificados IT')     |
| anexo_ii_contrato             | VARCHAR(100) | NULL                    | Anexo II contrato (puede ser fecha, texto o indicador)    |
| created_at                    | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creacion                                         |
| updated_at                    | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Ultima actualizacion                                      |

**Notas de Implementacion:**

- Los campos VARCHAR(100) permiten flexibilidad para almacenar diferentes tipos de valores: fechas formateadas, indicadores ('X', 'SI', 'NO'), o texto descriptivo
- Los campos de fechas de emision de antecedentes son DATE para precision
- fecha_vencimiento_brevete es DATE para facilitar alertas de vencimiento

**Indices:**

- `UNIQUE INDEX idx_documentacion_empleado ON documentacion(empleado_id)`
- `INDEX idx_documentacion_brevete_venc ON documentacion(fecha_vencimiento_brevete)`

### Tabla: contacto

**Proposito:** Informacion de contacto actualizable del empleado.

| Campo                        | Tipo         | Restricciones           | Descripcion                  |
| ---------------------------- | ------------ | ----------------------- | ---------------------------- |
| id                           | SERIAL       | PRIMARY KEY             | Identificador unico          |
| empleado_id                  | INTEGER      | FOREIGN KEY, NOT NULL   | Referencia a empleados(id)   |
| direccion                    | TEXT         | NOT NULL                | Direccion completa           |
| telefono_movil               | VARCHAR(15)  | NULL                    | Telefono movil               |
| telefono_fijo                | VARCHAR(15)  | NULL                    | Telefono fijo                |
| email_personal               | VARCHAR(100) | NULL                    | Email personal               |
| email_corporativo            | VARCHAR(100) | NULL                    | Email corporativo            |
| contacto_emergencia_nombre   | VARCHAR(100) | NULL                    | Nombre contacto emergencia   |
| contacto_emergencia_telefono | VARCHAR(15)  | NULL                    | Telefono contacto emergencia |
| contacto_emergencia_relacion | VARCHAR(50)  | NULL                    | Relacion contacto emergencia |
| created_at                   | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creacion            |
| updated_at                   | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Ultima actualizacion         |

**Indices:**

- `UNIQUE INDEX idx_contacto_empleado ON contacto(empleado_id)`
- `INDEX idx_contacto_email ON contacto(email_corporativo)`

### Tabla: fondos_pension

**Proposito:** Informacion de fondos de pension y AFP.

| Campo               | Tipo          | Restricciones                                  | Descripcion                |
| ------------------- | ------------- | ---------------------------------------------- | -------------------------- |
| id                  | SERIAL        | PRIMARY KEY                                    | Identificador unico        |
| empleado_id         | INTEGER       | FOREIGN KEY, NOT NULL                          | Referencia a empleados(id) |
| tipo_pension        | VARCHAR(10)   | NOT NULL, CHECK(tipo_pension IN ('SPP','SNP')) | Sistema pension            |
| afp_nombre          | VARCHAR(50)   | NULL                                           | Nombre de la AFP           |
| numero_cuspp        | VARCHAR(12)   | NULL                                           | Numero CUSPP               |
| fecha_afiliacion    | DATE          | NULL                                           | Fecha de afiliacion        |
| comision_porcentaje | DECIMAL(5,4)  | NULL                                           | Porcentaje comision        |
| seguro_porcentaje   | DECIMAL(5,4)  | NULL                                           | Porcentaje seguro          |
| fondo_tipo          | VARCHAR(10)   | NULL                                           | Tipo de fondo              |
| aporte_voluntario   | DECIMAL(10,2) | NULL, DEFAULT 0                                | Aporte voluntario mensual  |
| estado              | VARCHAR(20)   | NOT NULL, DEFAULT 'ACTIVO'                     | Estado afiliacion          |
| created_at          | TIMESTAMP     | NOT NULL, DEFAULT NOW()                        | Fecha de creacion          |
| updated_at          | TIMESTAMP     | NOT NULL, DEFAULT NOW()                        | Ultima actualizacion       |

**Indices:**

- `UNIQUE INDEX idx_fondos_empleado ON fondos_pension(empleado_id)`
- `INDEX idx_fondos_afp ON fondos_pension(afp_nombre)`
- `INDEX idx_fondos_cuspp ON fondos_pension(numero_cuspp)`

### Tabla: salarios

**Proposito:** Estructura salarial y beneficios del empleado.

| Campo                     | Tipo          | Restricciones               | Descripcion                |
| ------------------------- | ------------- | --------------------------- | -------------------------- |
| id                        | SERIAL        | PRIMARY KEY                 | Identificador unico        |
| empleado_id               | INTEGER       | FOREIGN KEY, NOT NULL       | Referencia a empleados(id) |
| sueldo_basico             | DECIMAL(10,2) | NOT NULL                    | Sueldo basico mensual      |
| asignacion_familiar       | DECIMAL(10,2) | NULL, DEFAULT 0             | Asignacion familiar        |
| bonificacion_especial     | DECIMAL(10,2) | NULL, DEFAULT 0             | Bonificacion especial      |
| horas_extra_autorizadas   | INTEGER       | NULL, DEFAULT 0             | Horas extra autorizadas    |
| tarifa_hora_extra         | DECIMAL(8,2)  | NULL                        | Tarifa por hora extra      |
| bonificacion_movilidad    | DECIMAL(8,2)  | NULL, DEFAULT 0             | Bonificacion movilidad     |
| bonificacion_alimentacion | DECIMAL(8,2)  | NULL, DEFAULT 0             | Bonificacion alimentacion  |
| otros_ingresos            | DECIMAL(10,2) | NULL, DEFAULT 0             | Otros ingresos fijos       |
| descuento_tardanzas       | DECIMAL(8,2)  | NULL, DEFAULT 0             | Descuento tardanzas        |
| descuento_faltas          | DECIMAL(8,2)  | NULL, DEFAULT 0             | Descuento faltas           |
| prestamos_empresa         | DECIMAL(10,2) | NULL, DEFAULT 0             | Prestamos empresa          |
| otros_descuentos          | DECIMAL(10,2) | NULL, DEFAULT 0             | Otros descuentos           |
| fecha_vigencia_desde      | DATE          | NOT NULL                    | Inicio vigencia            |
| fecha_vigencia_hasta      | DATE          | NULL                        | Fin vigencia               |
| estado                    | VARCHAR(20)   | NOT NULL, DEFAULT 'VIGENTE' | Estado registro            |
| created_at                | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Fecha de creacion          |
| updated_at                | TIMESTAMP     | NOT NULL, DEFAULT NOW()     | Ultima actualizacion       |

**Indices:**

- `INDEX idx_salarios_empleado ON salarios(empleado_id, fecha_vigencia_desde)`
- `INDEX idx_salarios_vigencia ON salarios(fecha_vigencia_desde, fecha_vigencia_hasta, estado)`

### Tabla: informacion_hijos

**Proposito:** Registro de hijos por empleado segun rangos de edad para beneficios.

| Campo               | Tipo      | Restricciones                  | Descripcion                |
| ------------------- | --------- | ------------------------------ | -------------------------- |
| id                  | SERIAL    | PRIMARY KEY                    | Identificador unico        |
| empleado_id         | INTEGER   | FOREIGN KEY, NOT NULL          | Referencia a empleados(id) |
| rango_0_3           | INTEGER   | NOT NULL, DEFAULT 0            | Hijos entre 0-3 anos       |
| rango_3_6           | INTEGER   | NOT NULL, DEFAULT 0            | Hijos entre 3-6 anos       |
| rango_6_9           | INTEGER   | NOT NULL, DEFAULT 0            | Hijos entre 6-9 anos       |
| rango_9_12          | INTEGER   | NOT NULL, DEFAULT 0            | Hijos entre 9-12 anos      |
| total_hijos         | INTEGER   | NOT NULL, DEFAULT 0            | Total calculado            |
| fecha_actualizacion | DATE      | NOT NULL, DEFAULT CURRENT_DATE | Fecha actualizacion        |
| observaciones       | TEXT      | NULL                           | Observaciones cambios      |
| created_at          | TIMESTAMP | NOT NULL, DEFAULT NOW()        | Fecha de creacion          |
| updated_at          | TIMESTAMP | NOT NULL, DEFAULT NOW()        | Ultima actualizacion       |

**Restricciones:**

- `CHECK (rango_0_3 >= 0 AND rango_3_6 >= 0 AND rango_6_9 >= 0 AND rango_9_12 >= 0)`

**Indices:**

- `UNIQUE INDEX idx_hijos_empleado ON informacion_hijos(empleado_id)`
- `INDEX idx_hijos_total ON informacion_hijos(total_hijos) WHERE total_hijos > 0`

### Tabla: informacion_bancaria

**Proposito:** Datos bancarios del empleado para procesamiento de nomina y pagos.

| Campo              | Tipo          | Restricciones              | Descripcion                           |
| ------------------ | ------------- | -------------------------- | ------------------------------------- |
| id                 | SERIAL        | PRIMARY KEY                | Identificador unico                   |
| empleado_id        | INTEGER       | FOREIGN KEY, NOT NULL      | Referencia a empleados(id)            |
| banco              | VARCHAR(50)   | NOT NULL                   | Nombre del banco                      |
| numero_cuenta      | VARCHAR(30)   | NOT NULL                   | Numero de cuenta bancaria             |
| cci                | VARCHAR(20)   | NOT NULL                   | Codigo cuenta interbancario           |
| descuento_judicial | DECIMAL(10,2) | NULL                       | Monto de descuento judicial mensual   |
| estado             | VARCHAR(20)   | NOT NULL, DEFAULT 'ACTIVO' | Estado de la cuenta (ACTIVO/INACTIVO) |
| created_at         | TIMESTAMP     | NOT NULL, DEFAULT NOW()    | Fecha de creacion                     |
| updated_at         | TIMESTAMP     | NOT NULL, DEFAULT NOW()    | Ultima actualizacion                  |

**Caracteristicas:**

- Relacion 1:1 con empleados (una cuenta activa por empleado)
- numero_cuenta almacenado como VARCHAR para preservar ceros a la izquierda
- cci almacena el codigo interbancario de 20 digitos
- descuento_judicial puede ser NULL si no aplica
- estado permite manejar cuentas antiguas sin eliminarlas

**Indices:**

- `UNIQUE INDEX idx_info_bancaria_empleado ON informacion_bancaria(empleado_id)`
- `INDEX idx_info_bancaria_banco ON informacion_bancaria(banco)`
- `INDEX idx_info_bancaria_estado ON informacion_bancaria(estado)`

**Casos de Uso:**

- Generacion de archivos de nomina para transferencias bancarias
- Control de descuentos judiciales automaticos
- Validacion de datos bancarios antes de pagos
- Historial de cambios de cuentas bancarias

### Tabla: tareo_configuracion

**Proposito:** Configuracion para procesamiento automatico de tareos desde Google Drive.

| Campo           | Tipo         | Restricciones           | Descripcion                            |
| --------------- | ------------ | ----------------------- | -------------------------------------- |
| id              | SERIAL       | PRIMARY KEY             | Identificador unico                    |
| drive_folder_id | VARCHAR(100) | NOT NULL                | ID de carpeta en Google Drive          |
| patron_archivo  | VARCHAR(200) | NOT NULL                | Patron regex para identificar archivos |
| activo          | BOOLEAN      | NOT NULL, DEFAULT TRUE  | Configuracion activa                   |
| created_at      | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creacion                      |
| updated_at      | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Ultima actualizacion                   |

**Funcionalidad:**

- Integracion Google Drive: Configuracion de carpeta para archivos XLSX
- Patrones flexibles: Regex personalizable para nombres de archivo
- Configuracion multiple: Soporte para diferentes carpetas por periodo
- Estado activo: Control de configuraciones vigentes

### Tabla: tareos

**Proposito:** Registro maestro de archivos de tareo procesados desde Google Drive.

| Campo               | Tipo         | Restricciones                  | Descripcion                           |
| ------------------- | ------------ | ------------------------------ | ------------------------------------- |
| id                  | SERIAL       | PRIMARY KEY                    | Identificador unico                   |
| mes_anio            | VARCHAR(7)   | NOT NULL                       | Periodo formato "2025-08"             |
| ubicacion           | VARCHAR(100) | NOT NULL                       | Ubicacion extraida del nombre archivo |
| turno               | VARCHAR(20)  | NULL                           | Turno extraido del nombre archivo     |
| nombre_archivo      | VARCHAR(200) | NOT NULL                       | Nombre completo archivo original      |
| archivo_drive_url   | TEXT         | NULL                           | URL completa en Google Drive          |
| archivo_drive_id    | VARCHAR(100) | NULL                           | ID del archivo en Google Drive        |
| total_empleados     | INTEGER      | NOT NULL, DEFAULT 0            | Total empleados procesados            |
| estado              | VARCHAR(20)  | NOT NULL, DEFAULT 'PROCESANDO' | Estado procesamiento                  |
| error_mensaje       | TEXT         | NULL                           | Mensaje de error si falla             |
| fecha_procesamiento | TIMESTAMP    | NULL                           | Fecha/hora de procesamiento           |
| created_at          | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Fecha de creacion                     |
| updated_at          | TIMESTAMP    | NOT NULL, DEFAULT NOW()        | Ultima actualizacion                  |

**Estados validos:**

- `PROCESANDO` - Archivo en proceso de lectura y conversion
- `COMPLETO` - Procesamiento exitoso, datos insertados
- `ERROR` - Error en procesamiento, ver error_mensaje

**Indices:**

- `INDEX idx_tareos_mes_ubicacion ON tareos(mes_anio, ubicacion)`
- `INDEX idx_tareos_estado ON tareos(estado)`

### Tabla: tareo_empleados

**Proposito:** Detalle de empleados por tareo con dias trabajados y conceptos laborales.

| Campo                    | Tipo         | Restricciones           | Descripcion                              |
| ------------------------ | ------------ | ----------------------- | ---------------------------------------- |
| id                       | SERIAL       | PRIMARY KEY             | Identificador unico                      |
| tareo_id                 | INTEGER      | FOREIGN KEY, NOT NULL   | Referencia a tareos(id)                  |
| empleado_id              | INTEGER      | FOREIGN KEY, NULL       | Referencia a empleados(id)               |
| dni                      | VARCHAR(8)   | NOT NULL                | DNI del empleado                         |
| zona                     | VARCHAR(100) | NULL                    | Zona de trabajo del empleado             |
| placa                    | VARCHAR(20)  | NULL                    | Placa del vehiculo asignado              |
| cut                      | VARCHAR(50)  | NULL                    | Codigo unico trabajador                  |
| tipo_unidad              | VARCHAR(100) | NULL                    | Tipo de unidad (COMPACTA, BARANDA, etc.) |
| vueltas                  | INTEGER      | NOT NULL, DEFAULT 0     | Numero de vueltas realizadas             |
| dias_trabajados          | INTEGER      | NOT NULL, DEFAULT 0     | Dias trabajados en el periodo            |
| dias_doble_turno         | INTEGER      | NOT NULL, DEFAULT 0     | Dias con doble turno                     |
| dias_faltas              | INTEGER      | NOT NULL, DEFAULT 0     | Dias de inasistencia                     |
| dias_permisos            | INTEGER      | NOT NULL, DEFAULT 0     | Dias con permiso                         |
| dias_descanso_medico     | INTEGER      | NOT NULL, DEFAULT 0     | Dias de descanso medico                  |
| dias_descanso_laboral    | INTEGER      | NOT NULL, DEFAULT 0     | Dias de descanso laboral                 |
| dias_vacaciones          | INTEGER      | NOT NULL, DEFAULT 0     | Dias de vacaciones                       |
| dias_cesado              | INTEGER      | NOT NULL, DEFAULT 0     | Dias como cesado                         |
| dias_licencia_paternidad | INTEGER      | NOT NULL, DEFAULT 0     | Dias licencia paternidad                 |
| dias_licencia_sin_goce   | INTEGER      | NOT NULL, DEFAULT 0     | Dias licencia sin goce                   |
| dias_suspension          | INTEGER      | NOT NULL, DEFAULT 0     | Dias de suspension                       |
| feriados_trabajados      | INTEGER      | NOT NULL, DEFAULT 0     | Feriados trabajados                      |
| observaciones            | TEXT         | NULL                    | Observaciones del periodo                |
| created_at               | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Fecha de creacion                        |
| updated_at               | TIMESTAMP    | NOT NULL, DEFAULT NOW() | Ultima actualizacion                     |

**Caracteristicas especiales:**

- Empleado opcional: empleado_id puede ser NULL para empleados no registrados
- DNI obligatorio: Siempre se registra DNI para identificacion
- Campos numericos: Validacion automatica >= 0 para todos los dias
- Integridad referencial: Cascade delete con tareo padre

**Indices:**

- `INDEX idx_tareo_empleados_tareo ON tareo_empleados(tareo_id)`
- `INDEX idx_tareo_empleados_dni ON tareo_empleados(dni)`
- `INDEX idx_tareo_empleados_empleado ON tareo_empleados(empleado_id)`

## Relaciones entre Tablas

### Diagrama de Relaciones Actualizado

```

tipos_empleado (1) ----> (N) informacion_laboral
empleados (1) ----> (1) informacion_laboral
empleados (1) ----> (N) contratos
empleados (1) ----> (1) documentacion
empleados (1) ----> (1) contacto
empleados (1) ----> (1) fondos_pension
empleados (1) ----> (N) salarios
empleados (1) ----> (1) informacion_hijos
empleados (1) ----> (1) informacion_bancaria
empleados (1) ----> (N) tareo_empleados
tareos (1) ----> (N) tareo_empleados

```

### Definicion de Claves Foraneas

| Tabla                | Campo            | Referencia                       |
| -------------------- | ---------------- | -------------------------------- |
| informacion_laboral  | empleado_id      | empleados(id) ON DELETE CASCADE  |
| informacion_laboral  | tipo_empleado_id | tipos_empleado(id)               |
| contratos            | empleado_id      | empleados(id) ON DELETE CASCADE  |
| documentacion        | empleado_id      | empleados(id) ON DELETE CASCADE  |
| contacto             | empleado_id      | empleados(id) ON DELETE CASCADE  |
| fondos_pension       | empleado_id      | empleados(id) ON DELETE CASCADE  |
| salarios             | empleado_id      | empleados(id) ON DELETE CASCADE  |
| informacion_hijos    | empleado_id      | empleados(id) ON DELETE CASCADE  |
| informacion_bancaria | empleado_id      | empleados(id) ON DELETE CASCADE  |
| tareo_empleados      | tareo_id         | tareos(id) ON DELETE CASCADE     |
| tareo_empleados      | empleado_id      | empleados(id) ON DELETE SET NULL |

### Relaciones Tipos de Empleado

**Clasificacion operativa:**

- tipos_empleado.id: Catalogo predefinido con 3 tipos
- informacion_laboral.tipo_empleado_id: Relacion obligatoria N:1
- No permite DELETE CASCADE: Los tipos son datos de catalogo
- Facilita consultas por tipo: Operativos vs Administrativos vs Cesados
- Indices optimizados: Consultas rapidas por tipo y estado

### Relaciones Modulo Tareos

**Integridad de datos:**

- tareo_empleados.tareo_id: Cascade delete - si se elimina tareo, se eliminan empleados
- tareo_empleados.empleado_id: Set NULL - si se elimina empleado, mantiene registro tareo
- Busqueda bidireccional: Empleado puede tener multiples registros tareo
- Periodo unico: Un tareo por ubicacion/turno/mes

### Relaciones Informacion Bancaria

**Integridad de datos:**

- informacion_bancaria.empleado_id: Cascade delete - si se elimina empleado, se elimina info bancaria
- Relacion 1:1: Un empleado tiene una cuenta bancaria activa
- Estado de cuenta: Permite desactivar sin eliminar
- Auditoria completa: Timestamps de creacion y modificacion

## Procesamiento Automatico de Tareos

### Flujo de Procesamiento

1. Configuracion: Sistema configurado con carpeta Google Drive
2. Deteccion: Busqueda automatica de archivos XLSX segun patron
3. Parseo: Extraccion ubicacion/turno/periodo del nombre archivo
4. Descarga: Descarga automatica archivo desde Google Drive
5. Conversion: Conversion XLSX a datos estructurados con SheetJS
6. Mapeo: Deteccion inteligente columnas (DNI, dias trabajados, etc.)
7. Validacion: Validacion datos empleados y conceptos laborales
8. Insercion: Insercion en tablas tareos y tareo_empleados
9. Auditoria: Registro estado procesamiento y errores

### Patrones de Nombres Soportados

- Con turno: `Ubicacion Turno Dia/Noche Mes Ano.xlsx`
- Sin turno: `Ubicacion Mes Ano.xlsx`
- Ejemplos validos:
  - Puente Piedra Turno Dia Agosto 2025.xlsx
  - Base San Antonio Agosto 2025.xlsx
  - Centro Lima Turno Noche Septiembre 2025.xlsx

### Deteccion Automatica de Columnas

| Campo            | Variaciones Detectadas                        |
| ---------------- | --------------------------------------------- |
| DNI              | dni, documento, doc, cedula, numero documento |
| Nombres          | nombres, trabajador, empleado, personal       |
| Zona             | zona, area, sector, ubicacion, ruta           |
| Placa            | placa, placas, vehiculo, numero placa         |
| CUT              | cut, codigo, codigo trabajador                |
| Tipo Unidad      | tipo unidad, tipo, categoria, clase unidad    |
| Dias Trabajados  | dias trabajados, trabajados, dt               |
| Faltas           | faltas, inasistencias, df                     |
| Permisos         | permisos, permiso, dp                         |
| Descanso Laboral | descanso laboral, descanso, dl                |
| Vacaciones       | vacaciones, vacac, dv                         |

## Consideraciones Tecnicas

### Tipos de Datos Especificos

| Tipo         | Descripcion                                          |
| ------------ | ---------------------------------------------------- |
| SERIAL       | Auto-incremental de 4 bytes, rango 1 a 2,147,483,647 |
| VARCHAR(n)   | Cadena de caracteres variable hasta n caracteres     |
| TEXT         | Cadena de caracteres de longitud ilimitada           |
| DATE         | Fecha en formato YYYY-MM-DD                          |
| TIMESTAMP    | Fecha y hora con zona horaria                        |
| DECIMAL(p,s) | Numero decimal con p digitos totales y s decimales   |
| BOOLEAN      | Valor logico verdadero/falso                         |
| INTEGER      | Numero entero de 4 bytes                             |
| CHAR(n)      | Cadena de caracteres fija de n caracteres            |

### Convenciones de Nomenclatura

- Tablas: Nombres en plural, minusculas, separados por guion bajo
- Campos: Nombres descriptivos, minusculas, separados por guion bajo
- Indices: Prefijo `idx_` seguido de tabla y campos
- Claves Foraneas: Prefijo `fk_` seguido de tabla origen
- Restricciones: Prefijo `chk_` para validaciones

### Configuraciones Requeridas

- Zona Horaria: UTC para campos timestamp
- Codificacion: UTF-8 para soporte completo de caracteres
- Collation: es_PE.UTF-8 para ordenamiento en espanol
- Backup: Configuracion de WAL para Point-in-Time Recovery
- Google Drive API: Service Account con permisos de lectura
- Procesamiento XLSX: SheetJS para conversion de archivos

### Rendimiento y Optimizacion

- Indices Compuestos: Configurados para consultas frecuentes multi-columna
- Indices Parciales: WHERE clauses para filtros comunes (estado = 'ACTIVO')
- Campos Calculados: total_hijos como campo calculado para performance
- Indices Tareos: Optimizacion para consultas por periodo y ubicacion
- Indices Bancarios: Optimizacion para consultas de nomina
- Indices por Tipo: Optimizacion para consultas por tipo de empleado
- Particionamiento: Considerar particionamiento por mes_anio para tareos grandes

## Guia de Migracion v3.2 -> v3.3

### Cambios Estructurales

| Cambio                       | Tipo         | Impacto | Accion                            |
| ---------------------------- | ------------ | ------- | --------------------------------- |
| tipos_empleado               | TABLA NUEVA  | Alto    | Crear tabla catalogo              |
| tipo_empleado_id             | CAMPO NUEVO  | Alto    | Agregar FK en informacion_laboral |
| idx_tipos_empleado_nombre    | INDICE NUEVO | Bajo    | Crear indice unico                |
| idx_info_laboral_tipo        | INDICE NUEVO | Bajo    | Crear indice                      |
| idx_info_laboral_tipo_estado | INDICE NUEVO | Bajo    | Crear indice compuesto            |
| relacion laboral-tipo        | RELACION N:1 | Medio   | Agregar FK sin CASCADE            |

### Script de Migracion

Para migrar de v3.2 a v3.3, ejecutar las siguientes acciones:

1. Crear tabla tipos_empleado con datos predefinidos
2. Agregar campo tipo_empleado_id en informacion_laboral
3. Insertar tipos predefinidos (OPERATIVO, ADMINISTRATIVO, CESADO)
4. Actualizar registros existentes con tipo apropiado
5. Agregar relacion FK a tipos_empleado
6. Crear indices para tipo y tipo-estado
7. Verificar integridad referencial

### Comandos de Migracion

```bash
cd backend
yarn db:generate
yarn db:migrate
yarn db:seed
```

### Validaciones Post-Migracion

- Verificar existencia de 13 tablas totales
- Confirmar tabla tipos_empleado creada con 3 registros
- Validar campo tipo_empleado_id en informacion_laboral
- Verificar indices en tabla tipos_empleado
- Verificar relacion N:1 con tipos_empleado
- Probar endpoints API actualizados
- Confirmar datos de prueba con tipos asignados
- Validar consultas por tipo de empleado

## Resumen

### Especificacion Completa v3.3

Este documento proporciona la especificacion tecnica actualizada para implementar la base de datos del Sistema ERP de Recursos Humanos con el modulo de procesamiento automatico de tareos, gestion de informacion bancaria, y clasificacion por tipo de empleado, incluyendo:

- 13 tablas principales con definiciones actualizadas
- 75+ campos especializados para gestion de RRHH, tareos, datos bancarios y clasificacion
- 35+ indices optimizados para performance
- 11 relaciones de integridad referencial
- Procesamiento automatico de archivos XLSX desde Google Drive
- Deteccion inteligente de estructura de tareos
- Mapeo automatico de columnas de empleados
- Validacion completa de datos laborales
- Gestion de informacion bancaria para nomina
- Clasificacion de empleados por tipo operativo

### Cumplimiento de Requerimientos v3.3

La especificacion v3.3 cumple con todos los requerimientos del sistema ERP:

- Gestion completa de recursos humanos con campos adicionales
- Clasificacion de empleados por tipo (OPERATIVO, ADMINISTRATIVO, CESADO)
- Consultas optimizadas por tipo de empleado
- Procesamiento automatico de tareos desde Google Drive
- Conversion automatica XLSX a datos estructurados
- Deteccion inteligente de columnas y empleados
- Validacion de datos laborales y conceptos
- Integracion con empleados existentes
- Auditoria completa de procesamiento
- Escalabilidad para volumenes grandes de tareos
- Integridad de datos garantizada
- APIs REST optimizadas para consultas
- Flexibilidad en tipos de datos para documentacion
- Gestion de datos bancarios para procesamiento de nomina
- Control de descuentos judiciales
- Soporte para multiples bancos y cuentas
- Separacion clara entre personal operativo y administrativo

### Modulo Tipos de Empleado - Funcionalidades

- Catalogo predefinido de tipos
- Relacion N:1 con informacion laboral
- Facilita reportes por tipo de personal
- Optimizacion de consultas con indices
- Soporte para futuras expansiones
- Clasificacion clara: Operativo vs Administrativo vs Cesado
- Integridad referencial sin CASCADE
- Auditoria de cambios
- Estado activo/inactivo para tipos

---

**Documento tecnico v3.3 listo para implementacion**  
_Base de datos optimizada para PostgreSQL 15.x con Prisma ORM_  
_Incluye modulo completo de procesamiento automatico de tareos_  
_Incluye tabla de informacion bancaria para gestion de nomina_  
_Incluye tabla de tipos de empleado para clasificacion operativa_  
_Version 3.3 - Actualizada con clasificacion de tipos de empleado_
