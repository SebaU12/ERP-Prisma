import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('Insertando roles y usuario admin...');

  const rolAdmin = await prisma.rol.upsert({
    where: { nombre: 'ADMIN' },
    update: {},
    create: { nombre: 'ADMIN', descripcion: 'Administrador con acceso total al sistema' },
  });

  const rolRrhh = await prisma.rol.upsert({
    where: { nombre: 'RRHH' },
    update: {},
    create: { nombre: 'RRHH', descripcion: 'Acceso exclusivo al módulo de Recursos Humanos' },
  });

  console.log(`  [OK] Rol ADMIN (id: ${rolAdmin.id})`);
  console.log(`  [OK] Rol RRHH  (id: ${rolRrhh.id})`);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@prisma.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin1234!';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.usuario.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      nombre: 'Administrador',
      email: adminEmail,
      password_hash: passwordHash,
      rol_id: rolAdmin.id,
    },
  });

  console.log(`  [OK] Usuario admin: ${admin.email}`);
  console.log(`       Contraseña:    ${adminPassword}`);
  console.log('\nRoles y usuario admin listos.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
