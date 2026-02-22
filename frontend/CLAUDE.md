# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Frontend application for an ERP Human Resources system for Tecnologías Ecológicas Prisma SAC. Built with Next.js 15 (App Router), React 19, TypeScript, and Tailwind CSS. Provides UI for employee management, timekeeping (tareos), and payroll processing.

## Common Development Commands

### Development
```bash
npm run dev              # Start Next.js dev server with Turbopack
npm run build            # Build for production with Turbopack
npm run start            # Start production server
```

### Code Quality
```bash
npm run lint             # Run ESLint
npm run type-check       # Run TypeScript compiler without emitting files
```

## Architecture & Code Organization

### Next.js App Router Structure

**App Directory** (`src/app/`): Route definitions and layouts
- `layout.tsx` - Root layout with QueryProvider wrapper
- `page.tsx` - Landing/home page
- `home/page.tsx` - Dashboard home
- `matriz-empleados/page.tsx` - Employee matrix view
- Uses file-based routing (Next.js App Router)

**Components** (`src/components/`): Organized by domain and type
- `layout/` - Layout components (DashboardLayout, Sidebar, Topbar)
- `dashboard/` - Dashboard-specific components (DashboardStats)
- `matrices/` - Data grid components (MatrizEmpleadosGrid with AG Grid)
- `ui/` - Reusable UI primitives (shadcn/ui components)

**Hooks** (`src/hooks/`): Custom React hooks
- `useMatrizEmpleados.ts` - React Query hooks for employee data
- Pattern: Wrap API calls with TanStack Query for caching and state management

**Library** (`src/lib/`): Utilities and API clients
- `api.ts` - Axios client configuration and typed API methods
- `utils.ts` - Utility functions (including cn for class merging)

**Providers** (`src/providers/`): React context providers
- `QueryProvider.tsx` - TanStack Query client configuration

### Path Aliases

TypeScript path aliases configured with `@` prefix:
- `@/components/*` → `src/components/*`
- `@/hooks/*` → `src/hooks/*`
- `@/lib/*` → `src/lib/*`
- `@/app/*` → `src/app/*`

Use these consistently when importing across modules.

## Technology Stack

### Core Framework
- **Next.js 15.5.4** with App Router
- **React 19.1.0** with React DOM 19.1.0
- **TypeScript 5** in strict mode
- **Turbopack** for faster builds (dev and production)

### Data Fetching & State
- **TanStack Query 5.90.2** (React Query) - Server state management
  - Automatic caching, background refetching
  - Default staleTime: 5 minutes
  - Default retry: 2 attempts
  - Window focus refetch: disabled by default
- **Zustand 5.0.8** - Client state management (lightweight)
- **Axios 1.12.2** - HTTP client with typed responses

### UI & Styling
- **Tailwind CSS 3.4.17** - Utility-first CSS framework
- **shadcn/ui** - Component system (New York style, CSS variables enabled)
  - Components in `src/components/ui/`
  - Built on Radix UI primitives
  - Icon library: Lucide React
- **AG Grid Community 34.2.0** - Advanced data grid for employee matrices
- **class-variance-authority** - Component variant utilities
- **tailwind-merge** - Merge Tailwind classes safely

### Form Handling
- **React Hook Form 7.63.0** - Form state and validation
- **Zod 4.1.11** - Runtime schema validation
- **@hookform/resolvers** - Integration between React Hook Form and Zod

### Design System Colors
Custom color palette defined in `tailwind.config.ts`:
- Primary: `#2ecc71` (green) with dark variant `#27ae60`
- Secondary: `#f5f7fa` (light gray background)
- Accent: `#ffffff` (white)
- Text: `#222222` (main), `#666666` (secondary)
- Alert: `#e74c3c` (red)
- Brand: `prisma-blue` (#00529c), `prisma-green` (#228b22)

## API Integration

### Backend Communication

**Base URL**: Configured via `NEXT_PUBLIC_BACKEND_URL` environment variable (default: `http://localhost:3001`)

**API Client**: `src/lib/api.ts`
- Centralized Axios instance with 30s timeout
- Typed request/response interfaces
- Domain-specific API modules (e.g., `empleadosApi`)

**Next.js Rewrites**: API proxy configured in `next.config.ts`
- Rewrites `/api/*` to backend `${BACKEND_URL}/api/*`
- Allows same-origin requests in development

### API Patterns

**Response Types**:
```typescript
interface MatrizPersonalResponse {
  success: boolean
  message: string
  data: {
    empleados: EmpleadoMatriz[]
    maxContratos: number
    totalEmpleados: number
  }
  timestamp: string
}
```

**API Methods** (example from `empleadosApi`):
- `getMatrizPersonal(tipo?)` - Get employee matrix, optionally filtered by type
- `getMatrizPorTipo(tipo)` - Get matrix for specific employee type
- `descargarExcelPorTipo(tipo)` - Download Excel file (returns Blob)
- `actualizacionMasiva(tipo, archivo)` - Bulk update via file upload
- `getEmpleadoById(id)` - Get single employee details
- `getEmpleadosActivos()` - Get active employees only
- `getEmpleadosPorArea(area)` - Get employees by area

## React Query Patterns

### Custom Hooks Structure

Located in `src/hooks/`, hooks encapsulate TanStack Query logic:

**Query Hooks** (data fetching):
```typescript
export const useMatrizEmpleados = (tipo?: TipoEmpleado) => {
  return useQuery<MatrizPersonalResponse, Error>({
    queryKey: ['matriz-empleados', tipo],
    queryFn: () => empleadosApi.getMatrizPersonal(tipo),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
```

**Mutation Hooks** (data modification):
```typescript
export const useActualizacionMasiva = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ tipo, archivo }) => {
      return await empleadosApi.actualizacionMasiva(tipo, archivo);
    },
    onSuccess: (data, variables) => {
      // Invalidate relevant queries to refetch data
      queryClient.invalidateQueries({
        queryKey: ['matriz-empleados', variables.tipo],
      });
    },
  });
};
```

**File Download Hooks**:
```typescript
export const useDescargarExcel = () => {
  return useMutation({
    mutationFn: async (tipo: TipoEmpleado) => {
      const blob = await empleadosApi.descargarExcelPorTipo(tipo);
      // Create download link and trigger download
      const url = window.URL.createObjectURL(blob);
      // ... trigger download
      window.URL.revokeObjectURL(url);
    },
  });
};
```

### Query Keys Convention
- Use array format: `['resource-name', ...identifiers]`
- Include filtering params in key for proper caching
- Examples: `['matriz-empleados']`, `['matriz-empleados', 'OPERATIVO']`

## Component Patterns

### Layout System

**DashboardLayout** (`src/components/layout/DashboardLayout.tsx`):
- Two-panel layout: Sidebar + Main content
- Sticky Topbar with page header
- Responsive design with flexbox
- Used in page components that need the dashboard UI

**Component Structure**:
```tsx
<DashboardLayout>
  <Sidebar />
  <div className="flex-1 flex flex-col">
    <Topbar />
    <main className="flex-1 p-6 overflow-auto">
      {children}
    </main>
  </div>
</DashboardLayout>
```

### shadcn/ui Components

Located in `src/components/ui/`, these are customizable primitives:
- Install new components: `npx shadcn@latest add <component-name>`
- Configuration in `components.json` (New York style, CSS variables)
- Built on Radix UI for accessibility
- Styled with Tailwind CSS

**Example components**:
- `Button`, `Input`, `Avatar`, `Badge`
- `Separator`, `LoadingSpinner`

**Utility Function** (`lib/utils.ts`):
```typescript
import { cn } from "@/lib/utils"

// Usage: Merge Tailwind classes conditionally
className={cn("base-classes", condition && "conditional-classes")}
```

### AG Grid Integration

Used for complex data tables (e.g., employee matrix):
- Package: `ag-grid-react` and `ag-grid-community`
- Provides: sorting, filtering, column resizing, Excel export
- Example: `MatrizEmpleadosGrid.tsx`

## Environment Variables

Configure in `.env.local` (not committed):

```bash
# Backend API URL
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001

# Any other public env vars (must prefix with NEXT_PUBLIC_)
```

**Important**: Only variables prefixed with `NEXT_PUBLIC_` are exposed to the browser.

## Type Safety

### TypeScript Configuration
- Strict mode enabled
- Target: ES2017
- JSX: preserve (handled by Next.js)
- Module resolution: bundler (Next.js optimized)

### Type Definitions
- API response types in `src/lib/api.ts`
- Domain types (EmpleadoMatriz, TipoEmpleado, etc.)
- Avoid `any` - use proper typing for all API responses and component props

## Data Model (Frontend Perspective)

### Employee Types
```typescript
type TipoEmpleado = 'OPERATIVO' | 'ADMINISTRATIVO' | 'CESADO'
```

### Employee Matrix Interface
`EmpleadoMatriz` (in `api.ts`) contains comprehensive employee data:
- Personal info (DNI, names, birth date, gender, civil status)
- Labor info (position, area, location, hire dates, status)
- Contract history (up to 17 contracts tracked)
- Salary info (basic pay, family allowance)
- Pension info (AFP/SNP, commission rates)
- Banking info (salary and CTS accounts)
- Children info (age ranges: 0-3, 3-6, 6-9, 9-12)
- Documentation tracking (DNI copy, licenses, certificates)

This interface mirrors the backend's employee data structure.

## Common Workflows

### Adding a New Feature Page

1. **Create route** in `src/app/<feature>/page.tsx`
2. **Define API types** in `src/lib/api.ts`
3. **Add API methods** to existing or new API module
4. **Create custom hook** in `src/hooks/use<Feature>.ts` using TanStack Query
5. **Build components** in `src/components/<feature>/`
6. **Use shadcn/ui** components from `src/components/ui/`
7. **Wrap with DashboardLayout** if it's a dashboard page

### Adding a New API Endpoint Integration

1. **Define types** in `src/lib/api.ts` for request/response
2. **Add method** to appropriate API module (e.g., `empleadosApi`)
3. **Create React Query hook** in `src/hooks/` for the endpoint
4. **Use hook** in component via destructuring:
   ```tsx
   const { data, isLoading, error } = useCustomHook()
   ```

### Adding a shadcn/ui Component

```bash
# Install component (e.g., Card)
npx shadcn@latest add card

# Component will be added to src/components/ui/card.tsx
# Import and use:
import { Card } from "@/components/ui/card"
```

## Important Patterns & Conventions

### Client vs Server Components
- **Server Components** (default): Can fetch data, no client hooks
- **Client Components** ('use client' directive): Use hooks, event handlers, state
- TanStack Query hooks require client components
- Prefer server components where possible, use client for interactivity

### Data Fetching Strategy
- Use TanStack Query for all API calls (not raw fetch/axios in components)
- Centralize API logic in `lib/api.ts`
- Wrap with custom hooks for reusability
- Let React Query handle loading states, errors, caching

### Styling Approach
- Use Tailwind utility classes
- Custom colors from theme (primary, secondary, etc.)
- Use `cn()` utility for conditional classes
- Responsive design with Tailwind breakpoints (sm:, md:, lg:, xl:)

### Form Handling
- Use React Hook Form for form state
- Validate with Zod schemas
- Integrate with shadcn/ui form components

### Error Handling
- React Query provides error states automatically
- Display user-friendly errors in Spanish (matches backend language)
- Log technical errors to console for debugging

## Backend Integration Notes

The backend is a Node.js/Express/Prisma API. Key integration points:

**Base URL**: Default `http://localhost:3001`, configurable via env var

**Main Endpoints**:
- `/api/empleados/matriz-personal` - Employee matrix
- `/api/tareos` - Timekeeping operations
- `/api/pagos` - Payroll processing
- `/api/boletas-pago` - Payment slips

**Backend Documentation**: See `../backend/docs/knowledge_backend.md` for comprehensive API documentation and business rules.

**CORS**: Backend configured to accept requests from frontend origin

**Authentication**: Currently not implemented (future feature)

## Documentation References

For detailed backend information:
- `../backend/CLAUDE.md` - Backend development guide
- `../backend/docs/knowledge_backend.md` - Complete API documentation
- `../backend/docs/empleado-servicios.md` - Employee service architecture
- `../backend/docs/pagos.md` - Payroll calculation engine

Frontend-specific docs:
- `docs/goals.md` - Feature goals and implementation status
- `README.md` - Basic Next.js setup instructions

## Development Best Practices

### Component Organization
- Keep components small and focused
- Extract reusable logic to custom hooks
- Co-locate related components in feature directories

### Performance Considerations
- Leverage TanStack Query caching (5-minute staleTime)
- Use React.memo() for expensive components
- Optimize AG Grid rendering with proper column definitions
- Lazy load heavy components when appropriate

### Code Style
- TypeScript strict mode - use explicit types
- Spanish for user-facing text and business terms
- English for code (variable names, functions, comments)
- Follow existing patterns in similar modules
- Use ESLint and auto-formatting

### Adding New Dependencies
- Prefer established libraries with good TypeScript support
- Check bundle size impact
- Update package.json and run `npm install`
- Document significant dependencies in this file
