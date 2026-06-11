import { PrismaClient, Prisma } from '@prisma/client';
import type { AfpTasaResponse, AfpTasaActualizar, ResultadoActualizacionAfpTasas } from '../types/pagos.types';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

const AFP_NOMBRES = ['HABITAT', 'INTEGRA', 'PROFUTURO', 'PRIMA'] as const;

export class AfpTasasService {
  static async obtenerTasasPorMes(mes: number, anio: number): Promise<AfpTasaResponse[]> {
    const fecha = new Date(anio, mes - 1, 1); // Primer día del mes

    const tasas = await prisma.afpTasa.findMany({
      where: {
        vigencia_desde: { lte: fecha },
        OR: [{ vigencia_hasta: null }, { vigencia_hasta: { gte: fecha } }],
      },
      orderBy: [{ afp_nombre: 'asc' }, { vigencia_desde: 'desc' }],
    });

    // Deduplicar: quedarse solo con la más reciente por AFP
    const porAfp = new Map<string, typeof tasas[number]>();
    for (const tasa of tasas) {
      if (!porAfp.has(tasa.afp_nombre)) {
        porAfp.set(tasa.afp_nombre, tasa);
      }
    }

    return Array.from(porAfp.values()).map((t) => ({
      id: t.id,
      afp_nombre: t.afp_nombre,
      fp: Number(t.fp),
      seguro: Number(t.seguro),
      comision_ra: Number(t.comision_ra),
      comision_mixta: Number(t.comision_mixta),
      vigencia_desde: t.vigencia_desde,
      vigencia_hasta: t.vigencia_hasta,
    }));
  }

  static async actualizarTasasPorMes(
    mes: number,
    anio: number,
    tasas: AfpTasaActualizar[]
  ): Promise<ResultadoActualizacionAfpTasas> {
    const fechaInicio = new Date(anio, mes - 1, 1);   // 1° del mes indicado
    const fechaCierre = new Date(anio, mes - 1, 0);   // Último día del mes anterior

    const actualizados: string[] = [];
    const creados: string[] = [];

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      for (const nuevaTasa of tasas) {
        const afpNombre = nuevaTasa.afp_nombre.toUpperCase();

        if (!AFP_NOMBRES.includes(afpNombre as typeof AFP_NOMBRES[number])) {
          throw new Error(`AFP no reconocida: ${nuevaTasa.afp_nombre}. Valores válidos: ${AFP_NOMBRES.join(', ')}`);
        }

        // Buscar el registro vigente para este AFP en el mes indicado
        const vigente = await tx.afpTasa.findFirst({
          where: {
            afp_nombre: afpNombre,
            vigencia_desde: { lte: fechaInicio },
            OR: [{ vigencia_hasta: null }, { vigencia_hasta: { gte: fechaInicio } }],
          },
          orderBy: { vigencia_desde: 'desc' },
        });

        if (vigente) {
          const mismoDiaInicio =
            vigente.vigencia_desde.getFullYear() === fechaInicio.getFullYear() &&
            vigente.vigencia_desde.getMonth() === fechaInicio.getMonth() &&
            vigente.vigencia_desde.getDate() === fechaInicio.getDate();

          if (mismoDiaInicio) {
            // Ya existe un registro que inicia exactamente en este mes → actualizar en sitio
            await tx.afpTasa.update({
              where: { id: vigente.id },
              data: {
                fp: nuevaTasa.fp,
                seguro: nuevaTasa.seguro,
                comision_ra: nuevaTasa.comision_ra,
                comision_mixta: nuevaTasa.comision_mixta,
              },
            });
            actualizados.push(afpNombre);
          } else {
            // Cerrar el registro actual al fin del mes anterior y crear uno nuevo
            await tx.afpTasa.update({
              where: { id: vigente.id },
              data: { vigencia_hasta: fechaCierre },
            });
            await tx.afpTasa.create({
              data: {
                afp_nombre: afpNombre,
                fp: nuevaTasa.fp,
                seguro: nuevaTasa.seguro,
                comision_ra: nuevaTasa.comision_ra,
                comision_mixta: nuevaTasa.comision_mixta,
                vigencia_desde: fechaInicio,
                vigencia_hasta: null,
              },
            });
            creados.push(afpNombre);
          }
        } else {
          // No existe ningún registro vigente → crear desde cero
          await tx.afpTasa.create({
            data: {
              afp_nombre: afpNombre,
              fp: nuevaTasa.fp,
              seguro: nuevaTasa.seguro,
              comision_ra: nuevaTasa.comision_ra,
              comision_mixta: nuevaTasa.comision_mixta,
              vigencia_desde: fechaInicio,
              vigencia_hasta: null,
            },
          });
          creados.push(afpNombre);
        }
      }
    });

    return {
      mes,
      anio,
      actualizados,
      creados,
      mensaje: `Tasas AFP actualizadas para ${mes}/${anio}. Actualizados: [${actualizados.join(', ')}]. Creados: [${creados.join(', ')}].`,
    };
  }
}
