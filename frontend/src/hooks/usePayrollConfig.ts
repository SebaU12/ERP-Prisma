'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
	payrollConfigApi,
	type TasasLegalesResponse,
	type TasasLegalesUpdateParams,
	type TasasLegalesUpdateResponse,
} from '@/lib/api';

const KEY = 'payroll-config';

export const usePayrollConfig = (mes: number, anio: number) => {
	return useQuery<TasasLegalesResponse, Error>({
		queryKey: [KEY, mes, anio],
		queryFn: () => payrollConfigApi.getTasas(mes, anio),
		staleTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
	});
};

export const useActualizarPayrollConfig = () => {
	const queryClient = useQueryClient();
	return useMutation<TasasLegalesUpdateResponse, Error, TasasLegalesUpdateParams>({
		mutationFn: payrollConfigApi.updateTasas,
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({
				queryKey: [KEY, variables.mes, variables.anio],
			});
		},
	});
};
