#!/bin/sh
set -e

echo "Esperando a que PostgreSQL este listo..."
until node -e "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.\$connect().then(() => { console.log('Conectado'); process.exit(0); }).catch(() => process.exit(1));" 2>/dev/null; do
  echo "PostgreSQL no esta listo, esperando..."
  sleep 2
done

echo "PostgreSQL esta listo!"

echo "Ejecutando migraciones de Prisma..."
npx prisma migrate deploy

echo "Generando cliente de Prisma..."
npx prisma generate

echo "Iniciando aplicacion..."
exec "$@"
