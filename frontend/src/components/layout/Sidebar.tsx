// src/components/layout/Sidebar.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Users, Menu, X, Settings, CalendarClock, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'

const menuItems = [
  {
    icon: Home,
    label: 'Home',
    href: '/home',
  },
  {
    icon: Users,
    label: 'Matriz Empleados',
    href: '/matriz-empleados',
  },
  {
    icon: CalendarClock,
    label: 'Tareos',
    href: '/tareos',
  },
  {
    icon: Receipt,
    label: 'Pagos',
    href: '/pagos',
  },
]

const bottomItems = [
  {
    icon: Settings,
    label: 'Configuración',
    href: '/configuracion',
  },
]

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()

  return (
    <div className={`bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0 transition-all duration-300 ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <h1 className="text-lg font-bold text-text-main">ERP Prisma</h1>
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
                      ? 'bg-primary text-white shadow-sm' 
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

      {/* Bottom nav (settings, etc.) */}
      <div className="p-2 border-t border-gray-200 flex-shrink-0">
        <ul className="space-y-1 mb-2">
          {bottomItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-white shadow-sm'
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
        {!isCollapsed && (
          <div className="text-xs text-text-secondary text-center pt-2 border-t border-gray-100">
            Tecnologías Ecológicas Prisma SAC
          </div>
        )}
      </div>
    </div>
  )
}
