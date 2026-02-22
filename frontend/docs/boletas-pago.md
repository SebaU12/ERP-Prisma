# Servicio de Boletas de Pago

## Descripción

El servicio de Boletas de Pago genera automáticamente las boletas de pago mensuales para los empleados, basándose en los datos de la tabla `remuneracion_mensual` generada por el sistema de pagos.

## Arquitectura

### Componentes

- **Tipos**: `src/types/boleta-pago.types.ts`
- **Servicio**: `src/services/boleta-pago.service.ts`
- **Controlador**: `src/controllers/boleta-pago.controller.ts`
- **Rutas**: `src/routes/boleta-pago.routes.ts`

### Flujo de Datos

```
RemuneracionMensual (DB)
    ↓
BoletaPagoService.generarBoleta()
    ↓
Mapeo de campos según especificación
    ↓
BoletaPago (Estructura JSON)
    ↓
Respuesta HTTP
```

## Estructura de la Boleta

### 1. Datos del Empleador (Constantes)

```typescript
{
  razon_social: "Tecnologias Ecologicas Prisma Sac",
  ruc: "20502221796",
  direccion: "Av Mariscal Castilla 819 Surco",
  telefono: "2734463",
  area: string // Dinámico del empleado
}
```

### 2. Datos del Trabajador

```typescript
{
  apellidos_y_nombres: string,
  dni: string,
  ocupacion: string,
  afp_snp: string,
  sctr_spp?: string,
  fecha_ingreso: string,
  fecha_cese?: string,
  dias_trabajados: number,
  total_horas_trabajadas?: number
}
```

### 3. Detalle de Sueldo

```typescript
{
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
}
```

### 4. Detalle de Aportes y Descuentos

```typescript
{
  // Aportes empleador
  essalud: number,

  // Descuentos trabajador
  onp_snp: number,
  quinta_categoria: number,
  afp_spp: number,
  dscto_judicial: number,
  inasistencias: number,
  prestamos: number,
  tardanzas: number
}
```

### 5. Totales

```typescript
{
  total_aportes: number,
  total_descuentos: number,
  neto_a_recibir: number
}
```

### 6. Fecha y Lugar

```typescript
{
  lugar: "LIMA",
  dia: number,
  mes: string,
  anio: number
}
```

## API Endpoints

### 1. Obtener Boleta Individual

**GET** `/api/boletas-pago/:dni/:mes/:anio`

Genera y retorna la boleta de pago de un empleado específico.

**Parámetros:**
- `dni`: DNI del empleado (7-8 dígitos)
- `mes`: Mes del periodo (1-12)
- `anio`: Año del periodo (YYYY)

**Ejemplo:**
```bash
GET /api/boletas-pago/12345678/1/2026
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "data": {
    "datos_empleador": { ... },
    "datos_trabajador": { ... },
    "detalle_sueldo": { ... },
    "detalle_aportes_descuentos": { ... },
    "totales": { ... },
    "fecha_lugar": { ... }
  },
  "message": "Boleta generada exitosamente para Juan Pérez"
}
```

**Respuesta error (404):**
```json
{
  "success": false,
  "error": "No se encontró remuneración para DNI 12345678 en ENERO 2026"
}
```

### 2. Obtener Boletas Masivas

**GET** `/api/boletas-pago/masivo/:mes/:anio`

Genera boletas para todos los empleados del mes/año especificado.

**Parámetros:**
- `mes`: Mes del periodo (1-12)
- `anio`: Año del periodo (YYYY)

**Ejemplo:**
```bash
GET /api/boletas-pago/masivo/1/2026
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "boletas": [ ... ],
  "total": 50,
  "errores": [],
  "message": "Se generaron 50 boletas exitosamente"
}
```

### 3. Generar Boleta (POST)

**POST** `/api/boletas-pago/generar`

Genera boleta mediante body JSON (alternativa a params en URL).

**Body:**
```json
{
  "dni": "12345678",
  "mes": 1,
  "anio": 2026
}
```

**Ejemplo:**
```bash
curl -X POST http://localhost:3001/api/boletas-pago/generar \
  -H "Content-Type: application/json" \
  -d '{"dni":"12345678","mes":1,"anio":2026}'
```

## Mapeo de Campos

### Origen de Datos

| Campo Boleta | Campo Base de Datos | Tabla |
|--------------|---------------------|-------|
| HABER_BASICO | remun_basico | remuneracion_mensual |
| ASIG.FAM. | asig_familiar | remuneracion_mensual |
| GRATIFICACION | grati | remuneracion_mensual |
| GRATIF._TRUNCA | grati_truncas | remuneracion_mensual |
| VACACIONES | vacac | remuneracion_mensual |
| VAC._TRUNCAS | vacac_truncas | remuneracion_mensual |
| BONIF._EXTRAORD | bonific_extraord_remun | remuneracion_mensual |
| BONIF._EXTRAORD._TRUNCA | bonific_extraord_trunca | remuneracion_mensual |
| FERIADO | feriados | remuneracion_mensual |
| HORAS_EXTRAS | horas_extras | remuneracion_mensual |
| ESSALUD | essalud | remuneracion_mensual |
| O.N.P_(S.N.P) | afp (si tipo_pension = SNP/ONP) | remuneracion_mensual |
| 5TA_CATEG | quinta_categoria | remuneracion_mensual |
| A.F.P_(S.P.P) | afp_total (si tipo_pension = AFP) | remuneracion_mensual |
| DSCTO._JUDICIAL | dscto_judicial | remuneracion_mensual |
| INASIST. | descto_inasist | remuneracion_mensual |
| PRESTAMOS | prestamos | remuneracion_mensual |
| TARDANZAS | tardanzas | remuneracion_mensual |
| NETO_A_RECIBIR | neto_pagar | remuneracion_mensual |

### Datos del Empleado

| Campo Boleta | Campo Base de Datos | Tabla |
|--------------|---------------------|-------|
| APELLIDOS_Y_NOMBRES | apellidos_nombres | remuneracion_mensual |
| D.N.I. | dni | remuneracion_mensual |
| OCUPACION | cargo_ocupacion | informacion_laboral |
| AFP_S.N.P. | tipo_pension | remuneracion_mensual |
| SCUI_-_SPP | numero_cuspp | fondos_pension |
| FECHA_DE_INGRESO | fecha_ingreso | informacion_laboral |
| FECHA_DE_CESE | fecha_ceses | informacion_laboral |
| DIAS_TRABAJADOS | total_dias | remuneracion_mensual |
| AREA | area | informacion_laboral |

## Validaciones

### Parámetros de Entrada

1. **DNI**: Debe tener 7 u 8 dígitos
2. **Mes**: Debe estar entre 1 y 12
3. **Año**: Debe estar entre 2000 y 2100

### Validaciones de Negocio

1. **Existencia de Remuneración**: Debe existir un registro en `remuneracion_mensual` para el DNI, mes y año especificados
2. **Datos del Empleado**: Si el empleado está relacionado, se obtienen datos adicionales de las tablas relacionadas

## Manejo de Errores

### Tipos de Error

1. **Parámetros Inválidos (400)**
   - DNI inválido
   - Mes fuera de rango
   - Año fuera de rango

2. **No Encontrado (404)**
   - No existe remuneración para el DNI/mes/año especificado

3. **Error Interno (500)**
   - Errores de base de datos
   - Errores inesperados

### Ejemplo de Respuesta de Error

```json
{
  "success": false,
  "error": "DNI inválido. Debe tener 7 u 8 dígitos."
}
```

## Casos de Uso

### 1. Generar Boleta Individual

```typescript
// Frontend
const response = await fetch('/api/boletas-pago/12345678/1/2026');
const result = await response.json();

if (result.success) {
  console.log('Boleta:', result.data);
  // Renderizar boleta o generar PDF
}
```

### 2. Generar Boletas Masivas

```typescript
// Frontend
const response = await fetch('/api/boletas-pago/masivo/1/2026');
const result = await response.json();

if (result.success) {
  console.log(`Se generaron ${result.total} boletas`);
  result.boletas.forEach(boleta => {
    // Procesar cada boleta
  });
}
```

### 3. Integración con Generación de PDF

```typescript
import { BoletaPagoService } from './services/boleta-pago.service';
import { generarPDFBoleta } from './utils/pdf-generator';

const resultado = await BoletaPagoService.generarBoleta({
  dni: '12345678',
  mes: 1,
  anio: 2026
});

if (resultado.success && resultado.data) {
  const pdf = await generarPDFBoleta(resultado.data);
  // Enviar PDF por email o descargarlo
}
```

## Notas Importantes

1. **Prerequisito**: Antes de generar boletas, debe haberse ejecutado el proceso de generación de remuneración mensual (`/api/pagos/remuneracion-mensual/generar`)

2. **Performance**: Para generar boletas masivas de muchos empleados, considere implementar paginación o procesamiento en lotes

3. **Formato de Fechas**: Las fechas se formatean como DD/MM/YYYY

4. **Valores Numéricos**: Todos los valores numéricos se convierten de Decimal a number para facilitar el consumo en frontend

5. **Campos Opcionales**: Algunos campos pueden ser `undefined` si no hay datos disponibles (ej: fecha_cese, sctr_spp, total_horas_trabajadas)

## Mejoras Futuras

1. **Generación de PDF**: Implementar generación automática de PDF de la boleta
2. **Envío por Email**: Enviar boletas automáticamente a los correos de los empleados
3. **Plantillas Personalizables**: Permitir diferentes plantillas de boleta
4. **Histórico**: Mantener histórico de boletas generadas
5. **Firma Digital**: Implementar firma digital en las boletas
6. **Multi-idioma**: Soporte para generar boletas en diferentes idiomas
