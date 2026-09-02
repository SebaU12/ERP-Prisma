import { PagosService } from '../src/modules/rrhh/services/pagos.service';
async function main() {
  const result = await PagosService.generarConCascadaAnual({ mes: 8, anio: 2026, empleado_id: 750 });
  console.log(JSON.stringify({ mensaje: result.mensaje, incidencias: result.incidencias.length }));
}
main().catch(console.error);
