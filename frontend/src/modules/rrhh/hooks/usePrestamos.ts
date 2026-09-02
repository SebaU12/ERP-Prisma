'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  prestamosApi,
  type ListarPrestamosResponse,
  type CrearPrestamoInput,
  type CrearPrestamoResponse,
  type ImportarPrestamosResponse,
  type TipoPrestamo,
} from '@/lib/api/rrhh';

export type ActualizarPrestamoInput = Partial<Omit<CrearPrestamoInput, 'dni'>>;

export const usePrestamos = (tipoPrestamo: TipoPrestamo) => {
  return useQuery<ListarPrestamosResponse, Error>({
    queryKey: ['prestamos', tipoPrestamo],
    queryFn: () => prestamosApi.listar(tipoPrestamo),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useCrearPrestamo = () => {
  const queryClient = useQueryClient();

  return useMutation<CrearPrestamoResponse, Error, CrearPrestamoInput>({
    mutationFn: prestamosApi.crear,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prestamos'] });
    },
  });
};

export const useActualizarPrestamo = () => {
  const queryClient = useQueryClient();

  return useMutation<
    { success: boolean; message: string },
    Error,
    { id: number; data: ActualizarPrestamoInput }
  >({
    mutationFn: ({ id, data }) => prestamosApi.actualizar(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prestamos'] });
    },
  });
};

export const useEliminarPrestamo = () => {
  const queryClient = useQueryClient();

  return useMutation<{ success: boolean; message: string }, Error, number>({
    mutationFn: prestamosApi.eliminar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prestamos'] });
    },
  });
};

export const useDescargarExcelPrestamos = () => {
  return useMutation({
    mutationFn: async () => {
      const blob = await prestamosApi.descargarExcel();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const now = new Date();
      a.download = `Control_Prestamos_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });
};

export const useDescargarPlantillaPrestamos = () => {
  return useMutation({
    mutationFn: async () => {
      const blob = await prestamosApi.descargarPlantillaExcel();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const now = new Date();
      a.download = `Plantilla_Prestamos_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });
};

export const useImportarExcelPrestamos = () => {
  const queryClient = useQueryClient();

  return useMutation<ImportarPrestamosResponse, Error, File>({
    mutationFn: prestamosApi.importarExcel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prestamos'] });
    },
  });
};
