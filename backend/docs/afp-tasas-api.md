# Guía de uso — Tasas AFP

Base URL: `http://localhost:3001/api/pagos`

---

## 1. Obtener tasas vigentes para un mes

Devuelve las 4 tasas AFP (HABITAT, INTEGRA, PROFUTURO, PRIMA) vigentes en el mes indicado.

**`GET /api/pagos/afp-tasas?mes={mes}&anio={anio}`**

### Parámetros de query

| Parámetro | Tipo   | Requerido | Descripción              |
|-----------|--------|-----------|--------------------------|
| `mes`     | number | Sí        | Mes (1–12)               |
| `anio`    | number | Sí        | Año (ej. 2026)           |

### Ejemplo de request

```
GET /api/pagos/afp-tasas?mes=5&anio=2026
```

### Respuesta exitosa `200`

```json
{
  "success": true,
  "message": "Tasas AFP vigentes para 5/2026",
  "data": [
    {
      "id": 1,
      "afp_nombre": "HABITAT",
      "fp": 0.1,
      "seguro": 0.0137,
      "comision_ra": 0.0147,
      "comision_mixta": 0,
      "vigencia_desde": "2025-01-01T00:00:00.000Z",
      "vigencia_hasta": null
    },
    {
      "id": 2,
      "afp_nombre": "INTEGRA",
      "fp": 0.1,
      "seguro": 0.0137,
      "comision_ra": 0.0155,
      "comision_mixta": 0,
      "vigencia_desde": "2025-01-01T00:00:00.000Z",
      "vigencia_hasta": null
    },
    {
      "id": 3,
      "afp_nombre": "PROFUTURO",
      "fp": 0.1,
      "seguro": 0.0137,
      "comision_ra": 0.0169,
      "comision_mixta": 0,
      "vigencia_desde": "2025-01-01T00:00:00.000Z",
      "vigencia_hasta": null
    },
    {
      "id": 4,
      "afp_nombre": "PRIMA",
      "fp": 0.1,
      "seguro": 0.0137,
      "comision_ra": 0.016,
      "comision_mixta": 0,
      "vigencia_desde": "2025-01-01T00:00:00.000Z",
      "vigencia_hasta": null
    }
  ],
  "timestamp": "2026-05-24T10:00:00.000Z"
}
```

### Descripción de campos devueltos

| Campo           | Tipo          | Descripción                                        |
|-----------------|---------------|----------------------------------------------------|
| `afp_nombre`    | string        | Nombre del AFP (`HABITAT`, `INTEGRA`, `PROFUTURO`, `PRIMA`) |
| `fp`            | number        | Fondo de pensiones (ej. `0.1` = 10%)              |
| `seguro`        | number        | Prima de seguro de invalidez y sobrevivencia       |
| `comision_ra`   | number        | Comisión sobre la remuneración (flujo)             |
| `comision_mixta`| number        | Comisión mixta (si aplica, sino `0`)               |
| `vigencia_desde`| ISO datetime  | Fecha desde la que aplica esta tasa                |
| `vigencia_hasta`| ISO datetime o `null` | Fecha hasta la que aplica (`null` = vigente indefinidamente) |

---

## 2. Actualizar tasas para un mes

Actualiza una o varias tasas AFP a partir del mes indicado. El backend cierra automáticamente el período anterior y crea el nuevo registro de vigencia.

**`PUT /api/pagos/afp-tasas`**

### Body (`application/json`)

| Campo    | Tipo            | Requerido | Descripción                                  |
|----------|-----------------|-----------|----------------------------------------------|
| `mes`    | number          | Sí        | Mes desde el que aplican las nuevas tasas (1–12) |
| `anio`   | number          | Sí        | Año desde el que aplican las nuevas tasas    |
| `tasas`  | array de objetos| Sí        | Lista de AFPs a actualizar (mínimo 1)        |

Cada objeto dentro de `tasas`:

| Campo           | Tipo   | Requerido | Descripción                     |
|-----------------|--------|-----------|---------------------------------|
| `afp_nombre`    | string | Sí        | `HABITAT`, `INTEGRA`, `PROFUTURO` o `PRIMA` (no es case-sensitive) |
| `fp`            | number | Sí        | Fondo de pensiones (ej. `0.1`)  |
| `seguro`        | number | Sí        | Prima de seguro                 |
| `comision_ra`   | number | Sí        | Comisión sobre remuneración     |
| `comision_mixta`| number | Sí        | Comisión mixta (`0` si no aplica) |

### Ejemplo de request — actualizar los 4 AFPs desde junio 2026

```json
PUT /api/pagos/afp-tasas

{
  "mes": 6,
  "anio": 2026,
  "tasas": [
    {
      "afp_nombre": "HABITAT",
      "fp": 0.10,
      "seguro": 0.0137,
      "comision_ra": 0.0148,
      "comision_mixta": 0
    },
    {
      "afp_nombre": "INTEGRA",
      "fp": 0.10,
      "seguro": 0.0137,
      "comision_ra": 0.0156,
      "comision_mixta": 0
    },
    {
      "afp_nombre": "PROFUTURO",
      "fp": 0.10,
      "seguro": 0.0137,
      "comision_ra": 0.0170,
      "comision_mixta": 0
    },
    {
      "afp_nombre": "PRIMA",
      "fp": 0.10,
      "seguro": 0.0137,
      "comision_ra": 0.0161,
      "comision_mixta": 0
    }
  ]
}
```

### Ejemplo de request — actualizar solo un AFP

```json
PUT /api/pagos/afp-tasas

{
  "mes": 6,
  "anio": 2026,
  "tasas": [
    {
      "afp_nombre": "PROFUTURO",
      "fp": 0.10,
      "seguro": 0.0137,
      "comision_ra": 0.0172,
      "comision_mixta": 0
    }
  ]
}
```

### Respuesta exitosa `200`

```json
{
  "success": true,
  "message": "Tasas AFP actualizadas para 6/2026. Actualizados: []. Creados: [HABITAT, INTEGRA, PROFUTURO, PRIMA].",
  "data": {
    "mes": 6,
    "anio": 2026,
    "actualizados": [],
    "creados": ["HABITAT", "INTEGRA", "PROFUTURO", "PRIMA"]
  },
  "timestamp": "2026-05-24T10:00:00.000Z"
}
```

> **`actualizados`**: AFPs cuyo registro ya existía para ese mes exacto y fue sobreescrito.
> **`creados`**: AFPs para los que se creó un nuevo período de vigencia cerrando el anterior.

---

## Errores comunes

### `400` — Parámetros inválidos

```json
{
  "success": false,
  "message": "El campo \"mes\" es requerido y debe estar entre 1 y 12",
  "timestamp": "..."
}
```

### `400` — AFP no reconocida

```json
{
  "success": false,
  "message": "AFP no reconocida: OTRO. Valores válidos: HABITAT, INTEGRA, PROFUTURO, PRIMA",
  "timestamp": "..."
}
```

---

## Flujo recomendado en el frontend

1. Al abrir el módulo de configuración de tasas, llamar al **GET** con el mes/año actual para pre-cargar los valores en el formulario.
2. El usuario edita las tasas que desea cambiar.
3. Al guardar, enviar el **PUT** con el mes/año desde el que aplican y solo las tasas modificadas (o las 4, el backend maneja ambos casos).
4. Mostrar el mensaje de respuesta al usuario.

> **Nota:** Las tasas ingresadas deben ser decimales, no porcentajes.
> Ejemplo: 10% → `0.10`, 1.47% → `0.0147`
