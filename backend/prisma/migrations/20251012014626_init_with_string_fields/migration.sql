-- CreateTable
CREATE TABLE "public"."empleados" (
    "id" SERIAL NOT NULL,
    "dni" VARCHAR(8) NOT NULL,
    "apellido_paterno" VARCHAR(50) NOT NULL,
    "apellido_materno" VARCHAR(50) NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "fecha_nacimiento" DATE NOT NULL,
    "sexo" CHAR(1),
    "nacionalidad" VARCHAR(30),
    "estado_civil" VARCHAR(20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "empleados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."informacion_laboral" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "cargo_ocupacion" VARCHAR(100) NOT NULL,
    "area" VARCHAR(50) NOT NULL,
    "ubicacion" VARCHAR(100) NOT NULL,
    "turno" VARCHAR(50),
    "fecha_ingreso" DATE NOT NULL,
    "fecha_ingreso_planilla" DATE,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'ACTIVO',
    "cargo_politica_salarial" VARCHAR(200),
    "fecha_ceses" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "informacion_laboral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."contratos" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "numero_contrato" INTEGER NOT NULL,
    "tipo_contrato" VARCHAR(50) NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_vencimiento" DATE,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'VIGENTE',
    "observaciones" TEXT,
    "motivo_renovacion" VARCHAR(100),
    "salario_contrato" DECIMAL(10,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" INTEGER,

    CONSTRAINT "contratos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."documentacion" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "f16_ficha_registral" VARCHAR(100),
    "decl_jurada_domicilio" VARCHAR(100),
    "copia_dni" VARCHAR(100),
    "copia_brevete" VARCHAR(100),
    "fecha_vencimiento_brevete" DATE,
    "carnet_sanidad" VARCHAR(100),
    "ante_policiales_fecha_emision" DATE,
    "ante_penales_fecha_emision" DATE,
    "ante_judiciales_fecha_emision" DATE,
    "curriculum_vitae" VARCHAR(100),
    "alta_sunat" VARCHAR(100),
    "dni_hijos" VARCHAR(100),
    "certificados" VARCHAR(100),
    "anexo_ii_contrato" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documentacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."contacto" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "direccion" TEXT NOT NULL,
    "telefono_movil" VARCHAR(15),
    "telefono_fijo" VARCHAR(15),
    "email_personal" VARCHAR(100),
    "email_corporativo" VARCHAR(100),
    "contacto_emergencia_nombre" VARCHAR(100),
    "contacto_emergencia_telefono" VARCHAR(15),
    "contacto_emergencia_relacion" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contacto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."fondos_pension" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "tipo_pension" VARCHAR(10) NOT NULL,
    "afp_nombre" VARCHAR(50),
    "numero_cuspp" VARCHAR(12),
    "fecha_afiliacion" DATE,
    "comision_porcentaje" DECIMAL(5,4),
    "seguro_porcentaje" DECIMAL(5,4),
    "fondo_tipo" VARCHAR(10),
    "aporte_voluntario" DECIMAL(10,2) DEFAULT 0,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'ACTIVO',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fondos_pension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."salarios" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "sueldo_basico" DECIMAL(10,2) NOT NULL,
    "asignacion_familiar" DECIMAL(10,2) DEFAULT 0,
    "bonificacion_especial" DECIMAL(10,2) DEFAULT 0,
    "horas_extra_autorizadas" INTEGER DEFAULT 0,
    "tarifa_hora_extra" DECIMAL(8,2),
    "bonificacion_movilidad" DECIMAL(8,2) DEFAULT 0,
    "bonificacion_alimentacion" DECIMAL(8,2) DEFAULT 0,
    "otros_ingresos" DECIMAL(10,2) DEFAULT 0,
    "descuento_tardanzas" DECIMAL(8,2) DEFAULT 0,
    "descuento_faltas" DECIMAL(8,2) DEFAULT 0,
    "prestamos_empresa" DECIMAL(10,2) DEFAULT 0,
    "otros_descuentos" DECIMAL(10,2) DEFAULT 0,
    "fecha_vigencia_desde" DATE NOT NULL,
    "fecha_vigencia_hasta" DATE,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'VIGENTE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "salarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."informacion_hijos" (
    "id" SERIAL NOT NULL,
    "empleado_id" INTEGER NOT NULL,
    "rango_0_3" INTEGER NOT NULL DEFAULT 0,
    "rango_3_6" INTEGER NOT NULL DEFAULT 0,
    "rango_6_9" INTEGER NOT NULL DEFAULT 0,
    "rango_9_12" INTEGER NOT NULL DEFAULT 0,
    "total_hijos" INTEGER NOT NULL DEFAULT 0,
    "fecha_actualizacion" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observaciones" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "informacion_hijos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tareo_configuracion" (
    "id" SERIAL NOT NULL,
    "drive_folder_id" VARCHAR(100) NOT NULL,
    "patron_archivo" VARCHAR(200) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tareo_configuracion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tareos" (
    "id" SERIAL NOT NULL,
    "mes_anio" VARCHAR(7) NOT NULL,
    "ubicacion" VARCHAR(100) NOT NULL,
    "turno" VARCHAR(20),
    "nombre_archivo" VARCHAR(200) NOT NULL,
    "archivo_drive_url" TEXT,
    "archivo_drive_id" VARCHAR(100),
    "total_empleados" INTEGER NOT NULL DEFAULT 0,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'PROCESANDO',
    "error_mensaje" TEXT,
    "fecha_procesamiento" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tareos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tareo_empleados" (
    "id" SERIAL NOT NULL,
    "tareo_id" INTEGER NOT NULL,
    "empleado_id" INTEGER,
    "dni" VARCHAR(8) NOT NULL,
    "zona" VARCHAR(100),
    "placa" VARCHAR(20),
    "cut" VARCHAR(50),
    "tipo_unidad" VARCHAR(100),
    "vueltas" INTEGER NOT NULL DEFAULT 0,
    "dias_trabajados" INTEGER NOT NULL DEFAULT 0,
    "dias_doble_turno" INTEGER NOT NULL DEFAULT 0,
    "dias_faltas" INTEGER NOT NULL DEFAULT 0,
    "dias_permisos" INTEGER NOT NULL DEFAULT 0,
    "dias_descanso_medico" INTEGER NOT NULL DEFAULT 0,
    "dias_descanso_laboral" INTEGER NOT NULL DEFAULT 0,
    "dias_vacaciones" INTEGER NOT NULL DEFAULT 0,
    "dias_cesado" INTEGER NOT NULL DEFAULT 0,
    "dias_licencia_paternidad" INTEGER NOT NULL DEFAULT 0,
    "dias_licencia_sin_goce" INTEGER NOT NULL DEFAULT 0,
    "dias_suspension" INTEGER NOT NULL DEFAULT 0,
    "feriados_trabajados" INTEGER NOT NULL DEFAULT 0,
    "observaciones" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tareo_empleados_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "empleados_dni_key" ON "public"."empleados"("dni");

-- CreateIndex
CREATE INDEX "idx_empleados_apellidos" ON "public"."empleados"("apellido_paterno", "apellido_materno");

-- CreateIndex
CREATE INDEX "idx_empleados_nombre_completo" ON "public"."empleados"("apellido_paterno", "apellido_materno", "nombres");

-- CreateIndex
CREATE UNIQUE INDEX "informacion_laboral_empleado_id_key" ON "public"."informacion_laboral"("empleado_id");

-- CreateIndex
CREATE INDEX "idx_info_laboral_area" ON "public"."informacion_laboral"("area");

-- CreateIndex
CREATE INDEX "idx_info_laboral_estado" ON "public"."informacion_laboral"("estado");

-- CreateIndex
CREATE INDEX "idx_empleados_activos" ON "public"."informacion_laboral"("empleado_id", "area");

-- CreateIndex
CREATE INDEX "idx_info_laboral_ceses" ON "public"."informacion_laboral"("fecha_ceses");

-- CreateIndex
CREATE INDEX "idx_contratos_empleado_numero" ON "public"."contratos"("empleado_id", "numero_contrato" DESC);

-- CreateIndex
CREATE INDEX "idx_contratos_vigencia" ON "public"."contratos"("fecha_vencimiento", "estado");

-- CreateIndex
CREATE INDEX "idx_contratos_activos" ON "public"."contratos"("empleado_id", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "contratos_empleado_id_numero_contrato_key" ON "public"."contratos"("empleado_id", "numero_contrato");

-- CreateIndex
CREATE UNIQUE INDEX "documentacion_empleado_id_key" ON "public"."documentacion"("empleado_id");

-- CreateIndex
CREATE INDEX "idx_documentacion_brevete_venc" ON "public"."documentacion"("fecha_vencimiento_brevete");

-- CreateIndex
CREATE UNIQUE INDEX "contacto_empleado_id_key" ON "public"."contacto"("empleado_id");

-- CreateIndex
CREATE INDEX "idx_contacto_email" ON "public"."contacto"("email_corporativo");

-- CreateIndex
CREATE UNIQUE INDEX "fondos_pension_empleado_id_key" ON "public"."fondos_pension"("empleado_id");

-- CreateIndex
CREATE INDEX "idx_fondos_afp" ON "public"."fondos_pension"("afp_nombre");

-- CreateIndex
CREATE INDEX "idx_fondos_cuspp" ON "public"."fondos_pension"("numero_cuspp");

-- CreateIndex
CREATE INDEX "idx_salarios_empleado" ON "public"."salarios"("empleado_id", "fecha_vigencia_desde");

-- CreateIndex
CREATE INDEX "idx_salarios_vigencia" ON "public"."salarios"("fecha_vigencia_desde", "fecha_vigencia_hasta", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "informacion_hijos_empleado_id_key" ON "public"."informacion_hijos"("empleado_id");

-- CreateIndex
CREATE INDEX "idx_hijos_total" ON "public"."informacion_hijos"("total_hijos");

-- CreateIndex
CREATE INDEX "idx_tareos_mes_ubicacion" ON "public"."tareos"("mes_anio", "ubicacion");

-- CreateIndex
CREATE INDEX "idx_tareos_estado" ON "public"."tareos"("estado");

-- CreateIndex
CREATE INDEX "idx_tareo_empleados_tareo" ON "public"."tareo_empleados"("tareo_id");

-- CreateIndex
CREATE INDEX "idx_tareo_empleados_dni" ON "public"."tareo_empleados"("dni");

-- CreateIndex
CREATE INDEX "idx_tareo_empleados_empleado" ON "public"."tareo_empleados"("empleado_id");

-- AddForeignKey
ALTER TABLE "public"."informacion_laboral" ADD CONSTRAINT "informacion_laboral_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."contratos" ADD CONSTRAINT "contratos_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documentacion" ADD CONSTRAINT "documentacion_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."contacto" ADD CONSTRAINT "contacto_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fondos_pension" ADD CONSTRAINT "fondos_pension_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."salarios" ADD CONSTRAINT "salarios_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."informacion_hijos" ADD CONSTRAINT "informacion_hijos_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tareo_empleados" ADD CONSTRAINT "tareo_empleados_tareo_id_fkey" FOREIGN KEY ("tareo_id") REFERENCES "public"."tareos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tareo_empleados" ADD CONSTRAINT "tareo_empleados_empleado_id_fkey" FOREIGN KEY ("empleado_id") REFERENCES "public"."empleados"("id") ON DELETE SET NULL ON UPDATE CASCADE;
