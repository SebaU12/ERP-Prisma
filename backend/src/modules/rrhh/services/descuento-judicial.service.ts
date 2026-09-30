import { prisma } from './prisma';
import type {
  DescuentoJudicialInput,
  DescuentoJudicialUpdateInput,
  DescuentoJudicialRow,
  ListarDescuentosResponse,
  EmpleadoInfoParaDescuento,
} from '../types/descuento-judicial.types';

function buildNombresApellidos(e: {
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
}): string {
  return `${e.apellido_paterno} ${e.apellido_materno}, ${e.nombres}`;
}

function calcularMontoDescuento(
  tipo: string,
  monto: { toNumber(): number } | null,
  porcentaje: { toNumber(): number } | null,
  ingresoBruto: number | null
): number | null {
  if (tipo === 'FIJO' && monto !== null) return monto.toNumber();
  if (tipo === 'PORCENTAJE' && porcentaje !== null && ingresoBruto !== null) {
    return Math.round((ingresoBruto * porcentaje.toNumber()) / 100 * 100) / 100;
  }
  return null;
}

async function getIngresoBrutoReferencia(dni: string, mes: number, anio: number): Promise<number | null> {
  const rem = await prisma.remuneracionMensual.findFirst({
    where: { dni, mes, anio },
    select: { total_remun: true },
  });
  if (rem?.total_remun) return rem.total_remun.toNumber();

  const remAnterior = await prisma.remuneracionMensual.findFirst({
    where: { dni },
    orderBy: [{ anio: 'desc' }, { mes: 'desc' }],
    select: { total_remun: true },
  });
  if (remAnterior?.total_remun) return remAnterior.total_remun.toNumber();

  const salario = await prisma.salario.findFirst({
    where: {
      empleado: { dni },
      estado: 'VIGENTE',
    },
    orderBy: { fecha_vigencia_desde: 'desc' },
    select: { sueldo_basico: true, asignacion_familiar: true },
  });
  if (salario) {
    return salario.sueldo_basico.toNumber() + (salario.asignacion_familiar?.toNumber() ?? 0);
  }

  return null;
}

export class DescuentoJudicialService {
  static async buscarEmpleadoPorDni(
    dni: string,
    mes: number,
    anio: number
  ): Promise<EmpleadoInfoParaDescuento | null> {
    const empleado = await prisma.empleado.findUnique({
      where: { dni },
      select: {
        id: true,
        dni: true,
        apellido_paterno: true,
        apellido_materno: true,
        nombres: true,
        informacion_laboral: {
          select: { cargo_ocupacion: true, area: true },
        },
      },
    });

    if (!empleado) return null;

    const ingresoBruto = await getIngresoBrutoReferencia(dni, mes, anio);
    const monto_sugerido_25 = ingresoBruto !== null
      ? Math.round(ingresoBruto * 0.25 * 100) / 100
      : null;

    return {
      id: empleado.id,
      dni: empleado.dni,
      nombres_apellidos: buildNombresApellidos(empleado),
      cargo: empleado.informacion_laboral?.cargo_ocupacion ?? '',
      area: empleado.informacion_laboral?.area ?? '',
      ingreso_bruto_referencia: ingresoBruto,
      monto_sugerido_25,
    };
  }

  static async listar(mes: number, anio: number): Promise<ListarDescuentosResponse> {
    const descuentos = await prisma.descuentoJudicial.findMany({
      where: { mes, anio },
      include: {
        empleado: {
          select: {
            apellido_paterno: true,
            apellido_materno: true,
            nombres: true,
            informacion_laboral: {
              select: { cargo_ocupacion: true, area: true },
            },
          },
        },
      },
      orderBy: [{ estado: 'asc' }, { id: 'asc' }],
    });

    const dniList = [...new Set(descuentos.map((d) => d.dni))];
    const remuneraciones = await prisma.remuneracionMensual.findMany({
      where: { dni: { in: dniList }, mes, anio },
      select: { dni: true, total_remun: true },
    });
    const brutoMap = new Map(remuneraciones.map((r) => [r.dni, r.total_remun?.toNumber() ?? null]));

    const rows: DescuentoJudicialRow[] = descuentos.map((d) => {
      const ingresoBruto = brutoMap.get(d.dni) ?? null;
      return {
        id: d.id,
        empleado_id: d.empleado_id,
        dni: d.dni,
        nombres_apellidos: d.empleado
          ? buildNombresApellidos(d.empleado)
          : d.dni,
        cargo: d.empleado?.informacion_laboral?.cargo_ocupacion ?? '',
        area: d.empleado?.informacion_laboral?.area ?? '',
        mes: d.mes,
        anio: d.anio,
        demandante: d.demandante,
        motivo: d.motivo,
        tipo: d.tipo as 'FIJO' | 'PORCENTAJE',
        monto: d.monto?.toNumber() ?? null,
        porcentaje: d.porcentaje?.toNumber() ?? null,
        monto_calculado: calcularMontoDescuento(d.tipo, d.monto, d.porcentaje, ingresoBruto),
        estado: d.estado,
        observaciones: d.observaciones,
        created_at: d.created_at.toISOString(),
        updated_at: d.updated_at.toISOString(),
      };
    });

    return { descuentos: rows, total: rows.length, mes, anio };
  }

  static async crear(input: DescuentoJudicialInput): Promise<{ id: number }> {
    const empleado = await prisma.empleado.findUnique({
      where: { dni: input.dni },
      select: { id: true },
    });

    const record = await prisma.descuentoJudicial.create({
      data: {
        empleado_id: empleado?.id ?? null,
        dni: input.dni,
        mes: input.mes,
        anio: input.anio,
        demandante: input.demandante,
        motivo: input.motivo,
        tipo: input.tipo,
        monto: input.tipo === 'FIJO' && input.monto != null ? input.monto : null,
        porcentaje: input.tipo === 'PORCENTAJE' && input.porcentaje != null ? input.porcentaje : null,
        observaciones: input.observaciones ?? null,
      },
    });

    return { id: record.id };
  }

  static async actualizar(id: number, input: DescuentoJudicialUpdateInput): Promise<void> {
    const updateData: Record<string, unknown> = {};
    if (input.demandante !== undefined) updateData.demandante = input.demandante;
    if (input.motivo !== undefined) updateData.motivo = input.motivo;
    if (input.estado !== undefined) updateData.estado = input.estado;
    if (input.observaciones !== undefined) updateData.observaciones = input.observaciones;

    if (input.tipo !== undefined) {
      updateData.tipo = input.tipo;
      if (input.tipo === 'FIJO') {
        updateData.monto = input.monto ?? null;
        updateData.porcentaje = null;
      } else {
        updateData.porcentaje = input.porcentaje ?? null;
        updateData.monto = null;
      }
    } else {
      if (input.monto !== undefined) updateData.monto = input.monto;
      if (input.porcentaje !== undefined) updateData.porcentaje = input.porcentaje;
    }

    await prisma.descuentoJudicial.update({ where: { id }, data: updateData });
  }

  static async eliminar(id: number): Promise<void> {
    await prisma.descuentoJudicial.delete({ where: { id } });
  }
}
