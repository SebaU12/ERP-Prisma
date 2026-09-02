import { SeguroMedicoLayout } from '@/modules/seguro-medico/components/layout/SeguroMedicoLayout'
import { DescansosMedicosPage } from '@/modules/seguro-medico/components/descansos-medicos/DescansosMedicosPage'

export default function SeguroMedicoPage() {
  return (
    <SeguroMedicoLayout>
      <DescansosMedicosPage />
    </SeguroMedicoLayout>
  )
}
