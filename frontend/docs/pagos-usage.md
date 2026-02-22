# Pagos Service — Uso y Flujo (Ejemplo Enero 2026)

Este documento explica cómo usar el servicio de pagos para **generar la planilla de un mes/año específico**. Incluye un ejemplo para **enero 2026** (a partir de febrero 2026).

## 1) Requisitos

- Base de datos configurada en `DATABASE_URL`.
- Prisma actualizado con los nuevos modelos:
  - `payroll_config`
  - `afp_tasas`
  - `movimientos_planilla`
  - `remuneracion_mensual`
- Datos mínimos por empleado:
  - `empleado`
  - `informacion_laboral` (estado y fecha_ceses si aplica)
  - `salario` vigente
  - `fondos_pension` (AFP/SNP)
  - `tareo` + `tareo_empleado` para el mes a calcular

## 2) Migraciones y Prisma Client

Si aún no corriste migraciones desde que se agregaron los modelos de planilla:

```bash
npm run db:migrate
npm run db:generate
```

## 3) Seed (configuración legal + tasas AFP)

El seed ya incluye un ejemplo basado en `docs/pagos.md`:
- `payroll_config` con tasas legales
- `afp_tasas` para HABITAT/INTEGRA/PROFUTURO/PRIMA

Ejecuta:

```bash
npm run db:seed
```

## 4) Endpoint principal

Ruta:

```
POST /api/pagos/remuneracion-mensual/generar
```

Body:

```json
{
  "mes": 1,
  "anio": 2026,
  "empleado_id": 123
}
```

- `mes`: número de 1 a 12
- `anio`: año en 4 dígitos
- `empleado_id`: opcional (si no lo envías, procesa todos)

## 5) Ejemplo real: generar planilla de Enero 2026

> Estamos en febrero 2026, por lo tanto **enero 2026** ya ocurrió y se puede calcular.

```bash
curl -X POST http://localhost:3000/api/pagos/remuneracion-mensual/generar \
  -H "Content-Type: application/json" \
  -d '{"mes":1,"anio":2026}'
```

Para un empleado específico:

```bash
curl -X POST http://localhost:3000/api/pagos/remuneracion-mensual/generar \
  -H "Content-Type: application/json" \
  -d '{"mes":1,"anio":2026,"empleado_id":123}'
```

## 6) ¿Qué hace el servicio?

1. **Define el período** (01/mes/anio → último día del mes).
2. **Filtra empleados elegibles**:
   - `ACTIVO` siempre.
   - Cesados solo si su `fecha_ceses` está **dentro del mes**.
   - Si `fecha_ceses` es anterior al primer día del mes, se excluye.
3. **Busca datos por empleado**:
   - `salario` vigente
   - `fondos_pension`
   - `tareo_empleado` del mes
   - `movimientos_planilla` del mes (variables)
4. **Genera plantilla mensual** si no existe (`remuneracion_mensual`).
5. **Calcula montos** según tasas legales y AFP/SNP.
6. **Actualiza la remuneración mensual** con los campos completos.

## 7) Campos clave calculados

- `remun_basico`, `bonificacion_extraord`, `total_remun`
- `base_previsional`
- `afp_fp`, `afp_seguro`, `afp_comision`, `afp_total` (si AFP)
- `snp` (si SNP)
- `total_dscto`, `neto_pagar`
- `essalud` y `total_aportes`

## 8) Incidencias (errores de datos)

El servicio devuelve incidencias si falta algo crítico:
- Sin `payroll_config` vigente
- Sin salario vigente
- Sin tasa AFP vigente

Ejemplo de respuesta parcial:

```json
{
  "ok": true,
  "procesados": 18,
  "incidencias": [
    {
      "empleado_id": 34,
      "dni": "12345678",
      "motivo": "Sin salario vigente"
    }
  ]
}
```

## 9) Tips para llenar datos del mes

- **Tareo**: asegúrate que el mes de `tareo` sea `2026-01` si vas a calcular enero 2026.
- **Movimientos**: inserta filas en `movimientos_planilla` con `mes=1` y `anio=2026` si hay variables (horas extra, gratis, etc.).
- **Salario**: debe existir un `salario` con `estado='VIGENTE'` para cada empleado.
- **Pensión**: en `fondos_pension`, `tipo_pension` debe ser `SNP` o `SPP`.

## 10) Validación rápida

Para validar resultados:

1. Ejecuta el endpoint para enero 2026.
2. Verifica `remuneracion_mensual` con Prisma Studio:

```bash
npm run db:studio
```

## 11) Checklist mínimo para Enero 2026

- [ ] Migraciones aplicadas
- [ ] Seed ejecutado (payroll_config + afp_tasas)
- [ ] Tareos 2026-01 cargados
- [ ] Salarios vigentes por empleado
- [ ] Fondos de pensión completos
- [ ] Movimientos cargados si aplica
- [ ] Ejecutar endpoint

---

Si quieres que agregue ejemplos con tus datos reales (DNI, empleado_id, etc.), dime cuáles y los incluyo.
