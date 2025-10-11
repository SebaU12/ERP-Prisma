import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  text?: string
}

export function LoadingSpinner({ size = 'md', text = 'Cargando...' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  }

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Loader2 className={`${sizeClasses[size]} animate-spin text-primary mb-4`} />
      <p className="text-text-secondary text-sm">{text}</p>
    </div>
  )
}

export function FullPageLoading({ text = 'Cargando datos de empleados...' }: { text?: string }) {
  return (
    <div className="bg-white rounded-lg shadow-sm min-h-[400px] flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-6 mx-auto" />
        <h3 className="text-lg font-medium text-text-main mb-2">Cargando información</h3>
        <p className="text-text-secondary">{text}</p>
      </div>
    </div>
  )
}
