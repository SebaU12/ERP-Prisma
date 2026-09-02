'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { descansosMedicosApi } from '../api'

const KEY = 'descansos-medicos'

export const useCargaActual = (mes: number, anio: number) =>
  useQuery({
    queryKey: [KEY, 'actual', mes, anio],
    queryFn: () => descansosMedicosApi.getCargaActual(mes, anio),
    select: (res) => res.data.data,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

export const useHistorialCargas = (mes: number, anio: number) =>
  useQuery({
    queryKey: [KEY, 'historial', mes, anio],
    queryFn: () => descansosMedicosApi.getHistorialCargas(mes, anio),
    select: (res) => res.data.data,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

export const useSubirDescansosMedicos = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: descansosMedicosApi.subirDescansosMedicos,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] })
    },
  })
}

export const useEliminarCarga = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: descansosMedicosApi.eliminarCarga,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] })
    },
  })
}
