'use client'

import { Search, Bell, Globe, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

export function Topbar() {
  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Left side - Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-secondary" size={16} />
            <Input
              placeholder="Buscar empleado, documento..."
              className="pl-10 bg-secondary border-0 focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Right side - Controls */}
        <div className="flex items-center gap-4">
          {/* Language Selector */}
          <Button 
            variant="ghost" 
            size="sm"
            className="text-text-secondary hover:text-text-main"
          >
            <Globe size={16} className="mr-2" />
            ES
          </Button>

          {/* Notifications */}
          <div className="relative">
            <Button 
              variant="ghost" 
              size="sm"
              className="text-text-secondary hover:text-text-main relative"
            >
              <Bell size={16} />
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                3
              </Badge>
            </Button>
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm font-medium text-text-main">
                Usuario Admin
              </div>
              <div className="text-xs text-text-secondary">
                Recursos Humanos
              </div>
            </div>
            <div className="h-8 w-8 bg-primary rounded-full flex items-center justify-center">
              <User size={16} className="text-white" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
