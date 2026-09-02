'use client';

import { useMemo, useCallback, useRef, useState } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { ColDef, ColGroupDef, ModuleRegistry, AllCommunityModule, ValueFormatterParams } from 'ag-grid-community';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Download, Upload, Loader2, UserPlus, UserX } from 'lucide-react';
import {
	useMatrizPorTipo,
	useDescargarExcel,
	useActualizacionMasiva,
	useCrearEmpleadosMasivamente,
} from '@/modules/rrhh/hooks/useMatrizEmpleados';
import { CrearEmpleadoModal } from './CrearEmpleadoModal';
import { CesarEmpleadoModal } from './CesarEmpleadoModal';
import { FullPageLoading } from '@/components/ui/loading-spinner';
import { EmpleadoMatriz, TipoEmpleado } from '@/lib/api';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

ModuleRegistry.registerModules([AllCommunityModule]);

const StatusCellRenderer = ({ value }: { value: string }) => {
	const variant =
		value === 'PLANILLA'
			? 'default'
			: value === 'ACTIVO'
			? 'secondary'
			: 'outline';
	return <Badge variant={variant}>{value}</Badge>;
};

const BooleanCellRenderer = ({ value }: { value: string | boolean }) => {
	const isTrue = value === 'X' || value === true;
	return (
		<div className="flex justify-center">
			<div
				className={`w-4 h-4 rounded-full ${
					isTrue ? 'bg-green-500' : 'bg-red-300'
				}`}
			/>
		</div>
	);
};

const CurrencyFormatter = (params: ValueFormatterParams) => {
	if (params.value === null || params.value === undefined || params.value === '') {
		return '-';
	}
	const numValue = typeof params.value === 'string' ? parseFloat(params.value) : params.value;
	if (isNaN(numValue)) {
		return params.value;
	}
	return `S/ ${numValue.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
};

const PercentageFormatter = (params: ValueFormatterParams) => {
	if (params.value === null || params.value === undefined || params.value === '') {
		return '-';
	}
	const numValue = typeof params.value === 'string' ? parseFloat(params.value) : params.value;
	if (isNaN(numValue)) {
		return params.value;
	}
	return `${numValue.toFixed(2)}%`;
};

interface MatrizEmpleadosGridProps {
	tipoInicial?: TipoEmpleado;
}

export function MatrizEmpleadosGrid({
	tipoInicial = 'OPERATIVO',
}: MatrizEmpleadosGridProps) {
	const [tipoSeleccionado, setTipoSeleccionado] =
		useState<TipoEmpleado>(tipoInicial);
	const [showCrearModal, setShowCrearModal] = useState(false);
	const [showCesarModal, setShowCesarModal] = useState(false);
	const { data, isLoading, error, refetch, isFetching } =
		useMatrizPorTipo(tipoSeleccionado);
	const descargarExcel = useDescargarExcel();
	const actualizacionMasiva = useActualizacionMasiva();
	const crearMasiva = useCrearEmpleadosMasivamente();
	const gridRef = useRef<AgGridReact>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const fileInputCreacionRef = useRef<HTMLInputElement>(null);

	const esCesado = tipoSeleccionado === 'CESADO';

	const columnDefs = useMemo<(ColDef<EmpleadoMatriz> | ColGroupDef<EmpleadoMatriz>)[]>(() => {
		const baseColumns: (ColDef<EmpleadoMatriz> | ColGroupDef<EmpleadoMatriz>)[] = [
			{
				headerName: 'INFORMACION PERSONAL',
				children: [
					{
						field: 'estado',
						headerName: 'Estado',
						width: 100,
						pinned: 'left',
						cellRenderer: StatusCellRenderer,
						filter: true,
					},
					{
						field: 'dni',
						headerName: 'DNI',
						width: 100,
						pinned: 'left',
					},
					{
						field: 'apellido_paterno',
						headerName: 'Apellido Paterno',
						width: 140,
					},
					{
						field: 'apellido_materno',
						headerName: 'Apellido Materno',
						width: 140,
					},
					{
						field: 'nombres',
						headerName: 'Nombres',
						width: 160,
					},
					{
						field: 'fecha_nacimiento',
						headerName: 'Fecha Nacimiento',
						width: 130,
					},
					{
						field: 'sexo',
						headerName: 'Sexo',
						width: 70,
					},
					{
						field: 'estado_civil',
						headerName: 'Estado Civil',
						width: 120,
					},
					{
						field: 'nacionalidad',
						headerName: 'Nacionalidad',
						width: 120,
					},
				],
			},
			{
				headerName: 'INFORMACION LABORAL',
				children: [
					{
						field: 'cargo_ocupacion',
						headerName: 'Cargo',
						width: 200,
					},
					{
						field: 'area',
						headerName: 'Area',
						width: 140,
						filter: true,
					},
					{
						field: 'ubicacion',
						headerName: 'Ubicacion',
						width: 180,
					},
					{
						field: 'turno',
						headerName: 'Turno',
						width: 100,
					},
					{
						field: 'fecha_ingreso',
						headerName: 'Fecha Ingreso',
						width: 120,
					},
					{
						field: 'fecha_ingreso_planilla',
						headerName: 'Ingreso Planilla',
						width: 130,
					},
					{
						field: 'cargo_politica_salarial',
						headerName: 'Cargo Politica Salarial',
						width: 200,
					},
				],
			},
			{
				headerName: 'CONTACTO',
				children: [
					{
						field: 'direccion',
						headerName: 'Direccion',
						width: 250,
					},
					{
						field: 'movil',
						headerName: 'Movil',
						width: 120,
					},
				],
			},
			{
				headerName: 'INFORMACION SALARIAL',
				children: [
					{
						field: 'remuneracion_basico',
						headerName: 'Remuneracion Basico',
						width: 160,
						type: 'numericColumn',
						valueFormatter: CurrencyFormatter,
					},
					{
						field: 'asignacion_familiar',
						headerName: 'Asignacion Familiar',
						width: 160,
						type: 'numericColumn',
						valueFormatter: CurrencyFormatter,
					},
				],
			},
			{
				headerName: 'FONDOS DE PENSION',
				children: [
					{
						field: 'afp',
						headerName: 'AFP',
						width: 120,
					},
					{
						field: 'scui_spp',
						headerName: 'SCUI - SPP',
						width: 140,
					},
					{
						field: 'comision',
						headerName: 'Comision',
						width: 110,
						type: 'numericColumn',
						valueFormatter: PercentageFormatter,
					},
					{
						field: 'fi_spp',
						headerName: 'F.I SPP',
						width: 100,
					},
				],
			},
			{
				headerName: 'INFORMACION BANCARIA',
				children: [
					{
						field: 'banco_cuenta_haberes',
						headerName: 'Banco Cuenta Haberes',
						width: 170,
					},
					{
						field: 'cuenta_haberes',
						headerName: 'Cuenta Haberes',
						width: 160,
					},
					{
						field: 'cci_cuenta_haberes',
						headerName: 'CCI Cuenta Haberes',
						width: 180,
					},
					{
						field: 'banco_cts',
						headerName: 'Banco CTS',
						width: 130,
					},
					{
						field: 'cuenta_cts',
						headerName: 'Cuenta CTS',
						width: 160,
					},
					{
						field: 'cci_cts',
						headerName: 'CCI CTS',
						width: 180,
					},
				],
			},
			{
				headerName: 'DOCUMENTACION',
				children: [
					{
						field: 'f_16_ficha_registral',
						headerName: 'F16',
						width: 60,
						cellRenderer: BooleanCellRenderer,
					},
					{
						field: 'decl_jurada_domicilio',
						headerName: 'Decl. Jurada',
						width: 90,
						cellRenderer: BooleanCellRenderer,
					},
					{
						field: 'copia_dni',
						headerName: 'Copia DNI',
						width: 120,
					},
					{
						field: 'copia_brevete',
						headerName: 'Brevete',
						width: 100,
					},
					{
						field: 'fecha_vencimiento_brevete',
						headerName: 'Venc. Brevete',
						width: 120,
					},
					{
						field: 'carnet_sanidad',
						headerName: 'Carnet Sanidad',
						width: 120,
					},
					{
						field: 'ante_policiales_fecha_emision',
						headerName: 'Ant. Policiales',
						width: 120,
					},
					{
						field: 'ante_penales_fecha_emision',
						headerName: 'Ant. Penales',
						width: 120,
					},
					{
						field: 'ante_judiciales_fecha_emision',
						headerName: 'Ant. Judiciales',
						width: 120,
					},
					{
						field: 'curriculum_vitae',
						headerName: 'CV',
						width: 60,
						cellRenderer: BooleanCellRenderer,
					},
					{
						field: 'alta_sunat',
						headerName: 'SUNAT',
						width: 70,
						cellRenderer: BooleanCellRenderer,
					},
					{
						field: 'dni_hijos',
						headerName: 'DNI Hijos',
						width: 80,
						cellRenderer: BooleanCellRenderer,
					},
					{
						field: 'certificados',
						headerName: 'Certificados',
						width: 200,
					},
					{
						field: 'anexo_ii_contrato',
						headerName: 'Anexo II',
						width: 80,
						cellRenderer: BooleanCellRenderer,
					},
				],
			},
			{
				headerName: 'CONTRATOS',
				children: [
					{
						field: 'tipo_contrato',
						headerName: 'Tipo Contrato',
						width: 130,
					},
					{
						field: 'vencimiento_contrato',
						headerName: 'Vencimiento',
						width: 120,
					},
					{
						field: 'contrato_1',
						headerName: 'Contrato 1',
						width: 120,
					},
					{
						field: 'contrato_2',
						headerName: 'Contrato 2',
						width: 120,
					},
					{
						field: 'contrato_3',
						headerName: 'Contrato 3',
						width: 120,
					},
					{
						field: 'observacion',
						headerName: 'Observaciones',
						width: 200,
					},
				],
			},
		];

		if (esCesado) {
			baseColumns.push({
				headerName: 'INFORMACION DE CESE',
				children: [
					{
						field: 'fecha_ceses',
						headerName: 'Fecha Cese',
						width: 120,
						cellStyle: { backgroundColor: '#fee', color: '#c00' },
					},
					{
						field: 'periodo_inicio',
						headerName: 'Inicio Periodo',
						width: 130,
						cellStyle: { backgroundColor: '#fff8e1', color: '#7c5d00' },
					},
					{
						field: 'periodo_fin',
						headerName: 'Fin Periodo',
						width: 130,
						cellStyle: { backgroundColor: '#fff8e1', color: '#7c5d00' },
					},
				],
			});
		} else {
			baseColumns.push({
				headerName: 'HIJOS POR RANGO DE EDAD',
				children: [
					{
						field: '0_3',
						headerName: '0-3 anos',
						width: 80,
						type: 'numericColumn',
					},
					{
						field: '3_6',
						headerName: '3-6 anos',
						width: 80,
						type: 'numericColumn',
					},
					{
						field: '6_9',
						headerName: '6-9 anos',
						width: 80,
						type: 'numericColumn',
					},
					{
						field: '9_12',
						headerName: '9-12 anos',
						width: 80,
						type: 'numericColumn',
					},
				],
			});
		}

		return baseColumns;
	}, [esCesado]);

	const defaultColDef = useMemo(
		() => ({
			sortable: true,
			resizable: true,
			filter: true,
			floatingFilter: true,
		}),
		[]
	);

	const handleRefresh = useCallback(() => {
		refetch();
	}, [refetch]);

	const handleExportExcel = useCallback(() => {
		descargarExcel.mutate(tipoSeleccionado);
	}, [descargarExcel, tipoSeleccionado]);

	const handleActualizacionMasiva = useCallback(() => {
		fileInputRef.current?.click();
	}, []);

	const handleCreacionMasiva = useCallback(() => {
		fileInputCreacionRef.current?.click();
	}, []);

	const handleFileChangeCreacion = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			const file = event.target.files?.[0];
			if (file) {
				crearMasiva.mutate({ archivo: file, tipo: tipoSeleccionado }, {
					onSuccess: (data) => {
						const d = data.data;
						let msg = `Carga completada!\n\nCreados: ${d.exitosos}\nCon errores: ${d.con_errores}\nDuplicados en archivo: ${d.dni_duplicados_en_archivo}\nYa existían en BD: ${d.dni_duplicados_en_bd}`;
						if (d.detalle_dni_duplicados_en_archivo.length > 0) {
							msg += `\n\nDNIs duplicados en archivo:\n${d.detalle_dni_duplicados_en_archivo.map((dni) => `  • ${dni}`).join('\n')}`;
						}
						if (d.con_errores > 0) {
							const errores = d.detalles
								.filter((det) => !det.creado)
								.map((det) => `  • Fila ${det.fila_excel} | ${det.dni} | ${det.nombre_completo.trim()} → ${det.errores.join(', ')}`)
								.join('\n');
							msg += `\n\nDetalle de errores:\n${errores}`;
						}
						alert(msg);
					},
					onError: (error) => {
						alert(`Error en la carga masiva: ${error.message}`);
					},
				});
				if (fileInputCreacionRef.current) {
					fileInputCreacionRef.current.value = '';
				}
			}
		},
		[crearMasiva, tipoSeleccionado]
	);

	const handleFileChange = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			const file = event.target.files?.[0];
			if (file) {
				actualizacionMasiva.mutate(
					{ tipo: tipoSeleccionado, archivo: file },
					{
						onSuccess: (data) => {
							const errores = data.data.detalles
								.filter((detalle) => detalle.errores.length > 0)
								.slice(0, 10)
								.map(
									(detalle) =>
										`- ${detalle.dni || 'Sin DNI'}: ${detalle.errores.join(', ')}`
								)
								.join('\n');

							alert(
								`Actualizacion exitosa!\n\nRegistros procesados: ${data.data.total_procesados}\nRegistros actualizados: ${data.data.exitosos}\nRegistros sin cambios: ${data.data.sin_cambios}\nRegistros con errores: ${data.data.con_errores}${errores ? `\n\nPrimeros errores:\n${errores}` : ''}`
							);
							refetch();
						},
						onError: (error) => {
							alert(`Error en la actualizacion: ${error.message}`);
						},
					}
				);
				if (fileInputRef.current) {
					fileInputRef.current.value = '';
				}
			}
		},
		[actualizacionMasiva, tipoSeleccionado]
	);

	if (isLoading) {
		return <FullPageLoading text="Cargando matriz de empleados..." />;
	}

	if (error) {
		return (
			<div className="bg-white rounded-lg p-8 shadow-sm text-center">
				<div className="text-alert mb-4">
					<p className="text-lg font-medium">Error al cargar los datos</p>
					<p className="text-sm text-text-secondary mt-2">
						{error.message || 'Ha ocurrido un error inesperado'}
					</p>
				</div>
				<Button onClick={handleRefresh} variant="outline">
					<RefreshCw className="mr-2 h-4 w-4" />
					Reintentar
				</Button>
			</div>
		);
	}

	const empleados = data?.data?.empleados || [];
	const totalEmpleados = data?.data?.totalEmpleados || 0;

	return (
		<div className="space-y-4">
			<div className="flex justify-between items-center">
				<div>
					<div className="flex gap-2 mb-2">
						<Button
							onClick={() => setTipoSeleccionado('OPERATIVO')}
							variant={tipoSeleccionado === 'OPERATIVO' ? 'default' : 'outline'}
							size="sm"
						>
							Operativos
						</Button>
						<Button
							onClick={() => setTipoSeleccionado('ADMINISTRATIVO')}
							variant={
								tipoSeleccionado === 'ADMINISTRATIVO' ? 'default' : 'outline'
							}
							size="sm"
						>
							Administrativos
						</Button>
						<Button
							onClick={() => setTipoSeleccionado('CESADO')}
							variant={tipoSeleccionado === 'CESADO' ? 'default' : 'outline'}
							size="sm"
						>
							Cesados
						</Button>
					</div>
					<h2 className="text-xl font-semibold text-text-main">
						Matriz de Empleados - {tipoSeleccionado}
					</h2>
					<p className="text-sm text-text-secondary">
						{totalEmpleados} empleado{totalEmpleados !== 1 ? 's' : ''}{' '}
						registrado{totalEmpleados !== 1 ? 's' : ''}
					</p>
				</div>
				<div className="flex gap-2 flex-wrap">
					<Button
						onClick={handleRefresh}
						disabled={isFetching}
						variant="outline"
						size="sm"
					>
						<RefreshCw
							className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
						/>
						Actualizar
					</Button>
					<Button
						onClick={handleExportExcel}
						disabled={descargarExcel.isPending}
						variant="outline"
						size="sm"
					>
						{descargarExcel.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Download className="mr-2 h-4 w-4" />
						)}
						Exportar Excel
					</Button>
					<Button
						onClick={handleActualizacionMasiva}
						disabled={actualizacionMasiva.isPending}
						variant="outline"
						size="sm"
					>
						{actualizacionMasiva.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Upload className="mr-2 h-4 w-4" />
						)}
						Actualiz. Masiva
					</Button>
				<Button
						onClick={handleCreacionMasiva}
						disabled={crearMasiva.isPending}
						variant="outline"
						size="sm"
					>
						{crearMasiva.isPending ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Upload className="mr-2 h-4 w-4" />
						)}
						Carga Inicial
					</Button>
				<div className="w-px bg-gray-200 mx-1" />
				<Button
						onClick={() => setShowCrearModal(true)}
						variant="default"
						size="sm"
					>
						<UserPlus className="mr-2 h-4 w-4" />
						Nuevo Empleado
					</Button>
					<Button
						onClick={() => setShowCesarModal(true)}
						variant="destructive"
						size="sm"
					>
						<UserX className="mr-2 h-4 w-4" />
						Cesar Empleado
					</Button>
					<input
						ref={fileInputRef}
						type="file"
						accept=".xlsx,.xls"
						onChange={handleFileChange}
						style={{ display: 'none' }}
					/>
					<input
						ref={fileInputCreacionRef}
						type="file"
						accept=".xlsx,.xls,.csv"
						onChange={handleFileChangeCreacion}
						style={{ display: 'none' }}
					/>
				</div>
			</div>

			<div className="bg-white rounded-lg shadow-sm">
				<div
					className="ag-theme-alpine"
					style={{ height: '600px', width: '100%' }}
				>
					<AgGridReact
						ref={gridRef}
						theme="legacy"
						rowData={empleados}
						columnDefs={columnDefs}
						defaultColDef={defaultColDef}
						animateRows={true}
						rowSelection="multiple"
						suppressRowClickSelection={true}
						enableCellTextSelection={true}
						ensureDomOrder={true}
						className="rounded-lg"
					/>
				</div>
			</div>

			<div className="text-sm text-text-secondary text-center py-2">
				Ultima actualizacion:{' '}
				{data?.timestamp
					? new Date(data.timestamp).toLocaleString('es-PE')
					: 'No disponible'}
			</div>

			{showCrearModal && (
				<CrearEmpleadoModal
					tipoInicial={tipoSeleccionado !== 'CESADO' ? tipoSeleccionado : 'OPERATIVO'}
					onClose={() => setShowCrearModal(false)}
				/>
			)}
			{showCesarModal && (
				<CesarEmpleadoModal onClose={() => setShowCesarModal(false)} />
			)}
		</div>
	);
}
