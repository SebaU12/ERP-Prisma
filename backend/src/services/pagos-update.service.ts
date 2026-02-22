import { PrismaClient } from '@prisma/client';
import type { PlanillaExcelActualizacion, ResultadoActualizacionPlanilla } from '../types/pagos.types';
import { PagosService } from './pagos.service';

const prisma = new PrismaClient();

/**
 * Helper function to remove undefined values from an object
 * This is necessary because exactOptionalPropertyTypes: true doesn't allow explicit undefined
 */
function removeUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => value !== undefined)
  ) as Partial<T>;
}

export class PagosUpdateService {
  
  static async actualizarDesdePlanilla(
    registros: PlanillaExcelActualizacion[]
  ): Promise<ResultadoActualizacionPlanilla> {
    const errores: string[] = [];
    const advertencias: string[] = [];
    let actualizados = 0;

    if (registros.length === 0) {
      return {
        success: false,
        mes: 0,
        anio: 0,
        total_filas: 0,
        actualizados: 0,
        errores: ['No hay registros para actualizar'],
        advertencias: []
      };
    }

    const mes = registros[0]!.mes;
    const anio = registros[0]!.anio;

    try {
      for (const registro of registros) {
        try {
          const empleado = await prisma.empleado.findUnique({
            where: { dni: registro.dni }
          });

          if (!empleado) {
            errores.push(`DNI ${registro.dni}: Empleado no encontrado en base de datos`);
            continue;
          }

          const movimientoExistente = await prisma.movimientoPlanilla.findUnique({
            where: {
              empleado_id_mes_anio: {
                empleado_id: empleado.id,
                mes: registro.mes,
                anio: registro.anio
              }
            }
          });

          const dataMovimiento = {
            feriados: registro.campos_actualizables.feriados,
            horas_extras: registro.campos_actualizables.horas_extras,
            grati: registro.campos_actualizables.gratificacion,
            grati_truncas: registro.campos_actualizables.gratificacion_trunca,
            vacac: registro.campos_actualizables.vacaciones,
            vacac_truncas: registro.campos_actualizables.vacaciones_truncas,
            quinta_categoria: registro.campos_actualizables.quinta_categoria,
            dscto_judicial: registro.campos_actualizables.descuento_judicial,
            descto_inasist: registro.campos_actualizables.descuento_inasistencias,
            prestamos: registro.campos_actualizables.prestamos,
            tardanzas: registro.campos_actualizables.tardanzas
          };

          if (movimientoExistente) {
            await prisma.movimientoPlanilla.update({
              where: {
                empleado_id_mes_anio: {
                  empleado_id: empleado.id,
                  mes: registro.mes,
                  anio: registro.anio
                }
              },
              data: removeUndefined(dataMovimiento)
            });
          } else {
            await prisma.movimientoPlanilla.create({
              data: {
                empleado_id: empleado.id,
                mes: registro.mes,
                anio: registro.anio,
                ...removeUndefined(dataMovimiento)
              }
            });
          }

          actualizados++;
        } catch (error) {
          errores.push(`DNI ${registro.dni}: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
      }

      await PagosService.generarRemuneracionMensual({ mes, anio });

      return {
        success: actualizados > 0,
        mes,
        anio,
        total_filas: registros.length,
        actualizados,
        errores,
        advertencias
      };

    } catch (error) {
      console.error('Error en actualizacion masiva de planilla:', error);
      return {
        success: false,
        mes,
        anio,
        total_filas: registros.length,
        actualizados,
        errores: [`Error critico: ${error instanceof Error ? error.message : 'Error desconocido'}`, ...errores],
        advertencias
      };
    }
  }
}
