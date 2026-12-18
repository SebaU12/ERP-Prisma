'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ctsApi } from '@/lib/api/rrhh'
import type { CTSCalcularRequest } from '@/modules/rrhh/types/cts.types'

const KEYS = {
  periodos: ['cts', 'periodos'] as const,
  empleados: (id: number) => ['cts', 'empleados', id] as const,
}

export const useCTSPeriodos = () =>
  useQuery({
    queryKey: KEYS.periodos,
    queryFn: ctsApi.getPeriodos,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

export const useCTSEmpleados = (periodoId: number) =>
  useQuery({
    queryKey: KEYS.empleados(periodoId),
    queryFn: () => ctsApi.getEmpleados(periodoId),
    enabled: periodoId > 0,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

export const useCalcularCTS = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CTSCalcularRequest) => ctsApi.calcular(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.periodos }),
  })
}

export const useImportarCTS = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) => ctsApi.importar(formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.periodos }),
  })
}

export const useEliminarCTSPeriodo = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (periodoId: number) => ctsApi.deletePeriodo(periodoId),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.periodos }),
  })
}

export const useExportarCTSExcel = () =>
  useMutation({
    mutationFn: async (periodoId: number) => {
      const blob = await ctsApi.exportarExcel(periodoId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `CTS_${periodoId}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    },
  })
