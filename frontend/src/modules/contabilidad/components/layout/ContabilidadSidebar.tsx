'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calculator, Percent, Menu, X, LayoutGrid } from 'lucide-react'
import { Button } from '@/components/ui/button'

const menuItems = [
  {
    icon: Percent,
    label: '5ta Categoría',
    href: '/contabilidad',
  },
]

export function ContabilidadSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()

  return (
    <div
      className={`bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0 transition-all duration-300 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-50 rounded-lg">
                <Calculator size={16} className="text-prisma-blue" />
              </div>
              <h1 className="text-lg font-bold text-text-main">Contabilidad</h1>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-text-secondary hover:text-text-main"
          >
            {isCollapsed ? <Menu size={20} /> : <X size={20} />}
          </Button>
        </div>
        {!isCollapsed && (
          <p className="text-xs text-text-secondary mt-0.5 ml-0.5">Módulo Fiscal</p>
        )}
      </div>

      {/* Menu Items */}
      <nav className="flex-1 p-2">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-prisma-blue text-white shadow-sm'
                      : 'text-text-secondary hover:bg-secondary hover:text-text-main'
                  }`}
                >
                  <Icon size={20} />
                  {!isCollapsed && (
                    <span className="font-medium">{item.label}</span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Bottom — back to module selector */}
      <div className="p-2 border-t border-gray-200 flex-shrink-0">
        <ul className="space-y-1 mb-2">
          <li>
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-text-secondary hover:bg-secondary hover:text-text-main"
            >
              <LayoutGrid size={20} />
              {!isCollapsed && (
                <span className="font-medium">Módulos</span>
              )}
            </Link>
          </li>
        </ul>
        {!isCollapsed && (
          <div className="text-xs text-text-secondary text-center pt-2 border-t border-gray-100">
            Tecnologías Ecológicas Prisma SAC
          </div>
        )}
      </div>
    </div>
  )
}
