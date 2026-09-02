'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
	empleadosApi,
	type MatrizPersonalResponse,
	type TipoEmpleado,
	type ActualizacionMasivaResponse,
	type CrearEmpleadoRequest,
	type CrearEmpleadoResponse,
	type CesarEmpleadoResponse,
	type CrearMasivaResponse,
} from '@/lib/api';

export const useMatrizEmpleados = (tipo?: TipoEmpleado) => {
	return useQuery<MatrizPersonalResponse, Error>({
		queryKey: ['matriz-empleados', tipo],
		queryFn: () => empleadosApi.getMatrizPersonal(tipo),
		staleTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useMatrizPorTipo = (tipo: TipoEmpleado) => {
	return useQuery<MatrizPersonalResponse, Error>({
		queryKey: ['matriz-empleados', tipo],
		queryFn: () => empleadosApi.getMatrizPorTipo(tipo),
		staleTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useDescargarExcel = () => {
	return useMutation({
		mutationFn: async (tipo: TipoEmpleado) => {
			const blob = await empleadosApi.descargarExcelPorTipo(tipo);
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `Matriz_Personal_${tipo}.xlsx`;
			document.body.appendChild(a);
			a.click();
			window.URL.revokeObjectURL(url);
			document.body.removeChild(a);
		},
	});
};

export const useActualizacionMasiva = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({
			tipo,
			archivo,
		}: {
			tipo: TipoEmpleado;
			archivo: File;
		}) => {
			return await empleadosApi.actualizacionMasiva(tipo, archivo);
		},
		onSuccess: (data, variables) => {
			queryClient.invalidateQueries({
				queryKey: ['matriz-empleados', variables.tipo],
			});
			queryClient.invalidateQueries({ queryKey: ['matriz-empleados'] });
		},
	});
};

export const useEmpleadosActivos = () => {
	return useQuery<MatrizPersonalResponse, Error>({
		queryKey: ['empleados-activos'],
		queryFn: empleadosApi.getEmpleadosActivos,
		staleTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useCrearEmpleado = () => {
	const queryClient = useQueryClient();

	return useMutation<CrearEmpleadoResponse, Error, CrearEmpleadoRequest>({
		mutationFn: (datos) => empleadosApi.crearEmpleado(datos),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['matriz-empleados'] });
		},
	});
};

export const useCesarEmpleado = () => {
	const queryClient = useQueryClient();

	return useMutation<CesarEmpleadoResponse, Error, { dni: string; fecha_ceses: string }>({
		mutationFn: ({ dni, fecha_ceses }) => empleadosApi.cesarEmpleado(dni, fecha_ceses),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['matriz-empleados'] });
		},
	});
};

export const useCrearEmpleadosMasivamente = () => {
	const queryClient = useQueryClient();

	return useMutation<CrearMasivaResponse, Error, { archivo: File; tipo: TipoEmpleado }>({
		mutationFn: ({ archivo, tipo }) => empleadosApi.crearEmpleadosMasivamente(archivo, tipo),
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: ['matriz-empleados', variables.tipo] });
			queryClient.invalidateQueries({ queryKey: ['matriz-empleados'] });
		},
	});
};
