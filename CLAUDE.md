# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Gestión del proyecto

Todo se gestiona con el **Makefile** en la raíz `ERP-Prisma/`. Comandos clave:

```bash
make dev              # Levanta DB + instrucciones para backend/frontend
make dev-db           # Solo PostgreSQL + pgAdmin en Docker
make dev-backend      # Backend en modo watch (tsx, NixOS-compatible)
make dev-frontend     # Frontend con Turbopack
make prod-up          # Stack completo en Docker (DB + backend)
make prod-build       # Rebuild imágenes y levantar
make prod-restart     # Reiniciar solo el backend
make build            # Compilar backend y frontend
make lint             # ESLint en ambos
make db-push          # Sincronizar schema Prisma sin migración
make db-generate      # Regenerar Prisma Client
make db-migrate       # Migraciones dev
make db-studio        # Abrir Prisma Studio
make engines-download # Descargar engines Prisma para NixOS (primera vez)
```

> **NixOS**: el Makefile incluye `PRISMA_ENV` que apunta a los engines descargados en `backend/.prisma-engines/` y configura `LD_LIBRARY_PATH` para OpenSSL. Ejecutar `make engines-download` una sola vez.

## Arquitectura del repositorio

ERP modular para Tecnologías Ecológicas Prisma SAC. Cada capa del ERP es un **módulo independiente**.

```
ERP-Prisma/
├── Makefile                  ← gestión central del proyecto
├── docker-compose.yaml       ← producción (postgres + pgadmin + backend)
├── docker-compose.dev.yaml   ← desarrollo (solo postgres + pgadmin)
├── backend/
│   └── src/
│       ├── modules/
│       │   ├── rrhh/         ← Módulo Recursos Humanos (activo)
│       │   │   ├── controllers/
│       │   │   ├── routes/
│       │   │   ├── services/
│       │   │   │   └── empleado/   ← facade pattern
│       │   │   ├── types/
│       │   │   ├── utils/
│       │   │   └── index.ts  ← monta /rrhh/* routes
│       │   └── contabilidad/ ← Módulo Contabilidad (en desarrollo)
│       │       └── index.ts
│       ├── middleware/        ← errorHandler, rateLimiter (shared)
│       ├── config/            ← config.ts (shared)
│       ├── controllers/
│       │   └── health.controller.ts
│       ├── routes/
│       │   └── health.routes.ts
│       └── server.ts         ← monta /api/rrhh, /api/contabilidad, /api/health
└── frontend/
    └── src/
        ├── modules/
        │   ├── rrhh/         ← código fuente canónico del módulo RRHH
        │   │   ├── hooks/    ← useTareo, usePagos, useMatrizEmpleados...
        │   │   └── components/
        │   │       ├── matrices/
        │   │       ├── pagos/
        │   │       ├── tareos/
        │   │       └── settings/
        │   └── contabilidad/ ← esqueleto (en desarrollo)
        │       ├── api.ts
        │       ├── hooks/
        │       └── components/
        ├── components/       ← shared: layout/, ui/, dashboard/
        │                        + re-exports de módulos para backward compat
        ├── hooks/            ← re-exports → @/modules/rrhh/hooks/
        ├── lib/
        │   ├── api.ts        ← re-export de lib/api/ (backward compat)
        │   └── api/
        │       ├── client.ts      ← instancia Axios
        │       ├── rrhh.ts        ← tipos y API calls RRHH
        │       ├── contabilidad.ts ← esqueleto
        │       └── index.ts
        ├── app/              ← Next.js App Router (sin cambios)
        └── providers/
```

## API Routes (con prefijo de módulo)

```
/api/health/*                   ← shared
/api/rrhh/empleados/*
/api/rrhh/tareos/*
/api/rrhh/pagos/*
/api/rrhh/boletas-pago/*
/api/contabilidad/*             ← en desarrollo
```

## Cómo agregar un nuevo módulo

### Backend (`src/modules/<modulo>/`)
1. Crear `controllers/`, `routes/`, `services/`, `types/`
2. Crear `index.ts` que monta el Router del módulo
3. Registrar en `server.ts`: `app.use('/api/<modulo>', moduloRouter)`

### Frontend (`src/modules/<modulo>/`)
1. Crear `api.ts` con tipos e instancias Axios (importa desde `@/lib/api/client`)
2. Crear `hooks/` con React Query hooks
3. Crear `components/` con los componentes del módulo
4. Las páginas van en `src/app/<modulo>/page.tsx` (App Router)

## Dominos existentes (RRHH)

- **Empleados** — CRUD completo, facade pattern (`services/empleado/empleado.facade.ts`)
- **Tareos** — Asistencia mensual desde Google Drive (Excel con detección dinámica de columnas)
- **Pagos** — Planilla mensual; `base_previsional = total_remun - grati - grati_truncas - bonif_grati - bonif_grati_trunca`
- **Boletas** — Boletas de pago individuales/masivas

## Convenciones

- Texto de usuario y términos de negocio en **español**; código en **inglés**
- `ApiResponse<T>` / `ApiErrorResponse` en todos los responses del backend
- TypeScript strict en ambos proyectos — sin `any`
- Imports de `@/lib/api` siguen funcionando (backward compatible) pero el código nuevo de RRHH puede importar desde `@/modules/rrhh/`

## Environments

**Backend** (`backend/.env`):
```
DATABASE_URL=postgresql://erp_user:erp_password_2024@localhost:5432/erp_prisma_db
PORT=3001
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

**Frontend** (`frontend/.env.local`):
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

**Google Drive**: `backend/credentials.json` (gitignored — service account key).
