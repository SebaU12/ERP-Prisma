# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Comandos de desarrollo

```bash
# Desde la raíz ERP-Prisma/ (recomendado)
make dev-frontend     # Next.js dev server con Turbopack
make build-frontend   # Build de producción
make lint-frontend    # ESLint

# Desde frontend/ directamente
npm run dev           # Turbopack, puerto 3000
npm run build         # Build producción
npm run lint
npm run type-check    # TypeScript sin emitir archivos
```

## Arquitectura modular

```
src/
  modules/
    rrhh/              ← Módulo Recursos Humanos (código fuente canónico)
      hooks/           ← useTareo, usePagos, useMatrizEmpleados, useBoletas,
      │                   useAfpTasas, usePayrollConfig, useNotificaciones
      └── components/
          ├── matrices/   ← MatrizEmpleadosGrid, CrearEmpleadoModal, CesarEmpleadoModal
          ├── pagos/      ← PagosGrid, AfpTasasModal, BoletasModal
          ├── tareos/     ← TareosView
          └── settings/   ← AfpTasasPanel, TareoConfiguracionPanel, TasasLegalesPanel
    contabilidad/      ← Módulo Contabilidad (en desarrollo)
      api.ts
      hooks/
      components/
  components/          ← Shared: layout/, ui/ (shadcn), dashboard/
  │                       + re-exports de módulos (backward compat)
  hooks/               ← re-exports → @/modules/rrhh/hooks/* (backward compat)
  lib/
    api.ts             ← re-export de lib/api/ (backward compat)
    api/
      client.ts        ← instancia Axios base
      rrhh.ts          ← tipos + API calls RRHH (empleados, tareos, pagos, boletas, AFP)
      contabilidad.ts  ← esqueleto
      index.ts         ← re-exports centralizados
  app/                 ← Next.js App Router (páginas)
    home/
    matriz-empleados/
    tareos/
    pagos/
    configuracion/
  providers/           ← QueryProvider (TanStack Query)
```

## Estrategia de imports

**Código nuevo** en módulos:
```typescript
// Hooks RRHH desde el módulo
import { useMatrizEmpleados } from '@/modules/rrhh/hooks/useMatrizEmpleados'
// API RRHH
import { empleadosApi, type EmpleadoMatriz } from '@/lib/api/rrhh'
```

**Código existente** (páginas, componentes) sigue funcionando con imports viejos:
```typescript
import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados'  // re-export
import { empleadosApi } from '@/lib/api'                         // re-export
import { MatrizEmpleadosGrid } from '@/components/matrices/MatrizEmpleadosGrid'  // re-export
```

## Agregar un nuevo módulo (ej. Contabilidad)

1. API types + calls en `src/lib/api/contabilidad.ts`; re-exportar desde `src/lib/api/index.ts`
2. Hooks en `src/modules/contabilidad/hooks/`
3. Componentes en `src/modules/contabilidad/components/`
4. Páginas en `src/app/contabilidad/page.tsx`

## Stack tecnológico

- **Next.js 15** App Router + **React 19** + **TypeScript 5** strict
- **TanStack Query 5** — server state; staleTime: 5min, retry: 2, refetchOnWindowFocus: false
- **Zustand** — client state (lightweight)
- **Axios** — HTTP client con timeout 30s
- **shadcn/ui** (New York style) — `npx shadcn@latest add <component>` → `src/components/ui/`
- **AG Grid Community** — tablas complejas (matriz empleados, planilla)
- **React Hook Form + Zod** — formularios

## Colores del design system

Definidos en `tailwind.config.ts`:
- `primary`: `#2ecc71` (verde), `primary-dark`: `#27ae60`
- `prisma-blue`: `#00529c`, `prisma-green`: `#228b22`
- `text-main`: `#222222`, `text-secondary`: `#666666`
- `alert`: `#e74c3c`

## Patrones React Query

**Query** (lectura):
```typescript
export const useXxx = (param?: Type) => useQuery({
  queryKey: ['xxx', param],
  queryFn: () => api.getXxx(param),
  staleTime: 5 * 60 * 1000,
  refetchOnWindowFocus: false,
})
```

**Mutation** (escritura):
```typescript
export const useCrearXxx = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.crearXxx,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['xxx'] }),
  })
}
```

## Backend integration

- Base URL: `NEXT_PUBLIC_BACKEND_URL` (default `http://localhost:3001`)
- Next.js rewrite: `/api/*` → backend `/api/*` (ver `next.config.ts`)
- Rutas RRHH: `/api/rrhh/empleados`, `/api/rrhh/tareos`, `/api/rrhh/pagos`, `/api/rrhh/boletas-pago`
- Auth: no implementada aún

## Convenciones

- Texto visible al usuario en **español**; código en **inglés**
- `'use client'` solo cuando se usan hooks, state o event handlers — preferir Server Components
- `cn()` de `@/lib/utils` para combinar clases Tailwind condicionalmente
