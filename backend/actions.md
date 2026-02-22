# Refactor EmpleadoService - Tracker de acciones

**Objetivo:** dividir `src/services/empleado.service.ts` por secciones de acciones manteniendo el mismo uso (`EmpleadoService.<metodo>`).

## Checklist
- [x] 1) Crear estructura de carpeta `src/services/empleado/`.
- [x] 2) Extraer cliente Prisma compartido a `src/services/empleado/prisma.ts`.
- [x] 3) Crear `src/services/empleado/helpers.ts` con utilidades (parsear/formatear/validar).
- [x] 4) Crear `src/services/empleado/matriz.service.ts` y mover métodos relacionados a matriz.
- [x] 5) Crear `src/services/empleado/consulta.service.ts` y mover consultas generales.
- [x] 6) Crear `src/services/empleado/creacion.service.ts` y mover creación individual/masiva.
- [x] 7) Crear `src/services/empleado/actualizacion.service.ts` y mover actualizaciones.
- [x] 8) Crear `src/services/empleado/cese.service.ts` y mover cese.
- [x] 9) Crear `src/services/empleado/empleado.facade.ts` y mapear métodos públicos.
- [x] 10) Convertir `src/services/empleado.service.ts` en re-export del facade.
- [x] 11) Ajustar imports/exports internos y tipos compartidos.
- [x] 12) Revisar que todos los métodos estén expuestos con los mismos nombres.
- [ ] 13) Validar build/lint/tests si aplica.

## Notas
- Mantener los nombres y textos en español.
- Evitar cambios en firmas públicas de los métodos.
- No romper imports existentes.
