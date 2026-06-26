.PHONY: help \
        dev dev-db dev-backend dev-frontend \
        prod-up prod-down prod-build prod-logs prod-restart \
        install install-backend install-frontend \
        engines-download \
        db-setup db-generate db-push db-migrate db-migrate-prod db-seed db-reset db-studio db-init db-import \
        build build-backend build-frontend \
        lint lint-backend lint-frontend \
        logs-backend logs-frontend \
        clean clean-backend clean-frontend

# ─── Colores ─────────────────────────────────────────────────────────────────
CYAN  := \033[0;36m
GREEN := \033[0;32m
RESET := \033[0m

# ─── Prisma engines para NixOS ───────────────────────────────────────────────
# Prisma 6.x no publica binarios linux-nixos; descargamos debian-openssl-3.0.x
# y apuntamos Prisma a ellos para evitar la detección automática de NixOS.
ENGINE_HASH  := 1c57fdcd7e44b29b9313256c76699e91c3ac3c43
ENGINE_BASE  := https://binaries.prisma.sh/all_commits/$(ENGINE_HASH)/debian-openssl-3.0.x
ENGINES_DIR  := $(CURDIR)/backend/.prisma-engines
ENGINE_LIB   := $(ENGINES_DIR)/libquery_engine.so.node
ENGINE_SCHEMA := $(ENGINES_DIR)/schema-engine

NIX_OPENSSL     := $(shell nix-build '<nixpkgs>' -A openssl.out --no-out-link 2>/dev/null)
NIX_OPENSSL_BIN := $(shell nix-build '<nixpkgs>' -A openssl.bin --no-out-link 2>/dev/null)
ifneq ($(NIX_OPENSSL),)
  OPENSSL_LIBS = $(NIX_OPENSSL)/lib
  OPENSSL_BINS = $(NIX_OPENSSL_BIN)/bin
else
  OPENSSL_LIBS =
  OPENSSL_BINS =
endif

ifneq ($(wildcard $(ENGINE_LIB)),)
  PRISMA_ENV = env \
    PRISMA_QUERY_ENGINE_LIBRARY="$(ENGINE_LIB)" \
    PRISMA_SCHEMA_ENGINE_BINARY="$(ENGINE_SCHEMA)" \
    LD_LIBRARY_PATH="$(OPENSSL_LIBS):$$LD_LIBRARY_PATH" \
    PATH="$(OPENSSL_BINS):$$PATH"
else
  PRISMA_ENV = env \
    LD_LIBRARY_PATH="$(OPENSSL_LIBS):$$LD_LIBRARY_PATH" \
    PATH="$(OPENSSL_BINS):$$PATH"
endif

# ─── Default ─────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "$(CYAN)ERP Prisma — Comandos disponibles$(RESET)"
	@echo ""
	@echo "$(GREEN)DEV (DB en Docker, backend y frontend en local)$(RESET)"
	@echo "  make dev              Levanta DB + muestra instrucciones para backend/frontend"
	@echo "  make dev-db           Levanta solo PostgreSQL + pgAdmin en Docker"
	@echo "  make dev-backend      Inicia el backend en modo watch"
	@echo "  make dev-frontend     Inicia el frontend con Turbopack"
	@echo ""
	@echo "$(GREEN)PRODUCCIÓN (stack completo en Docker)$(RESET)"
	@echo "  make prod-up          Levanta todo el stack (DB + backend)"
	@echo "  make prod-down        Detiene y elimina los contenedores"
	@echo "  make prod-build       Reconstruye imágenes y levanta el stack"
	@echo "  make prod-restart     Reinicia el backend (útil tras cambios)"
	@echo "  make prod-logs        Logs en tiempo real de todos los servicios"
	@echo ""
	@echo "$(GREEN)BASE DE DATOS$(RESET)"
	@echo "  make db-setup         db-push + generate + abre Studio (flujo dev completo)"
	@echo "  make db-generate      Regenera Prisma Client"
	@echo "  make db-push          Sincroniza schema sin migración"
	@echo "  make db-migrate       Ejecuta migraciones (dev)"
	@echo "  make db-migrate-prod  Despliega migraciones (producción)"
	@echo "  make db-seed          Carga datos iniciales"
	@echo "  make db-reset         Resetea la base de datos (DESTRUCTIVO)"
	@echo "  make db-studio        Abre Prisma Studio en el navegador"
	@echo "  make db-migrate-periodos  Migra periodos_laborales en empleados existentes"
	@echo ""
	@echo "$(GREEN)NIXOS$(RESET)"
	@echo "  make engines-download Descarga engines Prisma para NixOS (solo primera vez)"
	@echo ""
	@echo "$(GREEN)INSTALACIÓN$(RESET)"
	@echo "  make install          npm install en backend y frontend"
	@echo ""
	@echo "$(GREEN)BUILD$(RESET)"
	@echo "  make build            Compila backend y frontend"
	@echo ""
	@echo "$(GREEN)CALIDAD$(RESET)"
	@echo "  make lint             ESLint en backend y frontend"
	@echo ""
	@echo "$(GREEN)LIMPIEZA$(RESET)"
	@echo "  make clean            Elimina los directorios dist/ de ambos proyectos"
	@echo ""

# ─── DEV ─────────────────────────────────────────────────────────────────────
dev: dev-db
	@echo ""
	@echo "$(CYAN)Base de datos lista. Abre dos terminales adicionales y ejecuta:$(RESET)"
	@echo "  Terminal 2 → make dev-backend"
	@echo "  Terminal 3 → make dev-frontend"
	@echo ""

dev-db:
	@echo "$(CYAN)Levantando PostgreSQL y pgAdmin...$(RESET)"
	docker compose -f docker-compose.dev.yaml up -d
	@echo "$(GREEN)PostgreSQL: localhost:5432 | pgAdmin: http://localhost:8080$(RESET)"

dev-backend:
	@echo "$(CYAN)Iniciando backend en modo watch...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run dev

dev-frontend:
	@echo "$(CYAN)Iniciando frontend con Turbopack...$(RESET)"
	cd frontend && npm run dev

# ─── PRODUCCIÓN ──────────────────────────────────────────────────────────────
prod-up:
	@echo "$(CYAN)Levantando stack de producción...$(RESET)"
	docker compose up -d
	@echo "$(GREEN)Backend: http://localhost:3001 | pgAdmin: http://localhost:8080$(RESET)"

prod-down:
	@echo "$(CYAN)Deteniendo stack de producción...$(RESET)"
	docker compose down

prod-build:
	@echo "$(CYAN)Reconstruyendo imágenes y levantando stack...$(RESET)"
	docker compose up -d --build

prod-restart:
	@echo "$(CYAN)Reiniciando backend...$(RESET)"
	docker compose restart backend

prod-logs:
	docker compose logs -f

# ─── NIXOS: descarga de engines ──────────────────────────────────────────────
engines-download:
	@echo "$(CYAN)Descargando Prisma engines (debian-openssl-3.0.x) para NixOS...$(RESET)"
	@mkdir -p $(ENGINES_DIR)
	curl -fL "$(ENGINE_BASE)/schema-engine.gz"           | gunzip > $(ENGINE_SCHEMA)
	curl -fL "$(ENGINE_BASE)/libquery_engine.so.node.gz" | gunzip > $(ENGINE_LIB)
	@chmod +x $(ENGINE_SCHEMA) $(ENGINE_LIB)
	@echo "$(GREEN)Engines listos en backend/.prisma-engines/$(RESET)"

# Descarga automática si no existen los engines
$(ENGINE_LIB) $(ENGINE_SCHEMA):
	$(MAKE) engines-download

# ─── BASE DE DATOS ────────────────────────────────────────────────────────────
db-setup: $(ENGINE_LIB) db-push db-generate db-studio

db-generate: $(ENGINE_LIB)
	@echo "$(CYAN)Generando Prisma Client...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run db:generate

db-push: $(ENGINE_LIB)
	@echo "$(CYAN)Sincronizando schema con la base de datos...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run db:push

db-migrate: $(ENGINE_LIB)
	@echo "$(CYAN)Ejecutando migraciones (dev)...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run db:migrate

db-migrate-prod: $(ENGINE_LIB)
	@echo "$(CYAN)Desplegando migraciones (producción)...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run db:migrate:prod

db-seed: $(ENGINE_LIB)
	@echo "$(CYAN)Cargando datos iniciales...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run db:seed

db-reset: $(ENGINE_LIB)
	@echo "$(CYAN)Reseteando base de datos...$(RESET)"
	@read -p "¿Seguro? Esto eliminará todos los datos. [y/N] " confirm && [ "$$confirm" = "y" ]
	cd backend && $(PRISMA_ENV) npm run db:reset

db-studio: $(ENGINE_LIB)
	@echo "$(CYAN)Abriendo Prisma Studio...$(RESET)"
	cd backend && $(PRISMA_ENV) npm run db:studio

db-init: $(ENGINE_LIB)
	@echo "$(CYAN)Insertando datos base (tipos, AFP, planilla)...$(RESET)"
	cd backend && $(PRISMA_ENV) node prisma/seed/init-base.js

db-clean-empleados: $(ENGINE_LIB)
	@echo "$(CYAN)Eliminando todos los empleados (y sus datos relacionados)...$(RESET)"
	@read -p "¿Seguro? Esto borra todos los empleados. [y/N] " confirm && [ "$$confirm" = "y" ]
	cd backend && $(PRISMA_ENV) node -e "\
	  const {PrismaClient}=require('@prisma/client');\
	  const p=new PrismaClient({log:['error']});\
	  p.empleado.deleteMany({}).then(r=>console.log('Empleados eliminados:',r.count)).finally(()=>p.\$$disconnect());"
	@echo "$(GREEN)Listo. Ahora ejecuta: make db-import FILE=...$(RESET)"

db-import: $(ENGINE_LIB)
	@test -n "$(FILE)" || (echo "Uso: make db-import FILE=/ruta/al/excel.xlsx" && exit 1)
	@echo "$(CYAN)Importando empleados desde $(FILE)...$(RESET)"
	cd backend && $(PRISMA_ENV) node prisma/seed/import-real-data.js "$(FILE)"

db-migrate-periodos: $(ENGINE_LIB)
	@echo "$(CYAN)Migrando periodos_laborales para empleados existentes...$(RESET)"
	cd backend && $(PRISMA_ENV) node prisma/seed/migrate-periodos-laborales.js

# ─── INSTALACIÓN ─────────────────────────────────────────────────────────────
install: install-backend install-frontend

install-backend:
	@echo "$(CYAN)Instalando dependencias del backend...$(RESET)"
	cd backend && npm install

install-frontend:
	@echo "$(CYAN)Instalando dependencias del frontend...$(RESET)"
	cd frontend && npm install

# ─── BUILD ───────────────────────────────────────────────────────────────────
build: build-backend build-frontend

build-backend:
	@echo "$(CYAN)Compilando backend...$(RESET)"
	cd backend && npm run build

build-frontend:
	@echo "$(CYAN)Compilando frontend...$(RESET)"
	cd frontend && npm run build

# ─── CALIDAD ─────────────────────────────────────────────────────────────────
lint: lint-backend lint-frontend

lint-backend:
	@echo "$(CYAN)Lint backend...$(RESET)"
	cd backend && npm run lint

lint-frontend:
	@echo "$(CYAN)Lint frontend...$(RESET)"
	cd frontend && npm run lint

# ─── LIMPIEZA ─────────────────────────────────────────────────────────────────
clean: clean-backend clean-frontend

clean-backend:
	@echo "$(CYAN)Limpiando dist/ del backend...$(RESET)"
	cd backend && npm run clean

clean-frontend:
	@echo "$(CYAN)Limpiando .next/ del frontend...$(RESET)"
	rm -rf frontend/.next
