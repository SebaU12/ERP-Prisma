import { SeguroMedicoSidebar } from './SeguroMedicoSidebar'
import { SeguroMedicoTopbar } from './SeguroMedicoTopbar'

export function SeguroMedicoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-secondary flex">
      <SeguroMedicoSidebar />
      <div className="flex-1 flex flex-col min-h-screen">
        <SeguroMedicoTopbar />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
