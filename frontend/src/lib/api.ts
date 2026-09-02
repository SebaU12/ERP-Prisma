// Re-export centralizado — los módulos viven en src/lib/api/
// Mantiene backward compatibility con imports existentes (@/lib/api)
export { default as apiClient } from './api/client'
export * from './api/rrhh'
