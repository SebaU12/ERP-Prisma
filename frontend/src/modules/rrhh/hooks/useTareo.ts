'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
	tareoApi,
	type TareoConfiguracionRequest,
	type TareoConfiguracionUpdate,
	type TareoConfiguracionesResponse,
	type TareoConfiguracionResponse,
	type DriveConexionResponse,
	type DetectarArchivosResponse,
	type ArchivosPendientesResponse,
	type ProcesarArchivoResponse,
} from '@/lib/api';

const QUERY_KEY = 'tareo-configuraciones';

export const useConfiguraciones = () => {
	return useQuery<TareoConfiguracionesResponse, Error>({
		queryKey: [QUERY_KEY],
		queryFn: tareoApi.obtenerConfiguraciones,
		staleTime: 2 * 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useConfiguracionActiva = () => {
	return useQuery<TareoConfiguracionResponse, Error>({
		queryKey: [QUERY_KEY, 'activa'],
		queryFn: tareoApi.obtenerConfiguracionActiva,
		staleTime: 2 * 60 * 1000,
		refetchOnWindowFocus: false,
		retry: false,
	});
};

export const useCrearConfiguracion = () => {
	const queryClient = useQueryClient();
	return useMutation<TareoConfiguracionResponse, Error, TareoConfiguracionRequest>({
		mutationFn: tareoApi.crearConfiguracion,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
		},
	});
};

export const useActualizarConfiguracion = () => {
	const queryClient = useQueryClient();
	return useMutation<
		TareoConfiguracionResponse,
		Error,
		{ id: number; data: TareoConfiguracionUpdate }
	>({
		mutationFn: ({ id, data }) => tareoApi.actualizarConfiguracion(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
		},
	});
};

export const useEliminarConfiguracion = () => {
	const queryClient = useQueryClient();
	return useMutation<{ success: boolean; message: string }, Error, number>({
		mutationFn: tareoApi.eliminarConfiguracion,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
		},
	});
};

export const useVerificarConexionDrive = () => {
	return useMutation<DriveConexionResponse, Error>({
		mutationFn: tareoApi.verificarConexionDrive,
	});
};

export const useDetectarArchivos = (mes: number, anio: number) => {
	return useQuery<DetectarArchivosResponse, Error>({
		queryKey: ['tareo-archivos', mes, anio],
		queryFn: () => tareoApi.detectarArchivos(mes, anio),
		staleTime: 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useArchivosPendientes = (mes: number, anio: number) => {
	return useQuery<ArchivosPendientesResponse, Error>({
		queryKey: ['tareo-archivos-pendientes', mes, anio],
		queryFn: () => tareoApi.obtenerArchivosPendientes(mes, anio),
		staleTime: 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useProcesarArchivo = () => {
	const queryClient = useQueryClient();
	return useMutation<ProcesarArchivoResponse, Error, { driveId: string; forzar?: boolean }>({
		mutationFn: ({ driveId, forzar }) => tareoApi.procesarArchivo(driveId, forzar),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['tareo-archivos'] });
			queryClient.invalidateQueries({ queryKey: ['tareo-archivos-pendientes'] });
		},
	});
};
