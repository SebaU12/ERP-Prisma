'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { quintaCategoriaApi } from '@/modules/contabilidad/api'
import type { ApiResponse, QuintaCategoriaConfig, TramoImpuesto } from '@/modules/contabilidad/api'

const KEY = 'quinta-categoria-config'

export const useQuintaCategoriaConfig = (anio: number) => {
  return useQuery<ApiResponse<QuintaCategoriaConfig>, Error>({
    queryKey: [KEY, anio],
    queryFn: () => quintaCategoriaApi.getConfig(anio),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export const useActualizarQuintaCategoriaConfig = () => {
  const queryClient = useQueryClient()
  return useMutation<
    ApiResponse<{ mensaje: string }>,
    Error,
    { anio: number; valor_uit: number; tramos_quinta: TramoImpuesto[] }
  >({
    mutationFn: quintaCategoriaApi.updateConfig,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [KEY, variables.anio] })
    },
  })
}
