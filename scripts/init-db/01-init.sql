-- Script de inicialización para PostgreSQL
-- Sistema ERP - Tecnologías Ecológicas Prisma SAC

-- Crear la base de datos si no existe (esto normalmente ya está en docker-compose)
-- CREATE DATABASE erp_prisma_db;

-- Configurar la zona horaria
SET TIME ZONE 'UTC';

-- Configurar el encoding
SET client_encoding = 'UTF8';

-- Configurar el locale para ordenamiento
SET lc_collate = 'es_PE.UTF-8';
SET lc_ctype = 'es_PE.UTF-8';

-- Habilitar extensiones útiles para PostgreSQL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Configurar algunos parámetros de la base de datos para optimización
ALTER DATABASE erp_prisma_db SET timezone TO 'UTC';

-- Crear usuarios adicionales si es necesario (opcional)
-- CREATE ROLE erp_readonly WITH LOGIN PASSWORD 'readonly_password';
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO erp_readonly;

-- Configurar políticas de backup automático (esto se configura a nivel de servidor)
-- COMMENT ON DATABASE erp_prisma_db IS 'Base de datos del Sistema ERP - RRHH';

-- Configurar logging para auditoría (opcional)
-- ALTER DATABASE erp_prisma_db SET log_statement = 'mod';

COMMENT ON SCHEMA public IS 'Schema principal del Sistema ERP de Recursos Humanos';

-- Mensaje de confirmación
DO $$
BEGIN
    RAISE NOTICE '✅ Base de datos inicializada correctamente para ERP Prisma SAC';
    RAISE NOTICE '📊 Configuración: UTF-8, UTC, Extensiones habilitadas';
    RAISE NOTICE '🔗 Listo para ejecutar migraciones de Prisma';
END $$;
