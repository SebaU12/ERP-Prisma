'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  descuentosJudicialesApi,
  type CrearDescuentoJudicialInput,
  type ActualizarDescuentoJudicialInput,
  type ListarDescuentosJudicialesResponse,
  type EmpleadoInfoParaDescuento,
} from '@/lib/api/rrhh'

export const useDescuentosJudiciales = (mes: number, anio: number) => {
  return useQuery<ListarDescuentosJudicialesResponse, Error>({
    queryKey: ['descuentos-judiciales', mes, anio],
    queryFn: () => descuentosJudicialesApi.listar(mes, anio),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: mes >= 1 && mes <= 12 && anio >= 2000,
  })
}

export const useBuscarEmpleadoParaDescuento = () => {
  return useMutation<EmpleadoInfoParaDescuento, Error, { dni: string; mes: number; anio: number }>({
    mutationFn: ({ dni, mes, anio }) => descuentosJudicialesApi.buscarEmpleado(dni, mes, anio),
  })
}

export const useCrearDescuentoJudicial = () => {
  const queryClient = useQueryClient()
  return useMutation<{ id: number }, Error, CrearDescuentoJudicialInput>({
    mutationFn: descuentosJudicialesApi.crear,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['descuentos-judiciales'] })
    },
  })
}

export const useActualizarDescuentoJudicial = () => {
  const queryClient = useQueryClient()
  return useMutation<void, Error, { id: number; data: ActualizarDescuentoJudicialInput }>({
    mutationFn: ({ id, data }) => descuentosJudicialesApi.actualizar(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['descuentos-judiciales'] })
    },
  })
}

export const useEliminarDescuentoJudicial = () => {
  const queryClient = useQueryClient()
  return useMutation<void, Error, number>({
    mutationFn: descuentosJudicialesApi.eliminar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['descuentos-judiciales'] })
    },
  })
}
