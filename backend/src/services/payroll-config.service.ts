import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export interface TasasLegales {
  snp_onp: number;
  essalud: number;
  bonificacion_gratificacion: number;
  [key: string]: number; // required for Prisma JSON compatibility
}

const DEFAULTS: TasasLegales = {
  snp_onp: 0.13,
  essalud: 0.09,
  bonificacion_gratificacion: 0.09,
};

function parseTasas(raw: Prisma.JsonValue): TasasLegales {
  const t = (raw ?? {}) as Record<string, unknown>;
  return {
    snp_onp: typeof t.snp_onp === 'number' ? t.snp_onp : DEFAULTS.snp_onp,
    essalud: typeof t.essalud === 'number' ? t.essalud : DEFAULTS.essalud,
    bonificacion_gratificacion:
      typeof t.bonificacion_gratificacion === 'number'
        ? t.bonificacion_gratificacion
        : DEFAULTS.bonificacion_gratificacion,
  };
}

export class PayrollConfigService {
  static async obtenerPorMes(mes: number, anio: number): Promise<TasasLegales> {
    const fecha = new Date(anio, mes - 1, 1);

    const config = await prisma.payrollConfig.findFirst({
      where: {
        vigente_desde: { lte: fecha },
        OR: [{ vigente_hasta: null }, { vigente_hasta: { gte: fecha } }],
      },
      orderBy: { vigente_desde: 'desc' },
    });

    return config ? parseTasas(config.tasas_legales) : { ...DEFAULTS };
  }

  static async actualizarPorMes(
    mes: number,
    anio: number,
    tasas: Partial<TasasLegales>
  ): Promise<{ mensaje: string }> {
    const fechaInicio = new Date(anio, mes - 1, 1);
    const fechaCierre = new Date(anio, mes - 1, 0); // último día del mes anterior

    const vigente = await prisma.payrollConfig.findFirst({
      where: {
        vigente_desde: { lte: fechaInicio },
        OR: [{ vigente_hasta: null }, { vigente_hasta: { gte: fechaInicio } }],
      },
      orderBy: { vigente_desde: 'desc' },
    });

    const base = vigente ? parseTasas(vigente.tasas_legales) : { ...DEFAULTS };
    const nuevasTasas: TasasLegales = {
      snp_onp: tasas.snp_onp ?? base.snp_onp,
      essalud: tasas.essalud ?? base.essalud,
      bonificacion_gratificacion: tasas.bonificacion_gratificacion ?? base.bonificacion_gratificacion,
    };

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      if (vigente) {
        const mismoDia =
          vigente.vigente_desde.getFullYear() === fechaInicio.getFullYear() &&
          vigente.vigente_desde.getMonth() === fechaInicio.getMonth() &&
          vigente.vigente_desde.getDate() === fechaInicio.getDate();

        if (mismoDia) {
          await tx.payrollConfig.update({
            where: { id: vigente.id },
            data: { tasas_legales: nuevasTasas },
          });
        } else {
          await tx.payrollConfig.update({
            where: { id: vigente.id },
            data: { vigente_hasta: fechaCierre },
          });
          await tx.payrollConfig.create({
            data: {
              nombre: `Config ${mes}/${anio}`,
              tasas_legales: nuevasTasas,
              vigente_desde: fechaInicio,
              vigente_hasta: null,
            },
          });
        }
      } else {
        await tx.payrollConfig.create({
          data: {
            nombre: `Config ${mes}/${anio}`,
            tasas_legales: nuevasTasas,
            vigente_desde: fechaInicio,
            vigente_hasta: null,
          },
        });
      }
    });

    return {
      mensaje: `Tasas legales actualizadas para ${mes}/${anio}: SNP/ONP=${(nuevasTasas.snp_onp * 100).toFixed(2)}%, ESSALUD=${(nuevasTasas.essalud * 100).toFixed(2)}%`,
    };
  }
}
