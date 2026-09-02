'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { utilidadesApi } from '@/lib/api/rrhh'

const KEY = 'utilidades'

export const useAniosUtilidades = () =>
  useQuery({
    queryKey: [KEY, 'anios'],
    queryFn: utilidadesApi.getAnios,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

export const useUtilidades = (anio: number) =>
  useQuery({
    queryKey: [KEY, anio],
    queryFn: () => utilidadesApi.getByAnio(anio),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

export const useSubirUtilidades = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: utilidadesApi.upload,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] })
    },
  })
}

export const useConfirmarUtilidades = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: utilidadesApi.confirmar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] })
    },
  })
}

export const useCancelarUtilidades = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: utilidadesApi.cancelar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEY] })
    },
  })
}
