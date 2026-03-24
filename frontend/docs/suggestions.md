# Home Page Dashboard — Suggestions

> **Purpose:** Replace the current placeholder home page with a real operational
> dashboard for Tecnologías Ecológicas Prisma SAC.
> Review each suggestion, add ✅ to keep it, ❌ to discard it, or ✏️ with notes to modify.

---

## Current State (What exists today)

The home page currently shows:
- A hardcoded welcome message ("¡Buen día, Usuario Admin!")
- **DashboardStats** — 4 cards, all derived from one API call (`GET /api/empleados/matriz-personal`):
  - *Total Empleados* — counts ALL employees including CESADO
  - *Documentos Pendientes* — only checks F16 ficha, decl. jurada, CV, and SUNAT
  - *Contratos por Vencer* — counts any non-empty / non-INDETERMINADO field, ignores dates entirely
  - *En Planilla* — counts employees where estado === 'PLANILLA'
- Static "Acciones Rápidas" with three hardcoded buttons (not linked anywhere)
- Static "Notificaciones Recientes" with fake hardcoded content

---

## Proposed Sections

---

### SECTION 1 — Welcome Banner

**What to replace:** The current hardcoded "¡Buen día, Usuario Admin!" banner.

**Suggested improvements:**
- Show a dynamic greeting based on the current time:
  - 5:00–11:59 → "¡Buenos días"
  - 12:00–18:59 → "¡Buenas tardes"
  - 19:00–4:59 → "¡Buenas noches"
- Show today's date formatted in Spanish (e.g., "Domingo 22 de febrero de 2026")
- Show the current payroll reference period (e.g., "Período: Febrero 2026") as a badge
- Remove the "Sistema Online / Actualizado" badges (they are always static and add no value)

**Data source:** `new Date()` — no API needed.

---

### SECTION 2 — KPI Cards Row (top metrics)

Replace the existing 4 cards with these improved versions. All data comes from the
existing `GET /api/empleados/matriz-personal` call already used by the page — no new
endpoints needed.

---

#### Card 2.1 — Total Empleados Activos
**What it shows:** Count of active employees only (estado === 'ACTIVO' or tipo !== 'CESADO').
**Why better than today:** The current "Total Empleados" includes CESADO employees, which inflates the number.
**Sub-detail to add:** Show the breakdown as "X Operativos · Y Administrativos" below the number.
**Data source:** `empleados.filter(e => e.estado !== 'CESADO').length`

---

#### Card 2.2 — Contratos por Vencer (real dates)
**What it shows:** Count of employees whose contract expires in the next 30 days.
**Why better than today:** The current card shows any employee with a non-empty contract date, ignoring whether it's already past or months away. This makes it useless.
**Severity levels to consider:**
- 🔴 Expires in ≤ 7 days
- 🟡 Expires in 8–30 days
- Show "0" in green when no contracts are expiring soon
**Data source:** Parse `vencimiento_contrato` field as a date and compare to today.
**Note:** Some employees have `vencimiento_contrato = 'INDETERMINADO'` — exclude these.

---

#### Card 2.3 — Documentos Faltantes (extended)
**What it shows:** Count of employees missing or with expired key documents.
**Why better than today:** Current version only checks 4 basic fields. There are more documents tracked.
**Documents to check:**
- F16 ficha registral (`f_16_ficha_registral !== 'X'`)
- Declaración jurada domicilio (`decl_jurada_domicilio !== 'X'`)
- Copia DNI (`copia_dni` is null/empty)
- CV (`curriculum_vitae !== 'X'`)
- Alta SUNAT (`alta_sunat !== 'X'`)
- Carnet de sanidad (`carnet_sanidad` is null/empty)
- Antecedentes policiales (`ante_policiales_fecha_emision` is null/empty)
- Antecedentes penales (`ante_penales_fecha_emision` is null/empty)
- Brevete vencido (`fecha_vencimiento_brevete` is in the past, for employees who have brevete)
**Data source:** `empleados.filter(...)` — all from the matrix response.
**Note:** Only count active employees, not CESADO.

---

#### Card 2.4 — Empleados Cesados Este Mes
**What it shows:** How many employees were terminated (cessation date) in the current calendar month.
**Why useful:** Gives HR a quick view of turnover in the current period.
**Data source:** Filter `fecha_ceses` where month and year match current date.
**If zero:** Show "0" with a green/neutral color — not an alert.

---

### SECTION 3 — Alerts Bar

A horizontal strip that only appears when there is something requiring attention.
Each alert is a dismissible card. If all alerts are resolved, this section is hidden.

---

#### Alert 3.1 — Tareos Pendientes de Procesar
**What it shows:** "X archivos de tareo detectados en Drive sin procesar para Febrero 2026"
**Trigger:** When `GET /api/tareos/drive/archivos-pendientes?mes=X&anio=Y` returns `total > 0`
**Action button:** Links to `/tareos`
**Data source:** `useArchivosPendientes(mes, anio)` — hook already exists in `useTareo.ts`
**Priority:** HIGH — payroll cannot be accurate without tareo data

---

#### Alert 3.2 — Contratos que Vencen Esta Semana
**What it shows:** "X contratos vencen en los próximos 7 días"
**Trigger:** Contracts expiring within 7 days (derived from Card 2.2 data)
**Action button:** Links to `/matriz-empleados` filtered view
**Data source:** Employee matrix — no extra call needed
**Priority:** HIGH — missed contract renewals are a legal risk

---

#### Alert 3.3 — Brevetes por Vencer / Vencidos
**What it shows:** "X empleados con brevete vencido o por vencer en 30 días"
**Trigger:** When `fecha_vencimiento_brevete` is past or within 30 days
**Action button:** Links to `/matriz-empleados`
**Data source:** Employee matrix — no extra call needed
**Priority:** MEDIUM — relevant for operativos who drive vehicles

---

#### Alert 3.4 — Empleados Sin Cuenta Bancaria
**What it shows:** "X empleados activos sin cuenta de haberes registrada"
**Trigger:** Active employees where `banco_cuenta_haberes` is null or empty
**Action button:** Links to `/matriz-empleados`
**Data source:** Employee matrix — no extra call needed
**Priority:** MEDIUM — these employees cannot receive salary transfers

---

### SECTION 4 — Employee Composition Charts

A visual breakdown of the workforce. All data comes from the employee matrix — no new
API calls needed. Can be rendered as simple number blocks / percentage bars using
only Tailwind (no chart library required).

---

#### Chart 4.1 — Distribución por Sexo
**What it shows:** Male / Female percentage of active workforce.
**Format suggestion:** Two large percentage numbers side by side, with a thin progress bar.
  Example: `Masculino 68% · Femenino 32%`
**Data source:** `empleados.filter(e => e.sexo === 'M').length` and similar.
**Note:** Some records may have null/empty sexo — count as "No especificado".

---

#### Chart 4.2 — Distribución por Área
**What it shows:** Top 5 areas by headcount, shown as a simple ranked list with counts.
**Format suggestion:**
```
OPERACIONES    ████████████████████  42
ADMINISTRACIÓN ████████████         28
LOGÍSTICA      ██████               14
MANTENIMIENTO  ████                  9
OTROS          ██                    5
```
**Data source:** Group by `area` field from employee matrix.
**Note:** Filter only active employees. Sort descending by count.

---

#### Chart 4.3 — Tipo de Empleado
**What it shows:** Operativo vs Administrativo vs Cesado counts.
**Format suggestion:** Three colored number cards in a row.
- Green: Operativos
- Blue: Administrativos
- Gray: Cesados
**Data source:** Employee matrix filtered by type.

---

#### Chart 4.4 — Sistema Pensional (AFP / SNP)
**What it shows:** How many employees are under AFP vs SNP (ONP).
**Format suggestion:** Two numbers with percentage — "X en AFP (Y%) · Z en SNP (W%)"
**Data source:** `afp` field — if not null/empty and not 'SNP' → AFP; if 'SNP' → SNP.
**Why useful:** Useful for payroll processing (AFP deduction vs ONP deduction differs).

---

#### Chart 4.5 — Distribución por Turno
**What it shows:** How many employees work each shift (Día, Tarde, Noche, etc.).
**Format suggestion:** Simple list with counts, like the area chart.
**Data source:** Group by `turno` field from employee matrix.
**Note:** May not be relevant if shifts are not well-tracked — you can remove this.

---

### SECTION 5 — Payroll & Tareo Status Card

A single combined card showing the state of the current payroll period.

---

#### Status 5.1 — Estado de la Planilla del Mes
**What it shows:**
- Whether the payroll for the current month has been generated
- The last time it was generated (if the Excel can be downloaded → it exists)
**How to detect if payroll exists:** Attempt `GET /api/pagos/remuneracion-mensual/excel?mes=X&anio=Y`.
  If it returns a file → planilla exists. If 404/error → not yet generated.
**Format suggestion:**
```
Planilla Febrero 2026
✅ Generada — descargue el Excel o emita boletas
   o
⚠️ No generada — [Generar Planilla →]
```
**Action:** Button to go to `/pagos` and generate it.
**Data source:** Try downloading the Excel for the current period; success = exists.

---

#### Status 5.2 — Tareos del Mes Actual
**What it shows:**
- Count of tareo files processed vs pending for the current month
- Visual: "3 procesados / 2 pendientes"
**Data source:**
- `GET /api/tareos/drive/detectar-archivos?mes=X&anio=Y` → total files
- `GET /api/tareos/drive/archivos-pendientes?mes=X&anio=Y` → pending count
**Action:** Button to `/tareos`
**Note:** Requires Drive connection to be active. Show "Drive no conectado" if it fails.

---

### SECTION 6 — Quick Actions (functional)

Replace the current non-functional buttons with ones that actually navigate somewhere.

| Button | Action | Icon |
|--------|--------|------|
| Agregar Empleado | Open the "Crear Empleado" modal on `/matriz-empleados` — or navigate there | UserPlus |
| Procesar Tareos | Navigate to `/tareos` | CalendarClock |
| Generar Planilla | Navigate to `/pagos` | Receipt |
| Emitir Boletas | Navigate to `/pagos` (the boleta button is there) | FileText |
| Matriz de Personal | Navigate to `/matriz-empleados` | Users |

**Note:** These can be a simple 2×3 grid of icon+label cards that navigate on click.
No mutations happen on the home page itself.

---

### SECTION 7 — Ingresados Recientemente

A small table listing the last 5 employees hired, with their name, area, and hire date.

**Data source:** Sort employees by `fecha_ingreso` descending, take first 5.
**Columns:** Nombre completo · DNI · Área · Fecha ingreso
**Filter:** Only show active employees (exclude CESADO).
**Why useful:** Gives HR visibility on recent onboarding without navigating elsewhere.

---

## Suggested Page Layout

```
┌──────────────────────────────────────────────────────────────┐
│  WELCOME BANNER                                              │
│  "Buenas tardes — Domingo 22 de febrero de 2026"            │
│  Período: Febrero 2026                                       │
├──────────────────────────────────────────────────────────────┤
│  KPI CARDS ROW  (4 cards)                                   │
│  [Activos: 98]  [Contratos x Vencer: 3]                     │
│  [Docs Faltantes: 12]  [Cesados Este Mes: 2]               │
├──────────────────────────────────────────────────────────────┤
│  ALERTS BAR  (only if alerts exist)                         │
│  ⚠️ 2 tareos pendientes  ⚠️ 1 contrato vence en 3 días     │
├──────────────────────────────────────────────────────────────┤
│  LEFT COLUMN (60%)          │  RIGHT COLUMN (40%)           │
│  Employee Composition       │  Payroll + Tareo Status       │
│  [Sexo %]                   │  [Estado Planilla Feb 2026]   │
│  [Área ranking]             │  [Tareos: 3 proc / 2 pend]   │
│  [AFP vs SNP]               │                               │
├──────────────────────────────────────────────────────────────┤
│  BOTTOM ROW (2 columns)                                      │
│  [Quick Actions grid]       │  [Últimos ingresados table]   │
└──────────────────────────────────────────────────────────────┘
```

---

## Implementation Notes

### Data Sources Summary

| Section | API Endpoint | Hook | New call needed? |
|---------|-------------|------|-----------------|
| KPI 2.1–2.4 | `/api/empleados/matriz-personal` | `useMatrizEmpleados()` | ❌ already called |
| Alerts 3.1 | `/api/tareos/drive/archivos-pendientes` | `useArchivosPendientes()` | ✅ yes (light) |
| Alerts 3.2–3.4 | same as KPI | same | ❌ no new call |
| Charts 4.1–4.5 | same as KPI | same | ❌ no new call |
| Status 5.1 | `/api/pagos/remuneracion-mensual/excel` | custom | ✅ yes |
| Status 5.2 | `/api/tareos/drive/detectar-archivos` + `archivos-pendientes` | `useDetectarArchivos`, `useArchivosPendientes` | ✅ yes (same as alert) |
| Recent hires 7 | same as KPI | same | ❌ no new call |

**Conclusion:** The entire home page can be powered by **2–3 API calls total**:
1. `GET /api/empleados/matriz-personal` (already in use) → powers KPIs, charts, alerts, recent hires
2. `GET /api/tareos/drive/archivos-pendientes?mes=X&anio=Y` → powers tareo alert and status card
3. `HEAD/GET /api/pagos/remuneracion-mensual/excel?mes=X&anio=Y` → powers payroll status card

### What To Discard / Not Build

- No "activity feed" or "recent actions log" — the backend doesn't track user activity
- No "salary averages" cards — the payroll Excel is a blob, not queryable JSON from the home page
- No real-time push notifications — there is no WebSocket or SSE endpoint
- No "sistema online" badges — backend is either up or the page fails; these add no value

---

## Priority Order (suggested)

1. Fix the existing 4 KPI cards (date-aware contract check, better document check, active-only count) — **quick win, no new API calls**
2. Add the Alerts Bar (contract + tareo pending) — **most actionable items**
3. Add the employee composition section (sexo %, área, AFP/SNP) — **interesting for HR**
4. Fix the Quick Actions buttons to actually navigate
5. Add payroll status card
6. Add "Últimos ingresados" table
7. Add turno distribution (lowest priority — evaluate if data is reliable)
