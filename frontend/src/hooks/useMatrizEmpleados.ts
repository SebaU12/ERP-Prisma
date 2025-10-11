'use client'

import { useQuery } from '@tanstack/react-query'
import { empleadosApi, type MatrizPersonalResponse } from '@/lib/api'

export const useMatrizEmpleados = () => {
  return useQuery<MatrizPersonalResponse, Error>({
    queryKey: ['matriz-empleados'],
    queryFn: empleadosApi.getMatrizPersonal,
    staleTime: 5 * 60 * 1000, // 5 minutos
    refetchOnWindowFocus: false,
  })
}

export const useEmpleadosActivos = () => {
  return useQuery<MatrizPersonalResponse, Error>({
    queryKey: ['empleados-activos'],
    queryFn: empleadosApi.getEmpleadosActivos,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}
