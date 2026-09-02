'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
	afpTasasApi,
	type AfpTasasResponse,
	type AfpTasasUpdateParams,
	type AfpTasasUpdateResponse,
} from '@/lib/api';

const AFP_TASAS_KEY = 'afp-tasas';

export const useAfpTasas = (mes: number, anio: number) => {
	return useQuery<AfpTasasResponse, Error>({
		queryKey: [AFP_TASAS_KEY, mes, anio],
		queryFn: () => afpTasasApi.getTasas(mes, anio),
		staleTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useActualizarAfpTasas = () => {
	const queryClient = useQueryClient();
	return useMutation<AfpTasasUpdateResponse, Error, AfpTasasUpdateParams>({
		mutationFn: afpTasasApi.updateTasas,
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({
				queryKey: [AFP_TASAS_KEY, variables.mes, variables.anio],
			});
		},
	});
};
