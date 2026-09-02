import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const r = await prisma.prestamo.deleteMany({});
  console.log('Préstamos eliminados:', r.count);
}
main().catch(console.error).finally(() => prisma.$disconnect());
