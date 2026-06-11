'use client';

import { useMemo } from 'react';
import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados';

function parseDate(str: string | null | undefined): Date | null {
	if (!str || str === 'INDETERMINADO') return null;
	const dmY = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (dmY) return new Date(+dmY[3], +dmY[2] - 1, +dmY[1]);
	const d = new Date(str);
	return isNaN(d.getTime()) ? null : d;
}

export interface ContratoAlerta {
	tipo: 'VENCIDO' | 'PROXIMO';
	dni: string;
	nombre: string;
	fecha: Date;
	diasRestantes: number; // negativo = ya venció
}

export interface Notificaciones {
	vencidos: ContratoAlerta[];
	proximos: ContratoAlerta[];
	total: number;
	isLoading: boolean;
}

const DIAS_ALERTA = 30;

export function useNotificaciones(): Notificaciones {
	const { data, isLoading } = useMatrizEmpleados();

	const result = useMemo(() => {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const in30 = new Date(today);
		in30.setDate(today.getDate() + DIAS_ALERTA);

		const empleados = data?.data?.empleados ?? [];
		const activos = empleados.filter((e) => e.estado !== 'CESADO');

		const vencidos: ContratoAlerta[] = [];
		const proximos: ContratoAlerta[] = [];

		activos.forEach((emp) => {
			const d = parseDate(emp.vencimiento_contrato);
			if (!d) return;
			const nombre = `${emp.apellido_paterno} ${emp.apellido_materno}, ${emp.nombres}`;
			const diasRestantes = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

			if (d < today) {
				vencidos.push({ tipo: 'VENCIDO', dni: emp.dni, nombre, fecha: d, diasRestantes });
			} else if (d <= in30) {
				proximos.push({ tipo: 'PROXIMO', dni: emp.dni, nombre, fecha: d, diasRestantes });
			}
		});

		// Vencidos: más reciente primero
		vencidos.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
		// Próximos: más urgente primero
		proximos.sort((a, b) => a.fecha.getTime() - b.fecha.getTime());

		return { vencidos, proximos, total: vencidos.length + proximos.length };
	}, [data]);

	return { ...result, isLoading };
}
