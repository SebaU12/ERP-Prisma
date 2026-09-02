'use client';

import { useQuery } from '@tanstack/react-query';
import { boletasApi, type BoletasMasivasResponse } from '@/lib/api';

const BOLETAS_KEY = 'boletas-masivas';

export const useBoletasMasivas = (mes: number, anio: number, enabled: boolean) => {
	return useQuery<BoletasMasivasResponse, Error>({
		queryKey: [BOLETAS_KEY, mes, anio],
		queryFn: () => boletasApi.obtenerBoletasMasivas(mes, anio),
		enabled,
		staleTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
		retry: false,
	});
};
