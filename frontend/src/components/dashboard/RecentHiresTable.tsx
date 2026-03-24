'use client';

import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados';

function parseDate(str: string | null | undefined): Date | null {
	if (!str || str === 'INDETERMINADO') return null;
	const dmY = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (dmY) return new Date(+dmY[3], +dmY[2] - 1, +dmY[1]);
	const d = new Date(str);
	return isNaN(d.getTime()) ? null : d;
}

export function RecentHiresTable() {
	const { data, isLoading, error } = useMatrizEmpleados();

	if (isLoading) {
		return (
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<h3 className="text-lg font-semibold text-text-main mb-4">
					Últimas Contrataciones
				</h3>
				<div className="space-y-3">
					{[...Array(5)].map((_, i) => (
						<div key={i} className="animate-pulse flex gap-3">
							<div className="h-4 bg-gray-100 rounded flex-1" />
							<div className="h-4 bg-gray-100 rounded w-20" />
							<div className="h-4 bg-gray-100 rounded w-24" />
							<div className="h-4 bg-gray-100 rounded w-20" />
						</div>
					))}
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<h3 className="text-lg font-semibold text-text-main mb-4">
					Últimas Contrataciones
				</h3>
				<p className="text-sm text-text-secondary">No disponible</p>
			</div>
		);
	}

	const empleados = data?.data?.empleados ?? [];
	const activos = empleados.filter((e) => e.estado !== 'CESADO');

	const recent = activos
		.filter((e) => parseDate(e.fecha_ingreso) !== null)
		.sort((a, b) => {
			const da = parseDate(a.fecha_ingreso)!;
			const db = parseDate(b.fecha_ingreso)!;
			return db.getTime() - da.getTime();
		})
		.slice(0, 5);

	return (
		<div className="bg-white rounded-lg p-6 shadow-sm">
			<h3 className="text-lg font-semibold text-text-main mb-4">
				Últimas Contrataciones
			</h3>
			{recent.length === 0 ? (
				<p className="text-sm text-text-secondary">Sin datos disponibles</p>
			) : (
				<div className="overflow-x-auto">
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b">
								<th className="text-left pb-2 text-xs font-medium text-text-secondary uppercase tracking-wide">
									Nombre
								</th>
								<th className="text-left pb-2 text-xs font-medium text-text-secondary uppercase tracking-wide">
									DNI
								</th>
								<th className="text-left pb-2 text-xs font-medium text-text-secondary uppercase tracking-wide">
									Área
								</th>
								<th className="text-left pb-2 text-xs font-medium text-text-secondary uppercase tracking-wide">
									Ingreso
								</th>
							</tr>
						</thead>
						<tbody>
							{recent.map((emp) => (
								<tr
									key={emp.dni}
									className="border-b last:border-0 hover:bg-gray-50"
								>
									<td className="py-2.5 text-text-main font-medium truncate max-w-[150px]">
										{emp.nombres} {emp.apellido_paterno}
									</td>
									<td className="py-2.5 text-text-secondary">{emp.dni}</td>
									<td className="py-2.5 text-text-secondary max-w-[110px] truncate">
										{emp.area || '—'}
									</td>
									<td className="py-2.5 text-text-secondary whitespace-nowrap">
										{emp.fecha_ingreso || '—'}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
