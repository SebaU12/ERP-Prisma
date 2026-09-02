# Documento de Integración: Renta 5ta Categoría → Módulo Pagos

## Objetivo

Integrar el endpoint `POST /api/contabilidad/quinta-categoria/calcular` en el flujo de
cálculo de planilla mensual (`PagosService.generarRemuneracionMensual`) de manera que
el campo `quinta_categoria` de cada empleado se calcule automáticamente —sin bono para
ningún trabajador en esta fase.

---

## Estado actual (revisión de código)

### Dónde se usa `quinta_categoria` hoy

**Archivo:** `backend/src/modules/rrhh/services/pagos.service.ts`, línea 325

```typescript
const quintaCategoria = movimiento?.quinta_categoria
  ? Number(movimiento.quinta_categoria)
  : 0;
```

`movimiento` es un registro de `MovimientoPlanilla`. La quinta categoría **se ingresa
manualmente** en esa tabla; si no existe el movimiento o el campo está vacío, se asigna 0.
Este valor se graba luego en `remuneracion_mensual.quinta_categoria` y se resta en
`total_dscto` / `neto_pagar`.

### Estructura del cálculo actual

`calcularYActualizar()` trabaja en dos pasos:

1. **Consultas en paralelo** (líneas 163–191): obtiene config vigente, salarios,
   movimientos de planilla y tareos en un solo `Promise.all`.
2. **Map síncrono** (líneas 274–436): itera sobre empleados y construye un array de
   operaciones Prisma (`remuneracionMensual.updateMany`). El map **no es async** —
   devuelve `Promise<PrismaUpdateResult>[]` que luego se ejecutan en una transaction.

Esto es clave: **no se puede llamar a un servicio async dentro del map sin
refactorizarlo**.

---

## Datos disponibles para la integración

En el momento en que se calcula `quintaCategoria` (dentro del map), se dispone de:

| Parámetro requerido       | Fuente en PagosService                                  | Disponible |
|---------------------------|---------------------------------------------------------|------------|
| `dni_empleado`            | `empleado.dni`                                          | ✅         |
| `mes_calculo`             | `mes` (parámetro de `calcularYActualizar`)              | ✅         |
| `anio` *(ver bug abajo)*  | `anio` (parámetro de `calcularYActualizar`)             | ✅         |
| `sueldo_base_mensual`     | `sueldoBasico` (de `salario.sueldo_basico`)             | ✅         |
| `fecha_inicio_laboral`    | `empleado.informacion_laboral?.fecha_ingreso`           | ✅ *       |
| `aplica_bono_hr`          | `false` (hardcodeado en esta fase)                      | ✅         |
| `monto_bono_hr`           | `0` (hardcodeado en esta fase)                          | ✅         |

\* `informacion_laboral` ya se incluye en la consulta de empleados (`include: { informacion_laboral: true }`).

---

## Bugs y problemas identificados

### Bug 1: `anio` hardcodeado en QuintaCategoriaService

**Archivo:** `backend/src/modules/contabilidad/services/quinta-categoria.service.ts`, línea 29

```typescript
const anio = new Date().getFullYear();   // ← BUG
```

Si se procesa planilla de diciembre en enero del año siguiente (o cualquier mes de un
año diferente al actual), el servicio consulta el histórico del año incorrecto.

**Fix necesario:** Añadir `anio` como parámetro explícito de `QuintaCategoriaParams`.

```typescript
// Antes
export interface QuintaCategoriaParams {
  dni_empleado: string;
  mes_calculo: number;
  sueldo_base_mensual: number;
  ...
}

// Después
export interface QuintaCategoriaParams {
  dni_empleado: string;
  mes_calculo: number;
  anio: number;           // ← nuevo campo
  sueldo_base_mensual: number;
  ...
}
```

Y en el método `calcular()` reemplazar:
```typescript
const anio = new Date().getFullYear();
// por:
const { anio } = params;
```

El endpoint HTTP (`/calcular`) también debe aceptar `anio` opcional en el payload
(defaulteando al año actual si no se envía) para no romper la API.

### Bug 2: Map síncrono impide llamadas async

El map en `calcularYActualizar` construye operaciones de forma síncrona. Llamar
`await QuintaCategoriaService.calcular(...)` dentro de él no es posible directamente.

**Solución:** Pre-calcular la quinta para todos los empleados **antes** del map, en
un paso paralelo, y almacenar los resultados en un `Map<string, number>` indexado
por DNI.

---

## Plan de cambios

### Cambio 1 — `QuintaCategoriaService` (módulo contabilidad)

Añadir `anio` a `QuintaCategoriaParams` y usarlo en el cuerpo del método.

Afecta:
- `quinta-categoria.service.ts` → quitar `new Date().getFullYear()`, usar `params.anio`
- `quinta-categoria.controller.ts` → endpoint HTTP: `anio` opcional (default año actual)

### Cambio 2 — `PagosService` (módulo rrhh)

Refactorizar `calcularYActualizar` en dos fases:

**Fase A — Pre-cómputo de quinta categoría (nueva)**

```typescript
// Dentro de calcularYActualizar, antes del map:
const quintaPorDni = await this.precalcularQuinta(empleados, mes, anio, salariosPorEmpleado);
```

```typescript
private static async precalcularQuinta(
  empleados: EmpleadoConInfo[],
  mes: number,
  anio: number,
  salariosPorEmpleado: Map<number, Salario>
): Promise<Map<string, number>> {
  const resultados = await Promise.allSettled(
    empleados.map(async (empleado) => {
      const salario = salariosPorEmpleado.get(empleado.id);
      const sueldoBasico = salario?.sueldo_basico ? Number(salario.sueldo_basico) : 0;
      const fechaIngreso = empleado.informacion_laboral?.fecha_ingreso;

      // Sin sueldo o sin fecha de ingreso → retención 0
      if (sueldoBasico <= 0 || !fechaIngreso) {
        return { dni: empleado.dni, monto: 0 };
      }

      const fechaStr = fechaIngreso.toISOString().split('T')[0]; // YYYY-MM-DD

      const resultado = await QuintaCategoriaService.calcular({
        dni_empleado: empleado.dni,
        mes_calculo: mes,
        anio,
        sueldo_base_mensual: sueldoBasico,
        fecha_inicio_laboral: fechaStr,
        aplica_bono_hr: false,
        monto_bono_hr: 0,
      });

      return { dni: empleado.dni, monto: resultado.retencion_mes_actual };
    })
  );

  const mapa = new Map<string, number>();
  for (const r of resultados) {
    if (r.status === 'fulfilled') {
      mapa.set(r.value.dni, r.value.monto);
    }
    // Si falla el cálculo de quinta para un empleado, se registra incidencia
    // y se usa 0 (no bloquea el resto de la planilla)
  }
  return mapa;
}
```

**Fase B — Map síncrono (modificación mínima)**

Reemplazar la línea actual:
```typescript
// Antes (línea 325)
const quintaCategoria = movimiento?.quinta_categoria
  ? Number(movimiento.quinta_categoria)
  : 0;

// Después
const quintaCategoria = quintaPorDni.get(empleado.dni) ?? 0;
```

El valor de `MovimientoPlanilla.quinta_categoria` deja de usarse en el cálculo
automático. Si en el futuro se necesita un override manual, se puede añadir la lógica
`movimiento?.quinta_categoria || quintaPorDni.get(...)`.

### Cambio 3 — Import cross-módulo

`PagosService` deberá importar `QuintaCategoriaService`:

```typescript
import { QuintaCategoriaService } from '../../contabilidad/services/quinta-categoria.service';
```

Dirección de dependencia: `rrhh → contabilidad` (unidireccional, aceptable).
`contabilidad` **nunca** debe importar de `rrhh`.

---

## Flujo de datos resultante

```
PagosService.generarRemuneracionMensual(mes, anio)
  │
  ├── obtenerEmpleadosIncluidos()          → empleados con informacion_laboral
  ├── crearPlantillasFaltantes()
  └── calcularYActualizar()
        │
        ├── Promise.all([config, salarios, movimientos, tareos])   ← ya existente
        │
        ├── precalcularQuinta()                                    ← NUEVO
        │     └── Promise.allSettled(
        │           empleados.map → QuintaCategoriaService.calcular({
        │             dni, mes, anio,
        │             sueldo_base = salario.sueldo_basico,
        │             fecha_inicio = informacion_laboral.fecha_ingreso,
        │             aplica_bono_hr: false,
        │             monto_bono_hr: 0
        │           })
        │         )
        │     → Map<dni, retencion_mes_actual>
        │
        └── empleados.map(síncrono)
              quintaCategoria = quintaPorDni.get(empleado.dni) ?? 0
              → prisma.remuneracionMensual.updateMany(...)
```

---

## Casos edge y comportamiento esperado

| Caso                                              | Comportamiento                                      |
|---------------------------------------------------|-----------------------------------------------------|
| Empleado sin `informacion_laboral`                | `quinta_categoria = 0`, sin incidencia              |
| Empleado sin `sueldo_basico` (sin salario vigente)| `quinta_categoria = 0`, ya registra incidencia      |
| `renta_neta <= 0` (sueldo bajo, no alcanza 7 UIT) | Servicio devuelve `retencion_mes_actual = 0`        |
| Fallo del servicio contabilidad para 1 empleado   | `Promise.allSettled` aísla el error, usa 0, registra incidencia en el array existente |
| Mes 1 (enero, sin historial previo)               | `remuneraciones_previas = 0`, cálculo igual         |
| `PayrollConfig` sin `valor_uit` configurado       | Servicio usa default UIT (S/. 5350)                 |

---

## Archivos a modificar

| Archivo                                                               | Tipo     | Descripción                                         |
|-----------------------------------------------------------------------|----------|-----------------------------------------------------|
| `contabilidad/services/quinta-categoria.service.ts`                   | Fix      | Añadir `anio` a `QuintaCategoriaParams`, quitar hardcode |
| `contabilidad/controllers/quinta-categoria.controller.ts`             | Fix      | `anio` opcional en payload HTTP (default año actual)|
| `rrhh/services/pagos.service.ts`                                      | Feature  | Añadir `precalcularQuinta()` y reemplazar línea 325 |

**Total: 3 archivos.**

---

## Lo que NO cambia

- Schema de base de datos — sin cambios.
- `MovimientoPlanilla.quinta_categoria` — sigue existiendo en BD, simplemente deja de
  ser la fuente de verdad para el cálculo automático.
- Endpoint `POST /api/contabilidad/quinta-categoria/calcular` — sin cambios de API.
- El resto de los campos de `RemuneracionMensual` (AFP, ESSALUD, deducciones, etc.).
- El frontend de RRHH — la tabla de pagos ya muestra `quinta_categoria` correctamente.
