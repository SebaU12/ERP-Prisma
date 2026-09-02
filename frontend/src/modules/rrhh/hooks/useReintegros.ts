'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reintegrosApi } from '@/lib/api/rrhh'

const KEY = 'reintegros'

export const useReintegros = (mes: number, anio: number) => {
  return useQuery({
    queryKey: [KEY, mes, anio],
    queryFn: () => reintegrosApi.getByPeriodo(mes, anio),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export const useSubirReintegros = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: reintegrosApi.upload,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY, variables.mes, variables.anio] })
    },
  })
}
