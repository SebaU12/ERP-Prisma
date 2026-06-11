'use client';

import { useMatrizEmpleados } from '@/hooks/useMatrizEmpleados';

export function EmployeeCompositionPanel() {
	const { data, isLoading, error } = useMatrizEmpleados();
	const { data: opData } = useMatrizEmpleados('OPERATIVO');
	const { data: admData } = useMatrizEmpleados('ADMINISTRATIVO');
	const { data: cesData } = useMatrizEmpleados('CESADO');

	if (isLoading) {
		return (
			<div className="bg-white rounded-lg p-6 shadow-sm space-y-5">
				<div className="h-6 bg-gray-200 rounded animate-pulse w-48" />
				{[1, 2, 3, 4].map((i) => (
					<div key={i} className="space-y-2 animate-pulse">
						<div className="h-3 bg-gray-100 rounded w-32" />
						<div className="h-8 bg-gray-100 rounded" />
					</div>
				))}
			</div>
		);
	}

	if (error) {
		return (
			<div className="bg-white rounded-lg p-6 shadow-sm">
				<h3 className="text-lg font-semibold text-text-main mb-2">
					Composición del Personal
				</h3>
				<p className="text-sm text-text-secondary">No disponible</p>
			</div>
		);
	}

	const empleados = data?.data?.empleados ?? [];
	const activos = empleados.filter((e) => e.estado !== 'CESADO');

	// Tipo de empleado — usar totales de cada endpoint por tipo
	const operativos = opData?.data?.totalEmpleados ?? 0;
	const administrativos = admData?.data?.totalEmpleados ?? 0;
	const cesados = cesData?.data?.totalEmpleados ?? 0;

	// Distribución por sexo (activos)
	const totalSexo = activos.length || 1;
	const masculino = activos.filter((e) => e.sexo === 'M').length;
	const femenino = activos.filter((e) => e.sexo === 'F').length;
	const noEspec = activos.length - masculino - femenino;
	const mPct = Math.round((masculino / totalSexo) * 100);
	const fPct = Math.round((femenino / totalSexo) * 100);
	const nePct = 100 - mPct - fPct;

	// Top 5 áreas (activos)
	const areaCounts: Record<string, number> = {};
	activos.forEach((e) => {
		if (e.area) areaCounts[e.area] = (areaCounts[e.area] || 0) + 1;
	});
	const topAreas = Object.entries(areaCounts)
		.sort(([, a], [, b]) => b - a)
		.slice(0, 5);
	const maxArea = topAreas[0]?.[1] || 1;

	// Sistema pensional (activos)
	const afpCount = activos.filter(
		(e) => e.afp && e.afp.trim() !== ''
	).length;
	const snpCount = activos.length - afpCount;

	return (
		<div className="bg-white rounded-lg p-6 shadow-sm space-y-5">
			<h3 className="text-lg font-semibold text-text-main">
				Composición del Personal
			</h3>

			{/* Tipo de empleado */}
			<div>
				<p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">
					Tipo de empleado
				</p>
				<div className="flex gap-6">
					<div>
						<p className="text-xl font-bold text-green-600">{operativos}</p>
						<p className="text-xs text-text-secondary">Operativos</p>
					</div>
					<div>
						<p className="text-xl font-bold text-blue-600">{administrativos}</p>
						<p className="text-xs text-text-secondary">Administrativos</p>
					</div>
					<div>
						<p className="text-xl font-bold text-gray-400">{cesados}</p>
						<p className="text-xs text-text-secondary">Cesados</p>
					</div>
				</div>
			</div>

			{/* Distribución por sexo */}
			<div>
				<p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">
					Distribución por sexo
				</p>
				<p className="text-xs text-text-secondary mb-1.5">
					Masculino {mPct}% · Femenino {fPct}%
					{noEspec > 0 ? ` · N/E ${nePct}%` : ''}
				</p>
				<div className="h-2 bg-gray-100 rounded-full overflow-hidden flex">
					<div
						className="bg-blue-500 h-full"
						style={{ width: `${mPct}%` }}
					/>
					<div
						className="bg-pink-400 h-full"
						style={{ width: `${fPct}%` }}
					/>
					{nePct > 0 && (
						<div
							className="bg-gray-300 h-full"
							style={{ width: `${nePct}%` }}
						/>
					)}
				</div>
			</div>

			{/* Top 5 áreas */}
			<div>
				<p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">
					Top 5 áreas (activos)
				</p>
				<div className="space-y-1.5">
					{topAreas.map(([area, count]) => (
						<div key={area} className="flex items-center gap-2">
							<p className="text-xs text-text-main w-28 truncate" title={area}>
								{area}
							</p>
							<div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
								<div
									className="bg-primary h-full rounded-full"
									style={{ width: `${(count / maxArea) * 100}%` }}
								/>
							</div>
							<p className="text-xs font-medium text-text-main w-5 text-right">
								{count}
							</p>
						</div>
					))}
					{topAreas.length === 0 && (
						<p className="text-xs text-text-secondary">Sin datos</p>
					)}
				</div>
			</div>

			{/* Sistema pensional */}
			<div>
				<p className="text-xs font-medium text-text-secondary uppercase tracking-wide mb-2">
					Sistema pensional
				</p>
				<div className="flex gap-6">
					<div>
						<span className="text-base font-bold text-text-main">
							{afpCount}
						</span>
						<span className="text-xs text-text-secondary ml-1">en AFP</span>
					</div>
					<div>
						<span className="text-base font-bold text-text-main">
							{snpCount}
						</span>
						<span className="text-xs text-text-secondary ml-1">en SNP</span>
					</div>
				</div>
			</div>
		</div>
	);
}
