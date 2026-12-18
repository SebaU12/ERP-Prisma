#!/bin/sh
set -e
echo "Esperando a que PostgreSQL este listo..."
until node -e "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); prisma.\$connect().then(() => { console.log('Conectado'); process.exit(0); }).catch(() => process.exit(1));" 2>/dev/null; do
  echo "PostgreSQL no esta listo, esperando..."
  sleep 2
done

echo "PostgreSQL esta listo!"

echo "Sincronizando schema con la base de datos..."
npx prisma db push --accept-data-loss

echo "Iniciando aplicacion..."
exec "$@"
