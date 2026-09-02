# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Comandos de desarrollo

```bash
# Desde la raíz ERP-Prisma/ (recomendado)
make dev-backend      # Inicia con tsx watch (NixOS-compatible)
make build            # Compila TypeScript → dist/
make lint-backend     # ESLint
make db-push          # Sincronizar schema Prisma
make db-generate      # Regenerar Prisma Client
make db-migrate       # Migraciones dev
make db-studio        # Prisma Studio GUI

# Desde backend/ directamente
npm run dev           # tsx watch, puerto 3001
npm run build         # tsc → dist/
npm run lint
npm run db:generate
npm run db:push
npm run db:migrate
npm test
```

> **NixOS**: usar siempre `make dev-backend` o `make db-*` desde la raíz — el Makefile configura `PRISMA_ENV` con los engines en `.prisma-engines/`.

## Arquitectura modular

```
src/
  modules/
    rrhh/              ← Módulo Recursos Humanos
      controllers/     ← HTTP layer (request/response validation)
      routes/          ← Express routes por dominio
      services/        ← Business logic
        empleado/      ← Facade pattern para el dominio empleado
          empleado.facade.ts  ← Entry point público
          actualizacion.service.ts
          cese.service.ts
          consulta.service.ts
          creacion.service.ts
          reintegro.service.ts
          matriz.service.ts
          helpers.ts
          prisma.ts   ← Shared Prisma Client instance
      types/           ← Domain types (tareo, empleado, pagos, boleta-pago, api)
      utils/           ← tareoUtils.ts
      index.ts         ← Module router → monta /empleados, /tareos, /pagos, /boletas-pago
    contabilidad/      ← Módulo Contabilidad (en desarrollo)
      index.ts
  middleware/          ← errorHandler, rateLimiter (shared)
  config/              ← config.ts (shared)
  controllers/
    health.controller.ts   ← shared (no pertenece a ningún módulo)
  routes/
    health.routes.ts
  server.ts            ← monta /api/rrhh, /api/contabilidad, /api/health
```

## API Routes

```
/api/health/check
/api/health/database
/api/rrhh/empleados/*
/api/rrhh/tareos/*
/api/rrhh/pagos/*
/api/rrhh/boletas-pago/*
/api/contabilidad/*   (en desarrollo)
```

## Agregar un nuevo módulo

1. Crear `src/modules/<modulo>/{controllers,routes,services,types}/`
2. Crear `src/modules/<modulo>/index.ts` con el Express Router del módulo
3. Registrar en `server.ts`: `app.use('/api/<modulo>', moduloRouter)`

## Patrones de servicio

### Facade Pattern (Empleado)
`EmpleadoService` es un alias de `EmpleadoFacade`. Todos los métodos públicos del dominio empleado se exponen desde `empleado.service.ts` → `empleado/empleado.facade.ts`.

Al agregar lógica de empleado:
1. Identificar el sub-servicio: `actualizacion`, `consulta`, `creacion`, `cese`, `reintegro`, `matriz`
2. Implementar ahí
3. Exponer en el facade si es método público nuevo

### Estructura de respuesta
```typescript
// Éxito
return { success: true, data: result, message: 'Mensaje', timestamp: new Date().toISOString() }

// Error
return { success: false, message: 'Error visible al usuario', error: 'Detalle técnico' }
```

## Dominio RRHH

### Empleados
- Tipos: `OPERATIVO`, `ADMINISTRATIVO`, `CESADO`
- Identificador único: DNI (7-8 dígitos)
- Relaciones: `InformacionLaboral`, `Contacto`, `Documentacion`, `Contrato` (hasta 17), `Salario`, `FondosPension`, `InformacionBancaria`, `InformacionHijos`

### Tareos
- Procesamiento automático desde Google Drive (archivos Excel)
- Detección dinámica de columnas (sin posiciones fijas)
- Credenciales: `credentials.json` (service account, gitignored)

### Pagos
- Fórmula crítica: `base_previsional = total_remun - grati - grati_truncas - bonif_grati - bonif_grati_trunca`
- Esta base se usa para AFP/SNP/ESSALUD

## Variables de entorno (`backend/.env`)

```
DATABASE_URL=postgresql://erp_user:erp_password_2024@localhost:5432/erp_prisma_db
PORT=3001
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

## Convenciones

- Texto de usuario y términos de negocio en **español**; código en **inglés**
- TypeScript strict — sin `any`
- Zod para validación en runtime
- Imports relativos dentro de un módulo; ningún `@/` alias en uso actualmente
- Prisma Client compartido en `services/empleado/prisma.ts`; no crear instancias nuevas
