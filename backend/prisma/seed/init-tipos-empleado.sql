-- Seed básico: tipos de empleado requeridos por la aplicación
INSERT INTO tipos_empleado (nombre, descripcion, activo, created_at, updated_at)
VALUES
  ('OPERATIVO',      'Empleado operativo de campo',   true, NOW(), NOW()),
  ('ADMINISTRATIVO', 'Empleado administrativo',        true, NOW(), NOW()),
  ('CESADO',         'Empleado cesado / inactivo',     true, NOW(), NOW())
ON CONFLICT (nombre) DO NOTHING;
