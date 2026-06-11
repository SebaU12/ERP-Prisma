# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ERP system for Tecnologías Ecológicas Prisma SAC. Monorepo with two independent apps:
- `backend/` — Node.js/Express/Prisma API (TypeScript, PostgreSQL)
- `frontend/` — Next.js 15 App Router (React 19, TypeScript, Tailwind)

Each subdirectory has its own detailed `CLAUDE.md`. Read those for domain-specific guidance.

## Development Commands

### Backend (`cd backend`)
```bash
npm run dev          # Start dev server (tsx watch, port 3001)
npm run build        # Compile TypeScript to dist/
npm run lint         # ESLint
npm run db:generate  # Regenerate Prisma Client after schema changes
npm run db:push      # Push schema to DB without migration
npm run db:migrate   # Run migrations (dev)
npm run db:studio    # Prisma Studio GUI
npm test             # Jest tests
```

### Frontend (`cd frontend`)
```bash
npm run dev          # Next.js dev server with Turbopack (port 3000)
npm run build        # Production build
npm run lint         # ESLint
npm run type-check   # TypeScript check without emitting
```

### Docker (dev — DB only)
```bash
docker-compose -f docker-compose.dev.yaml up -d   # Start postgres + pgadmin
docker-compose -f docker-compose.dev.yaml down     # Stop
```
PostgreSQL on port 5432, pgAdmin on port 8080.

### Docker (production — full stack)
```bash
docker-compose up -d   # Start postgres + pgadmin + backend container
```

## Architecture

```
ERP-Prisma/
├── backend/         # Express API
│   ├── src/
│   │   ├── controllers/   # HTTP layer (request/response)
│   │   ├── services/      # Business logic
│   │   │   └── empleado/  # Facade pattern for employee domain
│   │   ├── routes/        # Express route definitions
│   │   ├── middleware/    # errorHandler, rateLimiter
│   │   └── types/         # Shared TypeScript types
│   └── prisma/
│       ├── schema.prisma  # Database schema
│       └── seed/          # Seed scripts
├── frontend/        # Next.js app
│   └── src/
│       ├── app/           # App Router pages
│       ├── components/    # UI components (layout/, pagos/, ui/ for shadcn)
│       ├── hooks/         # TanStack Query hooks
│       └── lib/           # api.ts (Axios client), utils.ts
└── docker-compose.yaml
```

### Data Flow
1. Frontend calls `src/lib/api.ts` (Axios) → proxied via Next.js rewrites to `localhost:3001`
2. Backend routes → controllers → services → Prisma → PostgreSQL
3. Google Drive integration: backend downloads Excel tareo files, processes them, and stores results in DB

### Key Domains
- **Empleados** — Employee management with comprehensive relational data (contracts, salaries, AFP, banking)
- **Tareos** — Monthly timekeeping sourced from Google Drive Excel files; dynamic column detection
- **Pagos** — Payroll calculation engine; uses `base_previsional` for AFP/SNP/ESSALUD calculations
- **Boletas** — Pay slips generated from payroll data

## Environment Setup

**Backend** (`.env` in `backend/`):
```
DATABASE_URL=postgresql://erp_user:erp_password_2024@localhost:5432/erp_prisma_db
PORT=3001
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

**Frontend** (`.env.local` in `frontend/`):
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

**Google Drive**: Place service account key at `backend/credentials.json` (already gitignored).

## Cross-Cutting Conventions

- Business terms and user-facing text in **Spanish**; code (variables, functions) in **English**
- `ApiResponse<T>` / `ApiErrorResponse` types used consistently across backend responses
- Path alias `@/` maps to `src/` in both backend and frontend
- TypeScript strict mode in both apps — avoid `any`
- Zod used for runtime validation in both apps (shared version: `^4.1.11`)
