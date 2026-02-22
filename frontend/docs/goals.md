# Pagos Service Goals

## Objective
- Create the pagos_service to compute monthly remuneration from tareos data.
- Store monthly remuneration records per employee with month/year context.

## Data Model
- Add remuneracion_mensual table linked to employees.
- On creation, store employee DNI and full name.
- Store month and year for the payment template.
- Include all required remuneration and discount fields.

## Business Rules
- Include terminated employees only if termination is within the payment month.
- Exclude employees terminated before the payment month.
- Use tareos records to calculate days worked and related values.

## Service Scope
- Support responses for a single worker ID or all workers.
- Generate remuneration values via defined operations.

## Step-by-step Plan
- [x] Review existing tareos/timekeeping flow and employee status fields.
- [x] Design Prisma model for remuneracion_mensual with month/year and all required fields.
- [x] Add migrations and update Prisma client.
- [x] Define rules for employee inclusion (active vs terminated within payment month).
- [ ] Implement pagos_service data aggregation using tareos to compute days worked.
- [ ] Persist remuneracion_mensual records for the target month/year.
- [ ] Expose service for single worker or bulk processing.
- [ ] Add tests or sample runs to validate calculations and filters.

## Expanded Step-by-step Plan
- [ ] Define endpoint inputs (mes/anio, empleado_id optional) and responses.
- [ ] Implement template creation flow:
  - [ ] If no records exist for mes/anio, create one row per included employee.
  - [ ] Always set apellidos/nombres and dni; leave numeric fields at 0.
- [ ] Implement update flow:
  - [ ] If records exist for mes/anio, update total_dias from tareos.
  - [ ] Leave monetary fields as 0 (formulas deferred).
- [ ] Ensure inclusion rules are applied consistently for all employees.
- [ ] Wire controller + route for endpoint.
- [ ] Add pensions lookup integration once JSON is provided.

## Tareo Review Notes
- Tareos are created from Google Drive XLSX files with filename parsing for ubicacion/turno/mes_anio.
- Each processed file creates a tareo header (tareo) and rows in tareoEmpleado with days and marks.
- The key employee fields available for pagos are in tareoEmpleado: dni, empleado_id, dias_trabajados, feriados_trabajados, dias_vacaciones, dias_faltas, dias_permisos, etc.
- Tareo status flow: PROCESANDO -> COMPLETO/ERROR with fecha_procesamiento and total_empleados.
- Tareo month context comes from mes_anio (YYYY-MM) parsed from filename and stored in tareo.

## Employee Inclusion Rules (Payment Month)
- Use InformacionLaboral.estado and InformacionLaboral.fecha_ceses.
- Include employees with estado = "ACTIVO".
- Include employees with estado != "ACTIVO" only if fecha_ceses is within the payment month.
- Exclude employees with fecha_ceses earlier than the first day of the payment month.
- When fecha_ceses is null, treat as active.
- Payment month boundaries use the calendar month (YYYY-MM-01 to YYYY-MM-last).

## Required Fields (to store)
- APELLIDOS Y NOMBRES
- TIPO_PENSION
- FECHA PAGO
- TOTAL DIAS
- REMUN. BASICO
- ASIG. FAMIL.
- FERIADOS
- HORAS EXTRAS
- GRATI
- GRATI TRUNCAS
- VACAC. TRUNCAS
- VACAC.
- BONIFIC. EXTRAORD. TRUNCA
- BONIFIC. EXTRAORD. REMUN.
- TOTAL REMUN.
- 5ta categoria
- A.F.P.
- F.P.
- SEGURO
- COMIS REMUN
- COMIS MIXTA
- AFP TOTAL
- DSCTO. JUDICIAL
- DESCTO INASIST.
- PRESTAMOS
- TARDANZAS
- TOTAL DSCTO
- NETO A PAGAR
- ESSALUD
- TOTAL APORTES
