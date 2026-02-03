# Backend Knowledge – ERP Human Resources System

## General Architecture

Node.js/TypeScript backend with Express that manages the Human Resources module for Tecnologías Ecológicas Prisma SAC. It implements an MVC architecture with clear separation between controllers, services, and data access using Prisma ORM with PostgreSQL.

## Technology Stack

* **Runtime**: Node.js with TypeScript (ES2022, CommonJS)
* **Framework**: Express with security middleware (helmet, cors, rate limiting)
* **ORM**: Prisma Client for PostgreSQL
* **Excel Processing**: xlsx, ExcelJS
* **Integration**: Google Drive API
* **Containerization**: Docker with multi-stage builds

## Layered Structure

### Controllers

Handle HTTP requests and basic validations:

* `empleado.controller.ts`: Employee CRUD, bulk Excel import/export, update and creation operations
* `tareo.controller.ts`: Timekeeping configuration management, file processing from Drive, automatic detection
* `health.controller.ts`: Diagnostic and system health endpoints

### Services

Business logic and complex processing:

**Employee Services**:

* `empleado.service.ts`: CRUD operations, custom matrix formatting, change detection, business validations
* `excelGenerator.service.ts`: Generation of Excel matrices (operational/administrative/terminated) with specific formatting and templates
* `excelUpdateProcessor.service.ts`: Excel parser for bulk updates, dynamic structure detection
* `excelCreationProcessor.service.ts`: Excel parser for bulk creations with duplicate validation

**Timekeeping Services**:

* `tareo.service.ts`: Attendance record processing, employee–DNI matching, location management
* `xlsxProcessor.service.ts`: Intelligent detection of Excel file structure, attendance data extraction
* `googleDrive.service.ts`: Full Drive API integration, month/year folder navigation, file downloads
* `holidays.service.ts`: National holiday management, automatic detection in attendance files

### Utils

* `tareoUtils.ts`: Folder name parsing (multiple date formats), month/year validation, temporal sorting

## Core Data Model

### Employees

Complete relational structure:

* **Employee**: Basic personal data (unique DNI, names, date of birth)
* **LaborInformation**: Position, area, location, shift, hire dates, employee type (OPERATIONAL / ADMINISTRATIVE / TERMINATED)
* **Contact**: Address, phone numbers, emails, emergency contact
* **Documentation**: Tracking of required documents with issue/expiration dates
* **Contracts**: Full history (up to 17 contracts), types, validity periods
* **Salaries**: Base salary, allowances, deductions, validity periods
* **PensionFunds**: AFP/SNP, CUSPP, commissions, investment funds
* **BankingInformation**: Payroll and CTS accounts with CCI
* **ChildrenInformation**: Distribution by age ranges

### Timekeeping (Attendance)

* **Tareo**: Monthly record by location with processing status
* **TareoEmployee**: Individual attendance with 11 types of marks (worked, double shift, absences, permissions, etc.), automatic detection of worked holidays
* **TareoConfiguration**: Drive folder configuration and file patterns

## Key Features

### Employee Management

1. **Personnel Matrix**: Fully customized export by employee type with dynamic contract columns
2. **Bulk Import**: Update/creation from Excel with automatic structure detection, DNI validation, field-by-field change tracking
3. **Individual Operations**: Creation, selective update, termination process with employee type change

### Timekeeping System

1. **Drive Integration**: Automatic navigation of month/year folders, detection of multiple format patterns
2. **Intelligent Processing**: Variable Excel structure detection, automatic column mapping, attendance mark extraction
3. **Holidays**: Automatic lookup from JSON file, detection of employees who worked on holidays
4. **Matching**: Employee–DNI association with handling of orphan records

## Design Patterns

### Layered Validation

* Controller: Request validation (params, query, body)
* Service: Business logic validation (unique DNI, date formats)
* Prisma: Database constraints (unique, foreign keys, not null)

### Excel Processing

* Dynamic structure detection (no fixed positions)
* Flexible column mapping with multiple aliases
* Progressive validation with detailed error reporting (Excel row included)

### Error Handling

* Operational errors vs system errors
* Unified response with `ApiResponse<T>` and `ApiErrorResponse`
* Detailed logging with full context

### Dates

* Multiple parsing formats: DD/MM/YYYY, MM/DD/YYYY
* Automatic conversion based on context (hire date, birth date, contracts)
* Reasonable range validation

## External Integrations

### Google Drive API

* Service Account authentication with GoogleAuth
* Permissions: drive.readonly, drive.file
* Operations: list folders, download files, metadata extraction
* Rate limit and API error handling

### Prisma ORM

* Automatic migrations on Docker startup
* Seeds for base data (employee types, initial configuration)
* Optimized queries with selective includes
* Implicit transactions in complex operations

## Configuration and Deployment

### Environment Variables

Defined in `.env`:

* DATABASE_URL: PostgreSQL connection
* CORS, rate limiting, logging configuration
* Upload paths and credentials

### Docker

* Multi-stage build: dependencies → build → runtime
* Health checks for orchestration
* Auto-migration in entrypoint
* Volume persistence for uploads

## Main Endpoints

### Employees

* `GET /api/empleados/matriz-personal?tipo={TIPO}`: Get filtered matrix
* `GET /api/empleados/matriz-personal/excel?tipo={TIPO}`: Download Excel
* `PUT /api/empleados/matriz-personal/actualizar`: Upload Excel for bulk update
* `POST /api/empleados/matriz-personal/crear`: Upload Excel for bulk creation
* `POST /api/empleados/empleado`: Create individual employee
* `PUT /api/empleados/empleado/:dni`: Update individual employee
* `POST /api/empleados/empleado/:dni/cesar`: Terminate employee

### Timekeeping

* `GET /api/tareos/drive/detectar-archivos`: List available month folders
* `POST /api/tareos/procesar-archivo/:drive_id`: Process specific file
* `GET /api/tareos/ubicaciones`: Locations with records

## Important Considerations

1. **DNI as Identifier**: Unique in the system, 7–8 digit validation
2. **Employee Types**: Determine data structure (operational employees have children, terminated employees have termination date)
3. **Dynamic Contracts**: Up to 17 contracts per employee, automatic max detection
4. **Variable Excel Structure**: No fixed positions, everything based on column name detection
5. **Worked Holidays**: Automatic detection by crossing calendar with marks “1” or “2”
6. **Backward Compatibility**: System allows incomplete data, creating structures with defaults

## State Management

* **Employees**: ACTIVE / TERMINATED in LaborInformation
* **Contracts**: ACTIVE / EXPIRED
* **Salaries**: ACTIVE with date ranges
* **Timekeeping**: PROCESSING / COMPLETED / ERROR with detailed message
