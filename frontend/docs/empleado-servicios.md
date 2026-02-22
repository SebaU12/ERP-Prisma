# Servicios de Empleado (refactor)

## Objetivo
Documentar los nuevos archivos de `empleado` y su uso para saber en cuál trabajar.

## Uso principal (mantener el mismo uso)
Desde cualquier parte del proyecto se sigue usando:
- `EmpleadoService.metodo(...)`

Archivo que mantiene ese contrato:
- `src/services/empleado.service.ts`

## Mapa de archivos y uso

### Entrada pública / contrato
- `src/services/empleado.service.ts`
  - Re-export del facade para mantener `EmpleadoService.<metodo>`.
  - **Solo** expone lo público, no contiene lógica.

- `src/services/empleado/empleado.facade.ts`
  - Mapea todos los métodos públicos y delega a módulos internos.
  - Aquí se agregan métodos nuevos que deban ser públicos.

### Módulos por acción
- `src/services/empleado/matriz.service.ts`
  - Lógica de matriz personal.
  - Métodos: `obtenerMatrizPersonal`, `obtenerMatrizPersonalPorTipo`, `formatearEmpleadoParaMatriz`.
  - **Modificar aquí** si cambia el formato/columnas de la matriz.

- `src/services/empleado/consulta.service.ts`
  - Consultas generales de empleado.
  - Métodos: `obtenerEmpleadoPorId`, `obtenerEmpleadosActivos`, `obtenerEmpleadosPorArea`.
  - **Modificar aquí** si cambian filtros o joins de consultas.

- `src/services/empleado/creacion.service.ts`
  - Creación individual y masiva.
  - Métodos: `crearEmpleado`, `crearEmpleadosMasivamente`.
  - **Modificar aquí** si cambian reglas de creación o validaciones.

- `src/services/empleado/actualizacion.service.ts`
  - Actualización desde Excel y por DNI.
  - Métodos: `actualizarEmpleadosDesdeExcel`, `actualizarEmpleadoPorDni`.
  - **Modificar aquí** si cambian reglas de actualización o mapeo de Excel.

- `src/services/empleado/cese.service.ts`
  - Cese de empleado.
  - Método: `cesarEmpleado`.
  - **Modificar aquí** si cambian reglas de cese o validaciones de fecha.

### Utilidades compartidas
- `src/services/empleado/helpers.ts`
  - Funciones comunes: parsear/convertir/formatear fechas y valores.
  - **Modificar aquí** si cambia formato de fecha o parseo de valores.

- `src/services/empleado/prisma.ts`
  - PrismaClient compartido.
  - **Modificar aquí** solo si cambia la configuración del cliente.

## Cómo agregar un nuevo método
1) Implementar la lógica en el módulo correcto (`matriz`, `consulta`, `creacion`, `actualizacion`, `cese` o uno nuevo).
2) Exponerlo en `src/services/empleado/empleado.facade.ts`.
3) Ya quedará disponible como `EmpleadoService.<metodo>` por el re-export.

## Nota sobre textos en español
Los mensajes y textos en español se mantienen intactos en los módulos.
