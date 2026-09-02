import { ContabilidadSidebar } from './ContabilidadSidebar'
import { ContabilidadTopbar } from './ContabilidadTopbar'

interface ContabilidadLayoutProps {
  children: React.ReactNode
}

export function ContabilidadLayout({ children }: ContabilidadLayoutProps) {
  return (
    <div className="min-h-screen bg-secondary flex">
      <ContabilidadSidebar />
      <div className="flex-1 flex flex-col min-h-screen">
        <ContabilidadTopbar />
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
