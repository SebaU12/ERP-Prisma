# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Backend API for an ERP Human Resources system for Tecnologías Ecológicas Prisma SAC. Built with TypeScript, Express, and Prisma ORM with PostgreSQL. Manages employees, timekeeping (tareos), and payroll processing with Google Drive integration for automated Excel file processing.

## Common Development Commands

### Development
```bash
npm run dev              # Start development server with tsx watch
npm run dev:watch        # Alternative dev server with ts-node-dev
```

### Database Operations
```bash
npm run db:generate      # Generate Prisma Client
npm run db:push          # Push schema changes to database
npm run db:migrate       # Run migrations (dev)
npm run db:migrate:prod  # Deploy migrations (production)
npm run db:seed          # Seed database with initial data
npm run db:studio        # Open Prisma Studio
npm run db:reset         # Reset database (warning: destructive)
```

### Testing
```bash
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Run tests with coverage report
```

### Build & Lint
```bash
npm run build            # Compile TypeScript to dist/
npm run lint             # Run ESLint
npm run lint:fix         # Run ESLint with auto-fix
npm run clean            # Remove dist directory
```

## Architecture & Code Organization

### MVC Layered Architecture

**Controllers** (`src/controllers/`): Handle HTTP requests, basic validation, and delegate to services
- `empleado.controller.ts` - Employee CRUD and Excel import/export
- `tareo.controller.ts` - Timekeeping configuration and Drive file processing
- `pagos.controller.ts` - Payroll generation
- `health.controller.ts` - Health check endpoints

**Services** (`src/services/`): Business logic and complex processing
- Use facade pattern for complex domains (see empleado/)
- Services are stateless and contain pure business logic
- Handle database operations via Prisma Client

**Routes** (`src/routes/`): Express route definitions
- Map HTTP endpoints to controller methods
- Follow pattern: `/api/{domain}/{resource}`

**Middleware** (`src/middleware/`): Cross-cutting concerns
- `errorHandler.ts` - Centralized error handling
- `rateLimiter.ts` - API rate limiting

**Types** (`src/types/`): TypeScript type definitions
- Domain-specific types (empleado, tareo, pagos)
- API response types
- Use Zod for runtime validation where needed

### Service Layer Patterns

#### Empleado Service (Facade Pattern)
The employee service uses a facade pattern with separated concerns:

- **Entry Point**: `src/services/empleado.service.ts` (re-exports facade)
- **Facade**: `src/services/empleado/empleado.facade.ts` (delegates to specialized modules)
- **Specialized Modules**:
  - `matriz.service.ts` - Personnel matrix operations
  - `consulta.service.ts` - Employee queries and lookups
  - `creacion.service.ts` - Employee creation (individual and bulk)
  - `actualizacion.service.ts` - Employee updates (Excel and individual)
  - `cese.service.ts` - Employee termination
  - `helpers.ts` - Shared utilities (date parsing, formatting)
  - `prisma.ts` - Shared Prisma Client instance

When modifying employee logic:
1. Identify the correct module based on the operation type
2. Implement logic in that module
3. Expose via facade if it's a new public method
4. The facade automatically makes it available as `EmpleadoService.method()`

#### Other Services
- `tareo.service.ts` - Timekeeping operations, employee-DNI matching
- `xlsxProcessor.service.ts` - Intelligent Excel structure detection
- `googleDrive.service.ts` - Google Drive API integration
- `holidays.service.ts` - Holiday calendar management
- `excelGenerator.service.ts` - Excel matrix generation with templates
- `excelUpdateProcessor.service.ts` - Dynamic Excel parsing for updates
- `pagos.service.ts` - Payroll calculation engine
- `pagos-excel.service.ts` - Payroll Excel processing
- `pagos-update.service.ts` - Payroll data updates

### Path Aliases

TypeScript path aliases are configured with `@` prefix:
- `@/config/*` → `src/config/*`
- `@/controllers/*` → `src/controllers/*`
- `@/services/*` → `src/services/*`
- `@/types/*` → `src/types/*`
- etc.

Use these consistently when importing across layers.

## Data Model & Domain Concepts

### Employee (Empleado) Domain

Core employee data with comprehensive relational structure:

- **Employee Types**: OPERATIVO, ADMINISTRATIVO, CESADO (terminated)
  - Determines available fields and business rules
  - Stored in `InformacionLaboral.tipo_empleado_id`

- **Related Entities** (all linked via `empleado_id`):
  - `InformacionLaboral` - Job details, area, location, hire dates, status
  - `Contacto` - Address, phone, emails, emergency contact
  - `Documentacion` - Document tracking with expiration dates
  - `Contrato` - Contract history (up to 17 contracts per employee)
  - `Salario` - Salary history with validity periods
  - `FondosPension` - AFP/SNP pension details
  - `InformacionBancaria` - Bank accounts for payroll and CTS
  - `InformacionHijos` - Children information by age ranges

- **Key Identifier**: DNI (7-8 digits, unique)

### Timekeeping (Tareo) Domain

Monthly attendance tracking integrated with Google Drive:

- **Tareo** - Monthly attendance record by location
  - Links to Google Drive files
  - Tracks processing status (PROCESANDO, COMPLETADO, ERROR)

- **TareoEmpleado** - Individual employee attendance
  - 11 types of day markings (worked, double shift, absences, permissions, medical leave, vacation, etc.)
  - Automatic detection of worked holidays
  - Links to employee via DNI (with optional employee_id)

- **TareoConfiguracion** - Drive folder and file pattern configuration

### Payroll (Pagos) Domain

Monthly payroll calculation and tracking:

- **RemuneracionMensual** - Monthly payroll snapshot
  - Stores calculated values for each employee per month
  - Unique constraint on (dni, mes, anio)
  - Includes all income, deductions, and employer contributions

- **MovimientoPlanilla** - Monthly variable movements per employee
  - Bonuses, extra hours, vacation, deductions, etc.
  - Used as input for payroll calculation

- **PayrollConfig** - Legal rates and configuration
  - SNP/ONP, ESSALUD, AFP rates
  - Validity periods for historical accuracy

- **AfpTasa** - AFP commission rates by provider
  - Historical tracking with validity periods

## Excel Processing Patterns

### Dynamic Structure Detection
Excel files are processed without fixed column positions:

1. **Column Detection**: Scan headers for known aliases
2. **Flexible Mapping**: Support multiple column name variations
3. **Progressive Validation**: Validate row by row with detailed errors
4. **Error Reporting**: Include Excel row numbers in error messages

### Common Excel Services
- `excelGenerator.service.ts` - Generate formatted Excel exports
- `excelUpdateProcessor.service.ts` - Parse Excel for bulk updates
- `excelCreationProcessor.service.ts` - Parse Excel for bulk creation
- `xlsxProcessor.service.ts` - Tareo-specific Excel processing

## Google Drive Integration

Service account authentication with GoogleAuth:
- Permissions: `drive.readonly`, `drive.file`
- Operations: list folders, download files, extract metadata
- Automatic month/year folder navigation
- Multiple date format support in folder names
- Rate limit handling

## Validation Strategy

Three-layer validation approach:

1. **Controller Layer**: HTTP request validation (params, query, body)
2. **Service Layer**: Business logic validation (DNI uniqueness, date ranges, required data)
3. **Database Layer**: Schema constraints (unique, foreign keys, not null)

Use Zod for runtime type validation where needed.

## Error Handling

- Use custom `ApiResponse<T>` and `ApiErrorResponse` types
- Distinguish operational errors (user/business errors) from system errors
- Include detailed context in error logs
- Return appropriate HTTP status codes
- Centralized error handling in `errorHandler` middleware

## Date Handling

- Parse multiple formats: DD/MM/YYYY, MM/DD/YYYY
- Convert based on context (hire dates, birth dates, contracts)
- Validate reasonable date ranges
- Use `Date` objects internally, store as `DateTime` or `Date` in Prisma
- Helper functions in `empleado/helpers.ts` for consistent parsing

## Environment Variables

Required variables (see `.env`):
- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - Server port (default: 3001)
- `FRONTEND_URL` - CORS origin
- `NODE_ENV` - development/production
- Rate limiting, logging, upload paths configured via env vars

## Testing Practices

- Test files use `.test.ts` or `.spec.ts` suffix
- Use Jest with ts-jest
- Tests excluded from compilation (see tsconfig.json)
- Run tests before committing changes

## Important Business Rules

### DNI as Unique Identifier
- Must be unique across all employees
- 7-8 digit validation
- Used for matching in tareo processing

### Employee Types
- OPERATIVO - Operations staff (has children info, specific fields)
- ADMINISTRATIVO - Administrative staff
- CESADO - Terminated employees (has termination date)

### Contract Management
- Up to 17 contracts per employee tracked
- Automatic detection of max contract number
- States: VIGENTE, VENCIDO

### Salary Periods
- Salaries have validity periods (fecha_vigencia_desde/hasta)
- State: VIGENTE for active salary

### Tareo Processing
- Files sourced from Google Drive
- Dynamic Excel structure (no fixed positions)
- Employee-DNI matching with orphan record handling
- Holiday detection by crossing calendar with attendance marks

### Payroll Calculation
**Base Previsional** (critical for accuracy):
```
base_previsional = total_remun - grati - grati_truncas - bonif_grati - bonif_grati_trunca
```

This base is used for:
- AFP/SNP calculations
- ESSALUD employer contribution

See `docs/pagos.md` for detailed payroll calculation rules.

## Documentation

Additional documentation in `docs/`:
- `empleado-servicios.md` - Employee service architecture
- `pagos.md` - Payroll calculation engine technical docs
- `pagos-usage.md` - Payroll usage examples
- `knowledge_backend.md` - Comprehensive system documentation

Refer to these when working on related features.

## API Endpoints

Main endpoint structure:
- `/api/health` - Health checks
- `/api/empleados` - Employee management
- `/api/tareos` - Timekeeping operations
- `/api/pagos` - Payroll processing

See `src/server.ts` for complete endpoint listing with documentation.

## Common Patterns

### Service Method Structure
```typescript
export async function operationName(params: Type): Promise<ApiResponse<ResultType>> {
  // 1. Validate inputs
  // 2. Fetch data from database
  // 3. Apply business logic
  // 4. Save changes if needed
  // 5. Return formatted response
}
```

### Error Response Pattern
```typescript
return {
  success: false,
  message: 'User-friendly error message',
  error: 'Technical error details'
}
```

### Success Response Pattern
```typescript
return {
  success: true,
  data: resultData,
  message: 'Operation completed successfully'
}
```

## Database Operations

- Use Prisma Client for all database operations
- Prefer selective `include` over loading all relations
- Use transactions for multi-step operations
- Leverage Prisma's type safety
- Run migrations in development, deploy in production
- Seed data using `prisma/seed/seed.js`

## Code Style

- TypeScript strict mode enabled
- Use explicit types, avoid `any`
- Prefer async/await over promises
- Use ESLint and Prettier for consistency
- Follow existing patterns in similar modules
- Keep Spanish for user-facing messages and business terms
