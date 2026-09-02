'use client'

import { useMutation } from '@tanstack/react-query'
import { quintaCategoriaApi } from '@/modules/contabilidad/api'
import type { ApiResponse, QuintaCategoriaSimulatorRequest, QuintaCategoriaSimulatorResponse } from '@/modules/contabilidad/api'

export const useSimularQuintaCategoria = () => {
  return useMutation<ApiResponse<QuintaCategoriaSimulatorResponse>, Error, QuintaCategoriaSimulatorRequest>({
    mutationFn: quintaCategoriaApi.simular,
  })
}
