import { prisma } from './prisma';

type QuintaImportRow = {
  dni: string;
  mes: number;
  anio: number;
  quinta_categoria: number;
  trabajador?: string;
  fecha_ingreso?: string;
  cargo?: string;
};

export type QuintaImportResult = {
  success: boolean;
  total_filas: number;
  actualizados: number;
  errores: string[];
  advertencias: string[];
};

export class QuintaImportService {
  static async importarRegistros(registros: QuintaImportRow[]): Promise<QuintaImportResult> {
    const errores: string[] = [];
    const advertencias: string[] = [];
    let actualizados = 0;

    if (registros.length === 0) {
      return {
        success: false,
        total_filas: 0,
        actualizados: 0,
        errores: ['No hay registros para importar'],
        advertencias,
      };
    }

    for (const registro of registros) {
      try {
        const dni = String(registro.dni ?? '').trim();
        const mes = Number(registro.mes);
        const anio = Number(registro.anio);
        const quintaCategoria = Number(registro.quinta_categoria ?? 0);

        if (!dni) {
          errores.push('Fila sin DNI: no se puede importar');
          continue;
        }

        if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
          errores.push(`DNI ${dni}: mes invalido (${registro.mes})`);
          continue;
        }

        if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
          errores.push(`DNI ${dni}: anio invalido (${registro.anio})`);
          continue;
        }

        if (!Number.isFinite(quintaCategoria)) {
          errores.push(`DNI ${dni}: quinta_categoria invalida (${registro.quinta_categoria})`);
          continue;
        }

        const empleadoCompleto = await prisma.empleado.findUnique({
          where: { dni },
          select: {
            id: true,
            apellido_paterno: true,
            apellido_materno: true,
            nombres: true,
            fondos_pension: {
              select: {
                tipo_pension: true,
              },
            },
          },
        });

        if (!empleadoCompleto) {
          errores.push(`DNI ${dni}: empleado no encontrado`);
          continue;
        }

        const remuneracion = await prisma.remuneracionMensual.findUnique({
          where: {
            dni_mes_anio: { dni, mes, anio },
          },
          select: { id: true, quinta_categoria: true, empleado_id: true },
        });

        const apellidosNombres = `${empleadoCompleto.apellido_paterno} ${empleadoCompleto.apellido_materno} ${empleadoCompleto.nombres}`.trim();

        if (remuneracion) {
          await prisma.remuneracionMensual.update({
            where: {
              dni_mes_anio: { dni, mes, anio },
            },
            data: {
              empleado_id: empleadoCompleto.id,
              quinta_categoria: quintaCategoria,
            },
          });
        } else {
          await prisma.remuneracionMensual.create({
            data: {
              empleado_id: empleadoCompleto.id,
              dni,
              apellido_paterno: empleadoCompleto.apellido_paterno,
              apellido_materno: empleadoCompleto.apellido_materno,
              nombres: empleadoCompleto.nombres,
              apellidos_nombres: apellidosNombres,
              tipo_pension: empleadoCompleto.fondos_pension?.tipo_pension ?? null,
              mes,
              anio,
              quinta_categoria: quintaCategoria,
            },
          });
        }

        actualizados++;
      } catch (error) {
        errores.push(`DNI ${registro.dni}: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    }

    if (errores.length > 0 && actualizados > 0) {
      advertencias.push('La importacion fue parcial; revisa los errores antes de continuar.');
    }

    return {
      success: actualizados > 0,
      total_filas: registros.length,
      actualizados,
      errores,
      advertencias,
    };
  }
}
