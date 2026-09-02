import { ContabilidadLayout } from '@/modules/contabilidad/components/layout/ContabilidadLayout'
import { QuintaCategoriaConfigPanel } from '@/modules/contabilidad/components/QuintaCategoriaConfigPanel'
import { QuintaCategoriaSimulatorPanel } from '@/modules/contabilidad/components/QuintaCategoriaSimulatorPanel'
import { Calculator, Percent } from 'lucide-react'

export default function ContabilidadPage() {
  return (
    <ContabilidadLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Page header */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-xl">
              <Calculator className="h-6 w-6 text-prisma-blue" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-text-main">Contabilidad</h1>
              <p className="text-sm text-text-secondary mt-0.5">
                Parámetros fiscales y cálculos tributarios
              </p>
            </div>
          </div>

          <div className="mt-4 flex gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 cursor-default">
              <Percent className="h-3.5 w-3.5 text-prisma-blue" />
              <span className="text-sm font-medium text-text-main">5ta Categoría</span>
            </div>
          </div>
        </div>

        {/* Quinta Categoría config card */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
            <div className="p-2.5 bg-blue-50 rounded-xl">
              <Percent className="h-5 w-5 text-prisma-blue" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-main">
                5ta Categoría — Parámetros Fiscales
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                UIT y tramos impositivos SUNAT utilizados en el cálculo de retención de 5ta categoría
              </p>
            </div>
          </div>
          <div className="px-6 py-5">
            <QuintaCategoriaConfigPanel />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-4 px-6 py-5 border-b border-gray-100">
            <div className="p-2.5 bg-blue-50 rounded-xl">
              <Calculator className="h-5 w-5 text-prisma-blue" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-main">
                Simulador de 5ta Categoría
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Simule enero a diciembre con sueldo, asignación familiar, bono y utilidades para validar la fórmula con usuarios.
              </p>
            </div>
          </div>
          <div className="px-6 py-5">
            <QuintaCategoriaSimulatorPanel />
          </div>
        </div>
      </div>
    </ContabilidadLayout>
  )
}
