// Seed: roles ADMIN y RRHH + usuario admin inicial
// Ejecutar: node prisma/seed/seed-auth.js
// Password por defecto: Admin2024! (cambiar tras primer login)

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
  console.log('Insertando roles...');

  const rolAdmin = await prisma.rol.upsert({
    where: { nombre: 'ADMIN' },
    update: {},
    create: {
      nombre: 'ADMIN',
      descripcion: 'Acceso completo a todos los módulos y gestión de usuarios',
    },
  });

  const rolRrhh = await prisma.rol.upsert({
    where: { nombre: 'RRHH' },
    update: {},
    create: {
      nombre: 'RRHH',
      descripcion: 'Acceso al módulo de Recursos Humanos',
    },
  });

  console.log(`  [OK] Rol ADMIN (id=${rolAdmin.id})`);
  console.log(`  [OK] Rol RRHH  (id=${rolRrhh.id})`);

  console.log('Insertando usuario admin inicial...');

  const passwordHash = await bcrypt.hash('Admin2024!', 12);

  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@prisma.pe' },
    update: {},
    create: {
      nombre: 'Administrador',
      email: 'admin@prisma.pe',
      password_hash: passwordHash,
      activo: true,
      rol_id: rolAdmin.id,
    },
  });

  console.log(`  [OK] Usuario admin (id=${admin.id}, email=${admin.email})`);
  console.log('');
  console.log('  Credenciales iniciales:');
  console.log('    Email:    admin@prisma.pe');
  console.log('    Password: Admin2024!');
  console.log('');
  console.log('  IMPORTANTE: Cambia el password tras el primer login.');
}

main()
  .catch((e) => {
    console.error('Error en seed-auth:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
