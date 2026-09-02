# ERP Prisma — Informe de Desarrollo
### Tecnologías Ecológicas Prisma SAC
**Fecha:** Junio 2026 · Versión: 2.0

---

## 1. ¿Qué es ERP Prisma?

ERP Prisma es el **sistema de gestión empresarial** de Tecnologías Ecológicas Prisma SAC. Se opera desde cualquier navegador web, sin necesidad de instalar ningún programa.

Tiene dos capas que trabajan juntas:

- **Lo que el usuario ve:** pantallas, tablas, formularios y reportes accesibles desde el navegador.
- **Lo que trabaja por detrás:** el motor que aplica todas las reglas del negocio — cálculos de planilla, reglas tributarias, lógica laboral, base de datos.

### ¿Por qué es un ERP y no solo una aplicación?

Porque está diseñado como un sistema **modular**: cada área de la empresa tiene su propio espacio de trabajo dentro del sistema. Los módulos son independientes pero **comparten información entre sí** cuando lo necesitan.

Al ingresar al sistema, el usuario ve una pantalla de selección de módulos y elige el área con la que va a trabajar. Hoy hay dos módulos activos: **Recursos Humanos** y **Contabilidad**.

La ventaja de este diseño es que se pueden agregar nuevas áreas (Logística, Finanzas, Ventas) sin afectar lo que ya está funcionando.

---

## 2. Módulo Recursos Humanos

Este módulo es el más completo del sistema. Cubre todo el ciclo de vida del empleado dentro de la empresa.

### 2.1 Gestión de empleados

El sistema registra y mantiene actualizada toda la información de cada empleado:

- Datos personales (DNI, nombre, fecha de nacimiento, estado civil).
- Información laboral (cargo, área, ubicación, turno, fecha de ingreso).
- Historial de contratos (el sistema guarda todos los contratos del empleado a lo largo del tiempo).
- Remuneración (sueldo básico, asignación familiar, bonificaciones, descuentos).
- Fondo de pensiones (AFP o SNP, con todos sus datos de afiliación).
- Información bancaria (cuenta de sueldo y cuenta CTS).
- Documentos (ficha registral, antecedentes, carnet de sanidad, brevete, currículo, etc.).
- Hijos por rango de edad.

Los empleados se clasifican en tres grupos: **Operativos**, **Administrativos** y **Cesados**.

**Qué puede hacer el usuario:**
- Registrar un empleado nuevo de forma individual o cargar varios a la vez desde un archivo Excel.
- Actualizar datos de empleados desde Excel (el sistema detecta qué campos cambiaron).
- Dar de baja a un empleado (cese) con fecha y motivo registrados.
- Reintegrar a un empleado que fue cesado, conservando todo su historial anterior.
- Descargar la lista de empleados en Excel por grupo.

**Pantalla de resumen (Dashboard):** Al entrar al módulo, el sistema muestra en tiempo real:
- Total de empleados activos, separados por operativos y administrativos.
- Cuántos contratos están por vencer en los próximos 30 días (con alerta si alguno vence en menos de 7 días).
- Empleados con documentación incompleta.
- Empleados que fueron dados de baja en el mes actual.
- Tabla con las últimas contrataciones.

### 2.2 Tareos (Control de asistencia)

El sistema se conecta directamente a una carpeta de **Google Drive** donde el área correspondiente deposita los archivos Excel de asistencia mensual. Desde ahí, el sistema los descarga y procesa de forma automática.

El sistema reconoce 11 tipos de marcas de asistencia:

| Marca | Significado |
|-------|-------------|
| Día normal trabajado | Remunerado |
| Doble turno | Remunerado + genera bono adicional |
| Descanso médico | Remunerado |
| Descanso laboral | Remunerado |
| Vacaciones | Remunerado |
| Días cesado en el mes | Remunerado proporcional |
| Licencia de paternidad | Remunerado |
| Falta | Descuenta del sueldo |
| Permiso sin goce | Descuenta del sueldo |
| Licencia sin goce de haber | Descuenta del sueldo |
| Suspensión | Descuenta del sueldo |

Cada una de estas marcas impacta directamente en la planilla del siguiente paso.

### 2.3 Planilla mensual (Pagos)

Con los tareos procesados, el sistema genera automáticamente la planilla mensual de remuneraciones. No requiere ingreso manual de datos: toma la asistencia, los salarios vigentes y las tasas legales y calcula todo.

**Qué calcula el sistema por cada empleado:**

*Ingresos:*
- Remuneración básica proporcional a los días pagados.
- Asignación familiar.
- Feriados trabajados y horas extras.
- Gratificaciones de julio y diciembre (con cálculo proporcional si el empleado no trabajó el semestre completo).
- Vacaciones y vacaciones truncas.
- Bonificación extraordinaria sobre gratificaciones (porcentaje legal).

*Regla especial para personal operativo:*
El personal que opera unidades (compactador, baranda, ayudante) tiene un bono adicional por cada doble turno realizado. El monto del bono depende del tipo de unidad que opera. El sistema calcula esto automáticamente desde el tareo.

*Descuentos:*
- Aporte al fondo de pensiones (AFP o SNP según corresponda al empleado).
- Retención de Quinta Categoría — calculada automáticamente por el módulo Contabilidad.
- Descuento judicial (si aplica).
- Descuento por inasistencias.
- Préstamos a la empresa.
- Tardanzas.

*Resultado:* El sistema genera el **neto a pagar** por empleado y la planilla completa lista para exportar a Excel o para procesar el pago bancario.

**Las tasas son configurables:** El porcentaje de AFP, ONP, ESSALUD y bonificación de gratificación se pueden actualizar desde la interfaz cuando cambia la normativa legal, sin necesidad de modificar el sistema.

### 2.4 Boletas de pago

Con la planilla generada, el sistema produce las boletas de pago. Pueden generarse de forma individual (un empleado específico) o masiva (todos los empleados de un período). Las boletas se generan como **archivos PDF** listos para ser entregados o almacenados, directamente desde el navegador.

---

## 3. Módulo Contabilidad

Este módulo está en su **primera fase de desarrollo**. Su función es proveer los cálculos tributarios que el resto del sistema necesita.

### 3.1 Motor de Renta de Quinta Categoría

El primer componente del módulo ya está desarrollado y **activo**: el motor de cálculo de Renta de Quinta Categoría.

Este motor determina cuánto debe retener la empresa mensualmente a cada empleado por concepto de Impuesto a la Renta, siguiendo exactamente el procedimiento establecido por SUNAT:

1. Proyecta el ingreso anual del empleado (lo que ganó hasta ese mes + lo que ganará el resto del año + gratificaciones proporcionales a su fecha de ingreso).
2. Deduce las 7 UIT correspondientes.
3. Aplica la escala progresiva de tramos impositivos sobre la renta neta.
4. Divide el impuesto anual entre el divisor que corresponde según el mes de cálculo.

Si el sueldo del empleado no supera las 7 UIT anuales, la retención es cero. El motor maneja correctamente empleados que ingresaron a mitad de año (prorrateo de gratificaciones).

### 3.2 Configuración fiscal

Desde este módulo, se pueden actualizar los parámetros fiscales que usa el sistema:

- **Valor de la UIT** para cada año (actualmente S/. 5,500).
- **Tasas de los tramos impositivos** (actualmente 8% / 14% / 17% / 20% / 30% según SUNAT).

Si SUNAT cambia alguno de estos valores en una nueva normativa, el usuario los actualiza desde la pantalla y el sistema los aplica automáticamente en la siguiente generación de planilla. No se requiere intervención técnica.

---

## 4. Conexión entre módulos

La integración entre RRHH y Contabilidad ya está funcionando. Es el ejemplo concreto de cómo los módulos del ERP se comunican:

> Cuando el módulo RRHH genera la planilla mensual, **consulta automáticamente** al módulo Contabilidad para obtener la retención de Quinta Categoría de cada empleado. El resultado se incluye directamente en la planilla como un descuento.

**¿Qué cambió con esto?**

Antes de esta integración, el monto de Quinta Categoría tenía que ser ingresado manualmente en la planilla por cada empleado. Ahora el sistema lo calcula solo, usando los datos reales del empleado (sueldo, fecha de ingreso, historial de remuneraciones del año) y los parámetros fiscales configurados en Contabilidad.

Este es el modelo que seguirán las próximas integraciones: un módulo provee un servicio de cálculo o información, y otros módulos lo consumen cuando lo necesitan.

---

## 5. Estado del desarrollo

### Lo que ya está completo y operativo

| Área | Estado |
|------|--------|
| Selector de módulos (pantalla de inicio del ERP) | Completo |
| Gestión de empleados (alta, baja, reintegro, actualización masiva) | Completo |
| Control de asistencia (tareos desde Google Drive) | Completo |
| Generación de planilla mensual automática | Completo |
| Boletas de pago en PDF | Completo |
| Dashboard de Recursos Humanos con KPIs en tiempo real | Completo |
| Motor de cálculo de Quinta Categoría | Completo |
| Configuración fiscal (UIT y tramos) por año | Completo |
| Integración automática RRHH ↔ Contabilidad en planilla | Completo |

### Lo que está en desarrollo o planificado

| Área | Estado |
|------|--------|
| Gestión de deudas de empleados (módulo RRHH) | Pendiente |
| Alertas automáticas (contratos por vencer, documentos) | Pendiente |
| Nuevos módulos de otras áreas de la empresa | Planificado |

---

## 6. Tecnología utilizada

Sin entrar en detalle técnico, el sistema usa herramientas modernas y de uso empresarial amplio:

- **Base de datos:** PostgreSQL — una de las bases de datos relacionales más robustas y usadas a nivel mundial.
- **Servidor:** Node.js con TypeScript — garantiza que los cálculos sean confiables y sin errores de tipo de datos.
- **Interfaz:** Next.js con React — tecnología usada por empresas como Netflix, Airbnb y Vercel para sus aplicaciones web.
- **Infraestructura:** Docker — el sistema puede ejecutarse de forma consistente en cualquier servidor, simplificando el despliegue a producción.

El sistema funciona completamente **en la red interna** o puede publicarse en la nube según decida la empresa.

---

* Junio 2026*
