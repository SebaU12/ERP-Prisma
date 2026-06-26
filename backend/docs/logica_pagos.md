# Lógica de Pagos — Antes y Después

Documento de referencia para auditar los cambios realizados en el motor de cálculo de planillas
(`pagos.service.ts`) y en la generación del Excel (`pagos-excel.service.ts`).

---

## 1. Nuevos campos en la base de datos (`RemuneracionMensual`)

Campos agregados al schema de Prisma para soportar la nueva lógica:

| Campo             | Tipo           | Descripción                                                   |
|-------------------|----------------|---------------------------------------------------------------|
| `tipo_unidad_tareo` | String?      | Tipo de unidad del tareo: COMPACTADOR, BARANDA o null (AYUDANTE) |
| `sueldo_base`     | Decimal(10,2)  | Sueldo fijo del contrato (base 30 días). Base para AFP/SNP/ESSALUD |
| `bono_vueltas`    | Decimal(10,2)  | Monto del bono por días de doble turno                        |
| `descuento_dias`  | Decimal(10,2)  | Monto descontado por faltas, permisos, LSGH y suspensiones    |
| `sueldo_real`     | Decimal(12,2)  | `sueldo_base - descuento_dias + bono_vueltas`                 |

---

## 2. Cálculo de `sueldo_real` (nuevo — `pagos.service.ts`)

### Reglas de negocio

- **Sueldo base**: sueldo fijo del contrato, base siempre 30 días (nunca se proratea por días trabajados).
- **Días con descuento**: solo F (Falta), P (Permiso), LSGH (Licencia Sin Goce de Haberes), S (Suspensión).
- **Días sin descuento**: días trabajados (1 vuelta), DM, D, VA, C, LP — no generan descuento.
- **Bono de doble turno**: los días con 2 vueltas generan bono según el tipo de unidad.
  - Solo se bonifican los días dobles que quepan dentro del tope de 30 días.
- **Tasa de vuelta por tipo de unidad**:
  - COMPACTADOR → S/ 65.00 por día doble
  - BARANDA      → S/ 60.00 por día doble
  - Sin tipo (AYUDANTE) → S/ 40.00 por día doble

### Fórmula

```
dias_descuento  = min(30, dias_faltas + dias_permisos + dias_lsgh + dias_suspension)
dias_sin_doble  = dias_trabajados + dias_dm + dias_dl + dias_vac + dias_cesado + dias_lp
                  + dias_faltas + dias_permisos + dias_lsgh + dias_suspension
dias_doble_bono = max(0, min(dias_doble_turno, 30 - dias_sin_doble))

descuento_dias  = ROUND((sueldo_base / 30) × dias_descuento, 2)
bono_vueltas    = ROUND(tasa_tipo × dias_doble_bono, 2)
sueldo_real     = ROUND(sueldo_base - descuento_dias + bono_vueltas, 2)
```

### Código relevante (`pagos.service.ts`)

```typescript
// NUEVO — método calcularSueldoReal()
const diasDescuento = Math.min(30,
  tareo.dias_faltas + tareo.dias_permisos + tareo.dias_lsgh + tareo.dias_suspension
);
const diasSinDoble =
  tareo.dias_trabajados + tareo.dias_dm + tareo.dias_dl +
  tareo.dias_vac + tareo.dias_cesado + tareo.dias_lp +
  tareo.dias_faltas + tareo.dias_permisos + tareo.dias_lsgh + tareo.dias_suspension;

const diasDobleBono = Math.max(0, Math.min(tareo.dias_doble_turno, 30 - diasSinDoble));

const descuentoDias = round2((sueldoBase / 30) * diasDescuento);
const bonusVueltas  = round2(tasa * diasDobleBono);
const sueldoReal    = round2(sueldoBase - descuentoDias + bonusVueltas);
```

---

## 3. `basePrevisional` — base para AFP / SNP / ESSALUD (`pagos.service.ts`)

Esta es la base sobre la cual se calculan todos los descuentos previsionales del trabajador
(AFP, ONP/SNP, FP, Seguro, Comisión) y el aporte del empleador (ESSALUD).

### ANTES

```typescript
// Se calculaba restando gratificaciones y bonificaciones al total de remuneraciones.
// Problema: usaba remun_basico prorrateado por días trabajados, no el sueldo base fijo.
let basePrevisional = totalRemun - grati - gratiTruncas - bonifExtraRemun - bonifExtraTrunca;
```

Equivale a:
```
basePrevisional = remun_basico + asig_familiar + feriados + horas_extras + vacac + vacac_truncas
```

Donde `remun_basico = (sueldo_basico / dias_del_mes) × total_dias_tareo`
→ si el empleado faltó días, la base previsional se reducía incorrectamente.

### DESPUÉS

```typescript
// Se usa el sueldo fijo del contrato (base 30 días), sin prorratar por días trabajados.
// Incluye conceptos que sí forman parte de la base remunerativa previsional.
let basePrevisional = sueldoBasico + asigFamiliar + feriados + horasExtras + vacac + vacacTruncas;
basePrevisional = Math.max(0, basePrevisional);
```

Donde `sueldoBasico` = valor fijo del campo `sueldo_basico` en la tabla `Salario`.
→ La base previsional es siempre el sueldo completo del mes, independiente de faltas o bonos de vueltas.

### Impacto

| Concepto     | Antes (base)                        | Después (base)                            |
|--------------|-------------------------------------|-------------------------------------------|
| SNP/ONP      | `remun_basico` prorrateado          | `sueldo_basico` fijo + asig + extras      |
| AFP (FP)     | `remun_basico` prorrateado          | `sueldo_basico` fijo + asig + extras      |
| AFP (Seguro) | `remun_basico` prorrateado          | `sueldo_basico` fijo + asig + extras      |
| Comisión RA  | `remun_basico` prorrateado          | `sueldo_basico` fijo + asig + extras      |
| Comisión Mix | `remun_basico` prorrateado          | `sueldo_basico` fijo + asig + extras      |
| ESSALUD      | `remun_basico` prorrateado          | `sueldo_basico` fijo + asig + extras      |
| Bono vueltas | NO afectaba base previsional        | NO afecta base previsional (correcto)     |
| Descto faltas| SÍ reducía base previsional         | NO reduce base previsional (correcto)     |

---

## 4. Nuevas columnas en el Excel (`pagos-excel.service.ts`)

### ANTES

El Excel generado tenía columnas hasta `AI` (TOTAL APORTES).

```
... AE (TOTAL DSCTO) | AF (NETO A PAGAR) | AG (ESSALUD) | AH (vacío) | AI (TOTAL APORTES)
```

### DESPUÉS

Se agregaron dos columnas nuevas al final de la tabla de detalle:

```
... AE | AF | AG | AH | AI (TOTAL APORTES) | AJ (SUELDO BASE) | AK (SUELDO REAL)
```

| Col | Header       | Contenido                                                          |
|-----|--------------|--------------------------------------------------------------------|
| AJ  | SUELDO BASE  | Valor plano de `sueldo_base` — base previsional para AFP/ESSALUD  |
| AK  | SUELDO REAL  | Valor plano de `sueldo_real` — ingreso neto efectivo del trabajador |

La columna AJ es la que referencian las fórmulas de AFP/ESSALUD dentro del Excel.

---

## 5. Fórmulas Excel — Descuentos Previsionales (`pagos-excel.service.ts`)

La variable interna `base` es el string que se inserta dentro de las fórmulas Excel.

### ANTES

```typescript
const base = `(Q${fila}-L${fila}-K${fila}-O${fila}-P${fila})`;
// Expansión en fila 26: (Q26-L26-K26-O26-P26)
// = TOTAL REMUN - GRAT TRUNCAS - GRATIF - BONIFIC EXTRAORD TRUNCA - BONIFIC EXTRAORD
```

### DESPUÉS

```typescript
const base = `AJ${fila}`;
// Expansión en fila 26: AJ26
// = SUELDO BASE (columna nueva, valor directo de sueldo_base)
```

---

## 6. Detalle fórmula por fórmula

### Columna R — F.PENS (SNP / ONP)

| | Fórmula Excel |
|---|---|
| **ANTES** | `=ROUND(IF(D26=0,(Q26-K26-L26-O26-P26)*$R$21,0),2)` |
| **DESPUÉS** | `=ROUND(IF(D26=0,AJ26*$R$21,0),2)` |

- Solo aplica si D=0 (SNP).
- `$R$21` = tasa SNP/ONP (ej. 13%).
- **Ahora** multiplica directamente por `AJ` (sueldo base fijo).

---

### Columna U — A.F.P. Total (TOTAL M.)

| | Fórmula Excel |
|---|---|
| **ANTES** | `=IF(D26=1,$V$17*(Q26-L26-K26-O26-P26),IF(D26=2,$W$17*(Q26-L26-K26-O26-P26),...))` |
| **DESPUÉS** | `=IF(D26=1,$V$17*AJ26,IF(D26=2,$W$17*AJ26,...))` |

- `$V$17`, `$W$17`, `$X$17`, `$Y$17` = TOTAL M. de cada AFP (HABITAT/INTEGRA/PROFUTURO/PRIMA).
- Solo aplica si D=1..4 (AFP).

---

### Columna V — F.P. (Fondo de Pensión)

| | Fórmula Excel |
|---|---|
| **ANTES** | `=ROUND(IF(D26=1,$V$11*(Q26-L26-K26-O26-P26),...),2)` |
| **DESPUÉS** | `=ROUND(IF(D26=1,$V$11*AJ26,...),2)` |

- `$V$11` etc. = tasa FP de cada AFP (fila 11).

---

### Columna W — Seguro

| | Fórmula Excel |
|---|---|
| **ANTES** | `=ROUND(IF(D26=1,$V$13*(Q26-L26-K26-O26-P26),...),2)` |
| **DESPUÉS** | `=ROUND(IF(D26=1,$V$13*AJ26,...),2)` |

- `$V$13` etc. = tasa Seguro de cada AFP (fila 13).

---

### Columna X — Comisión Remuneración (COMIS REMUN)

| | Fórmula Excel |
|---|---|
| **ANTES** | `=ROUND(IF(D26=1,$V$15*(Q26-L26-K26-O26-P26),...),2)` |
| **DESPUÉS** | `=ROUND(IF(D26=1,$V$15*AJ26,...),2)` |

- `$V$15` etc. = tasa Comisión RA de cada AFP (fila 15).

---

### Columna Y — Comisión Mixta (COMIS MIXTA)

| | Fórmula Excel |
|---|---|
| **ANTES** | `=ROUND(IF(D26=1,$V$14*(Q26-L26-K26-O26-P26),...),2)` |
| **DESPUÉS** | `=ROUND(IF(D26=1,$V$14*AJ26,...),2)` |

- `$V$14` etc. = tasa Comisión Mixta de cada AFP (fila 14).

---

### Columna AG — ESSALUD

| | Fórmula Excel |
|---|---|
| **ANTES** | `=ROUND(IF(Q26>0,(Q26-L26-K26-O26-P26)*$AG$21,0),2)` |
| **DESPUÉS** | `=ROUND(IF(AJ26>0,AJ26*$AG$21,0),2)` |

- `$AG$21` = tasa ESSALUD (ej. 9%).
- **Antes** condicionaba con `Q>0` (TOTAL REMUN). **Ahora** condicionaba con `AJ>0` (SUELDO BASE).

---

## 7. Fórmulas NO modificadas

Las siguientes fórmulas no cambiaron porque no forman parte de la base previsional:

| Col | Fórmula | Motivo |
|-----|---------|--------|
| O | `=ROUND(L{f}*0.09,2)` | Bonif. Extraord. Trunca = 9% de Grat. Truncas |
| P | `=ROUND(K{f}*0.09,2)` | Bonif. Extraord. = 9% de Gratificación |
| Q | `=SUM(G{f}:P{f})` | Total de remuneraciones (suma de G a P) |
| Z | `=V{f}+W{f}+X{f}+Y{f}` | AFP Total = FP + Seguro + Comis RA + Comis Mix |
| AE | `=R{f}+T{f}+Z{f}+AA{f}+AB{f}+AC{f}+AD{f}` | Total descuentos |
| AF | `=Q{f}-AA{f}-AB{f}-Z{f}-R{f}-T{f}-AC{f}-AD{f}` | Neto a pagar |
| AI | `=AG{f}` | Total aportes = ESSALUD |

---

## 8. Fórmulas del Excel que NO se modificaron pero se deben revisar

### AF — NETO A PAGAR

```
=Q{f}-AA{f}-AB{f}-Z{f}-R{f}-T{f}-AC{f}-AD{f}
```

Actualmente el NETO A PAGAR en el Excel se calcula restando sobre `Q` (TOTAL REMUN), que incluye
`remun_basico` prorrateado. Esto es correcto para la boleta de pagos (el trabajador recibe según días
trabajados). **No se modificó** porque la boleta de pagos usa `sueldo_real` — pendiente de implementar
en una fase posterior.

---

## 9. Resumen del flujo completo (estado actual)

```
sueldo_basico (contrato, fijo)
  │
  ├── + asig_familiar + feriados + horas_extras + vacac + vacac_truncas
  │   └─> basePrevisional → AFP / SNP / ESSALUD
  │
  ├── - descuento_dias (F, P, LSGH, S)
  ├── + bono_vueltas (días doble turno × tasa_tipo)
  │   └─> sueldo_real → Boleta de pagos (pendiente implementación)
  │
  └── Prorrateado por días tareo = remun_basico → TOTAL REMUN → NETO A PAGAR (Excel col AF)
```

---

## 10. Pendientes identificados

| # | Pendiente | Archivo |
|---|-----------|---------|
| 1 | Usar `sueldo_real` como base del NETO A PAGAR en boleta de pagos | `boletas.service.ts` (pendiente de existir/modificar) |
| 2 | Confirmar si `AF` (Neto a pagar Excel) debe calcularse sobre `sueldo_real` o mantener `Q - descuentos` | `pagos-excel.service.ts` |
| 3 | Aplicar schema a BD: `make db-push` | — |
| 4 | Regenerar Prisma Client: `make db-generate` | — |
| 5 | Migrar periodos laborales de empleados existentes: `make db-migrate-periodos` | — |
