'use client'

import { useState } from 'react'
import { Calculator, Loader2, Sparkles, Info, CalendarDays, Wallet, Gift } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSimularQuintaCategoria } from '@/modules/contabilidad/hooks/useSimularQuintaCategoria'

function money(value: number) {
  return `S/ ${value.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function QuintaCategoriaSimulatorPanel() {
  const currentYear = new Date().getFullYear()
  const [anio, setAnio] = useState(String(currentYear))
  const [sueldoBasico, setSueldoBasico] = useState('3000')
  const [asignacionFamiliar, setAsignacionFamiliar] = useState('113')
  const [fechaInicioLaboral, setFechaInicioLaboral] = useState(`${currentYear}-01-01`)
  const [aplicaBono, setAplicaBono] = useState(true)
  const [montoBono, setMontoBono] = useState('')
  const [montoUtilidades, setMontoUtilidades] = useState('0')
  const [fechaPagoUtilidades, setFechaPagoUtilidades] = useState(`${currentYear}-04-07`)

  const simular = useSimularQuintaCategoria()
  const result = simular.data?.data
  const sueldoBaseReferencia = (Number(sueldoBasico || 0) + Number(asignacionFamiliar || 0)) / 2

  const handleSimular = () => {
    simular.mutate({
      anio: Number(anio),
      sueldo_basico: Number(sueldoBasico),
      asignacion_familiar: Number(asignacionFamiliar),
      fecha_inicio_laboral: fechaInicioLaboral,
      aplica_bono_hr: aplicaBono,
      monto_bono_hr: Number(montoBono || 0),
      monto_utilidades: Number(montoUtilidades || 0),
      fecha_pago_utilidades: fechaPagoUtilidades || undefined,
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-slate-50 p-4">
        <Sparkles className="h-5 w-5 text-prisma-blue mt-0.5" />
        <div className="text-sm text-text-main">
          <p className="font-semibold">Simulador de 5ta categoría</p>
          <p className="text-xs text-text-secondary mt-1">
            Permite validar una fórmula simple anual con usuarios: sueldo base anual + gratificaciones con 9%, menos 7 UIT, distribuido en 12 meses.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_0.9fr] gap-5">
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-prisma-blue" />
            <h3 className="text-sm font-semibold text-text-main">1. Datos base del trabajador</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-main">Año a simular</label>
              <Input type="number" value={anio} onChange={(e) => setAnio(e.target.value)} placeholder="2026" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-main">Fecha de inicio laboral</label>
              <Input type="date" value={fechaInicioLaboral} onChange={(e) => setFechaInicioLaboral(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-main">Sueldo básico mensual</label>
              <Input type="number" value={sueldoBasico} onChange={(e) => setSueldoBasico(e.target.value)} placeholder="3000" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-main">Asignación familiar</label>
              <Input type="number" value={asignacionFamiliar} onChange={(e) => setAsignacionFamiliar(e.target.value)} placeholder="113" />
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-xs text-text-secondary">
            El simulador usa como base mensual: <strong className="text-text-main">sueldo básico + asignación familiar</strong>.
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-amber-700" />
            <h3 className="text-sm font-semibold text-text-main">Cómo usarlo</h3>
          </div>
          <ol className="space-y-2 text-xs text-text-secondary leading-relaxed">
            <li><strong className="text-text-main">1.</strong> Ingrese sueldo básico y asignación familiar.</li>
            <li><strong className="text-text-main">2.</strong> El simulador calcula 12 sueldos más 2 gratificaciones con 9%.</li>
            <li><strong className="text-text-main">3.</strong> Resta 7 UIT y aplica la escala SUNAT.</li>
            <li><strong className="text-text-main">4.</strong> Divide el impuesto anual entre 12 para obtener una referencia mensual.</li>
          </ol>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Gift className="h-4 w-4 text-prisma-blue" />
          <h3 className="text-sm font-semibold text-text-main">2. Supuestos de la fórmula simple</h3>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-text-secondary">
            <strong className="text-text-main">Sí se usa</strong>
            <div className="mt-1">12 sueldos base + 2 gratificaciones con 9%.</div>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-text-secondary">
            <strong className="text-text-main">No se usa</strong>
            <div className="mt-1">Bono del mes actual, utilidades y variaciones mensuales.</div>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-text-secondary">
            <strong className="text-text-main">Base mensual</strong>
            <div className="mt-1">{money(Number(sueldoBasico || 0) + Number(asignacionFamiliar || 0))}</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap rounded-2xl border border-gray-200 bg-gradient-to-r from-slate-50 to-white px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-text-main">4. Ejecutar simulación anual</p>
          <p className="text-xs text-text-secondary mt-1">
            Se calculará la retención mensual promedio con la fórmula simple validable por contabilidad.
          </p>
        </div>
        <Button onClick={handleSimular} disabled={simular.isPending} className="min-w-[240px] justify-center">
          {simular.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
          Simular enero-diciembre
        </Button>
      </div>

      {simular.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {simular.error.message}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs text-text-secondary">UIT utilizada</p>
              <p className="text-lg font-bold text-text-main">{money(result.uit_utilizada)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs text-text-secondary">Retención anual proyectada</p>
              <p className="text-lg font-bold text-text-main">{money(result.total_retencion_anual_proyectada)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs text-text-secondary">Año simulado</p>
              <p className="text-lg font-bold text-text-main">{result.anio}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-4">
            <p className="text-sm font-semibold text-text-main">Cómo leer el resultado</p>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-text-secondary leading-relaxed">
              <div>
                <strong className="text-text-main">Previo</strong>: suma de ingresos brutos acumulados hasta el mes anterior.
              </div>
              <div>
                <strong className="text-text-main">Base mensual</strong>: sueldo básico + asignación familiar.
              </div>
              <div>
                <strong className="text-text-main">Bono mes</strong>: se muestra como referencia, pero no entra en esta versión simple.
              </div>
              <div>
                <strong className="text-text-main">Grati. anual proj.</strong>: 2 gratificaciones anuales, incluyendo la bonificación del 9%.
              </div>
              <div>
                <strong className="text-text-main">Utilidades</strong>: se muestran como referencia, pero no entran en esta versión simple.
              </div>
              <div>
                <strong className="text-text-main">5ta mes</strong>: promedio mensual de la retención anual proyectada dividido entre 12.
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 text-text-main">
                <tr>
                  <th className="px-3 py-2 text-left">Mes</th>
                  <th className="px-3 py-2 text-right">Previo</th>
                  <th className="px-3 py-2 text-right">Base mensual</th>
                  <th className="px-3 py-2 text-right">Bono mes</th>
                  <th className="px-3 py-2 text-right">Utilidades</th>
                  <th className="px-3 py-2 text-right">Resto año</th>
                  <th className="px-3 py-2 text-right">Grati. anual proj.</th>
                  <th className="px-3 py-2 text-right">Ing. anual proj.</th>
                  <th className="px-3 py-2 text-right">Ret. previas</th>
                  <th className="px-3 py-2 text-right">5ta mes</th>
                </tr>
              </thead>
              <tbody>
                {result.meses.map((mes) => (
                  <tr key={mes.mes} className="border-t border-gray-100">
                    <td className="px-3 py-2 font-medium text-text-main">{mes.nombre_mes}</td>
                    <td className="px-3 py-2 text-right">{money(mes.remuneraciones_previas)}</td>
                    <td className="px-3 py-2 text-right">{money(mes.sueldo_base_mensual)}</td>
                    <td className="px-3 py-2 text-right text-gray-400">{money(mes.bono_mes_actual)}</td>
                    <td className="px-3 py-2 text-right text-gray-400">{money(mes.utilidades_aplicadas)}</td>
                    <td className="px-3 py-2 text-right">{money(mes.proyeccion_resto_anio)}</td>
                    <td className="px-3 py-2 text-right">{money(mes.gratificaciones_proyectadas)}</td>
                    <td className="px-3 py-2 text-right font-medium">{money(mes.ingreso_anual_proyectado)}</td>
                    <td className="px-3 py-2 text-right">{money(mes.retenciones_previas)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-prisma-blue">{money(mes.retencion_mes_actual)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
