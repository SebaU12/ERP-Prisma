Perfecto. Te preparo el **Markdown técnico completo**, consolidando todo lo que construimos (config, inputs, motor, mapeos, flujo, brechas, casos borde, ejemplos).
Esto está listo para pegarse en un **README técnico o carpeta `/docs/payroll-engine.md`**.

---

# 📘 Payroll Engine — Documentación Técnica

## Digitalización de Planilla (Migración desde Excel)

---

# 1. Objetivo

Definir la arquitectura, reglas de negocio y contratos de datos necesarios para digitalizar el cálculo de planilla actualmente realizado en Excel.

El sistema debe:

* Replicar cálculos actuales 1:1
* Permitir trazabilidad histórica
* Soportar cambios de tasas por vigencia
* Separar inputs, cálculo y outputs
* Integrarse con base de datos existente (Prisma + PostgreSQL)

---

# 2. Arquitectura General

## Fuentes de Datos

| Fuente                    | Tabla                                  |
| ------------------------- | -------------------------------------- |
| Empleado                  | `empleado`                             |
| Pensión                   | `fondospension`                        |
| Salario vigente           | `salario`                              |
| Asistencia mensual        | `tareo`, `tareoempleado`               |
| Movimientos variables mes | *(recomendado)* `movimientos_planilla` |
| Configuración tasas       | `PayrollConfig` o tablas `afp_tasas`   |

## Salida

| Destino               |
| --------------------- |
| `remuneracionmensual` |

---

# 3. Configuración Global (PayrollConfig)

## Tasas legales

```json
{
  "tasas_legales": {
    "snp_onp": 0.13,
    "essalud": 0.09,
    "bonificacion_gratificacion": 0.09
  }
}
```

---

## Tasas AFP (Ejemplo real actual)

```json
{
  "tasas_afp": {
    "1": { "nombre": "HABITAT", "fp": 0.10, "seguro": 0.0137, "comision_ra": 0.0147, "comision_mixta": 0.0 },
    "2": { "nombre": "INTEGRA", "fp": 0.10, "seguro": 0.0137, "comision_ra": 0.0155, "comision_mixta": 0.0 },
    "3": { "nombre": "PROFUTURO", "fp": 0.10, "seguro": 0.0137, "comision_ra": 0.0169, "comision_mixta": 0.0 },
    "4": { "nombre": "PRIMA", "fp": 0.10, "seguro": 0.0137, "comision_ra": 0.0160, "comision_mixta": 0.0 }
  }
}
```

---

# 4. Contrato de Entrada (PayrollInput)

```ts
type PayrollInput = {
  periodo
  empleado
  pension
  tareo_mes
  salario_vigente
  movimientos_mes
  descuentos_mes
}
```

---

## Fuentes de cada bloque

### Empleado

Tabla: `empleado`

### Pensión

Tabla: `fondospension`

### Salario vigente

Tabla: `salario` (por vigencia fecha_pago)

### Tareo mensual

Tabla: `tareoempleado`

### Movimientos mes

Recomendado: tabla `movimientos_planilla`

---

# 5. Motor de Cálculo

## 5.1 Remuneración Básica

```
remun_basico = sueldo_basico / total_dias_mes * dias_trabajados
```

---

## 5.2 Bonificación Gratificación

```
bonif_grati = grati * 0.09
bonif_grati_trunca = grati_truncas * 0.09
```

---

## 5.3 Total Remuneración

```
total_remun =
  remun_basico +
  asig_familiar +
  feriados +
  horas_extras +
  grati +
  grati_truncas +
  vacac +
  vacac_truncas +
  bonif_grati +
  bonif_grati_trunca
```

---

## 5.4 Base Previsional (Clave — replica Excel)

```
base_previsional =
  total_remun -
  grati -
  grati_truncas -
  bonif_grati -
  bonif_grati_trunca
```

---

# 6. Cálculo Previsional

## SNP

```
snp = base_previsional * 0.13
```

---

## AFP

```
fp = base * tasa.fp
seguro = base * tasa.seguro
comision = base * tasa.comision_ra
afp_total = fp + seguro + comision
```

---

# 7. Descuentos Totales

```
total_dscto =
 quinta +
 snp +
 afp_total +
 judicial +
 inasistencias +
 prestamos +
 tardanzas
```

---

# 8. Neto

```
neto = total_remun - total_dscto
```

---

# 9. Aportes Empleador

```
essalud = base_previsional * 0.09
total_aportes = essalud
```

---

# 10. Persistencia en `remuneracionmensual`

## Identidad

* dni
* mes
* anio
* empleado_id

---

## Snapshot Datos

* nombres
* tipo_pension

---

## Ingresos

* remun_basico
* asig_familiar
* feriados
* horas_extras
* grati
* grati_truncas
* vacac
* vacac_truncas
* bonificaciones
* total_remun

---

## Descuentos

AFP:

* fp
* seguro
* comis_remun
* comis_mixta
* afp_total
* afp = afp_total

SNP:

* afp = snp

---

## Totales

* total_dscto
* neto_pagar
* essalud
* total_aportes

---

# 11. Flujo Batch

```
FOR cada empleado del tareo
  buildPayrollInput()
  calculatePayroll()
  upsert remuneracionmensual
END
```

---

# 12. Casos Borde

## Mes variable

Usar calendario real.

---

## Sin salario

Resultado = 0
Registrar incidencia.

---

## Sin pensión

No calcular AFP/SNP
Registrar incidencia.

---

## Base negativa

```
base_previsional = max(0, base_previsional)
```

---

## Redondeo

Siempre redondear en cada componente.

---

# 13. Brechas Identificadas

## Necesario a futuro

* Tabla tasas AFP con vigencia
* Tabla movimientos mensuales
* Campo ONP dedicado
* Auditoría inputs/outputs

---

# 14. Modelo Recomendado (Extensión)

## Tabla Tasas AFP

* afp_id
* vigencia_desde
* vigencia_hasta
* tasas

---

## Tabla Movimientos Planilla

Inputs variables mensuales por empleado.

---

# 15. Ejemplo Real (Resumen)

Entrada:

```
Sueldo = 3000
Asig = 113
AFP Integra
```

Resultado:

```
Total Remun = 3113
AFP ≈ 402
5ta = 74
Neto ≈ 2636
Essalud ≈ 280
```

---

# 16. Buenas Prácticas Implementación

✅ Calcular siempre con funciones puras
✅ Separar input vs output
✅ Versionar tasas
✅ Guardar snapshot histórico
✅ Validar antes de persistir

---

# 17. Roadmap Técnico

## Fase 1

Motor + integración básica BD.

## Fase 2

Movimientos mensuales + tasas versionadas.

## Fase 3

Auditoría + recalculo histórico.

