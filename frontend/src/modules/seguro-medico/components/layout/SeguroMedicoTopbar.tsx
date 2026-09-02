'use client'

import { User } from 'lucide-react'

export function SeguroMedicoTopbar() {
  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-end">
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-medium text-text-main">Usuario Admin</div>
            <div className="text-xs text-text-secondary">Seguro Médico</div>
          </div>
          <div className="h-8 w-8 bg-rose-600 rounded-full flex items-center justify-center">
            <User size={16} className="text-white" />
          </div>
        </div>
      </div>
    </div>
  )
}
