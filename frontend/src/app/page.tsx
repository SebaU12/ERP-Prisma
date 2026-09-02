'use client'

import Link from 'next/link'
import { Users, BookOpen, ChevronRight, Building2, HeartPulse, LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/providers/AuthProvider'

const MODULOS = [
  {
    id: 'rrhh',
    roles: ['ADMIN', 'RRHH'] as string[],
    titulo: 'Recursos Humanos',
    descripcion: 'Gestión de empleados, tareos, planilla y boletas de pago.',
    icon: Users,
    href: '/home',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    hoverBorder: 'hover:border-emerald-400',
    badge: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 'contabilidad',
    roles: ['ADMIN'] as string[],
    titulo: 'Contabilidad',
    descripcion: 'Parámetros fiscales, renta de 5ta categoría y cálculos tributarios.',
    icon: BookOpen,
    href: '/contabilidad',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    hoverBorder: 'hover:border-blue-400',
    badge: 'bg-blue-100 text-blue-700',
  },
  {
    id: 'seguro-medico',
    roles: ['ADMIN'] as string[],
    titulo: 'Seguro Médico',
    descripcion: 'Registro y seguimiento de descansos médicos del personal.',
    icon: HeartPulse,
    href: '/seguro-medico',
    color: 'text-rose-600',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    hoverBorder: 'hover:border-rose-400',
    badge: 'bg-rose-100 text-rose-700',
  },
]

export default function ModulosPage() {
  const { usuario, loading, logout } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <p className="text-text-secondary text-sm">Cargando...</p>
      </div>
    )
  }

  const modulosVisibles = MODULOS.filter(
    (m) => usuario && m.roles.includes(usuario.rol)
  )

  const now = new Date()
  const dateStr = now.toLocaleDateString('es-PE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const dateFormatted = dateStr.charAt(0).toUpperCase() + dateStr.slice(1)

  return (
    <div className="min-h-screen bg-secondary flex flex-col">

      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
            <Building2 size={18} className="text-white" />
          </div>
          <div>
            <span className="text-base font-bold text-text-main">ERP Prisma</span>
            <span className="ml-2 text-xs text-text-secondary">Tecnologías Ecológicas Prisma SAC</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <p className="text-xs text-text-secondary hidden sm:block" suppressHydrationWarning>
            {dateFormatted}
          </p>

          {usuario?.rol === 'ADMIN' && (
            <Link
              href="/admin/usuarios"
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ShieldCheck size={14} />
              Gestionar usuarios
            </Link>
          )}

          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
              <Users size={14} className="text-white" />
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-text-main leading-none">{usuario?.nombre}</p>
              <p className="text-xs text-text-secondary mt-0.5">{usuario?.rol}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-1 text-xs text-text-secondary hover:text-red-600 transition-colors"
            title="Cerrar sesión"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="px-8 pt-14 pb-8 text-center">
        <h1 className="text-3xl font-bold text-text-main mb-2">Selecciona un módulo</h1>
        <p className="text-text-secondary text-sm max-w-md mx-auto">
          Elige el módulo con el que deseas trabajar. Cada módulo es independiente
          y gestiona un área específica del negocio.
        </p>
      </section>

      {/* Módulos grid */}
      <main className="flex-1 px-8 pb-16">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {modulosVisibles.map((mod) => {
            const Icon = mod.icon
            return (
              <Link key={mod.id} href={mod.href} className="block">
                <div
                  className={`
                    bg-white rounded-xl border-2 p-6 flex flex-col gap-4
                    transition-all duration-200 shadow-sm
                    ${mod.border} ${mod.hoverBorder} cursor-pointer hover:shadow-md hover:-translate-y-0.5
                  `}
                >
                  <div className="flex items-start justify-between">
                    <div className={`p-3 rounded-xl ${mod.bg}`}>
                      <Icon size={28} className={mod.color} />
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${mod.badge}`}>
                      Disponible
                    </span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-base font-bold text-text-main mb-1">{mod.titulo}</h2>
                    <p className="text-sm text-text-secondary leading-relaxed">{mod.descripcion}</p>
                  </div>
                  <div className={`flex items-center gap-1 text-sm font-semibold mt-1 ${mod.color}`}>
                    Ir al módulo
                    <ChevronRight size={16} />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-white px-8 py-4 text-center">
        <p className="text-xs text-text-secondary">
          Tecnologías Ecológicas Prisma SAC · ERP Prisma v2.0
        </p>
      </footer>
    </div>
  )
}
