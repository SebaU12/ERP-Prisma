'use client';

import { useState } from 'react';
import {
	FolderOpen,
	Plus,
	Pencil,
	Trash2,
	Wifi,
	WifiOff,
	Loader2,
	Check,
	X,
	RefreshCw,
	HardDrive,
	ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	useConfiguraciones,
	useCrearConfiguracion,
	useActualizarConfiguracion,
	useEliminarConfiguracion,
	useVerificarConexionDrive,
} from '@/modules/rrhh/hooks/useTareo';
import type { TareoConfiguracion } from '@/lib/api';

// ─── Inline form for create / edit ───────────────────────────────────────────

interface ConfigFormProps {
	initial?: TareoConfiguracion;
	onSave: (data: { drive_folder_id: string; patron_archivo: string; activo: boolean }) => void;
	onCancel: () => void;
	isPending: boolean;
}

function ConfigForm({ initial, onSave, onCancel, isPending }: ConfigFormProps) {
	const [folderId, setFolderId] = useState(initial?.drive_folder_id ?? '');
	const [patron, setPatron] = useState(initial?.patron_archivo ?? (initial ? '' : '.*\\.(xlsx|XLSX)$'));
	const [activo, setActivo] = useState(initial?.activo ?? true);
	const [err, setErr] = useState('');

	const handleSave = () => {
		if (!folderId.trim()) {
			setErr('El ID de carpeta de Drive es requerido');
			return;
		}
		if (!/^[a-zA-Z0-9_-]+$/.test(folderId.trim())) {
			setErr('El ID de Drive solo puede contener letras, números, guiones y guiones bajos');
			return;
		}
		setErr('');
		onSave({ drive_folder_id: folderId.trim(), patron_archivo: patron.trim(), activo });
	};

	return (
		<div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-4">
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div className="sm:col-span-2">
					<label className="block text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1.5">
						ID de Carpeta Google Drive *
					</label>
					<div className="flex items-center gap-2 h-10 rounded-md border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
						<HardDrive className="h-4 w-4 text-text-secondary flex-shrink-0" />
						<input
							value={folderId}
							onChange={(e) => {
								setFolderId(e.target.value);
								setErr('');
							}}
							placeholder="ej. 1AbCdEfGhIjKlMnOpQrStUvWxYz"
							className="flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-muted-foreground"
						/>
					</div>
					{err && <p className="text-xs text-alert mt-1">{err}</p>}
					<p className="text-xs text-text-secondary mt-1">
						Puedes encontrar el ID en la URL de la carpeta de Google Drive
					</p>
				</div>

				<div>
					<label className="block text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1.5">
						Patrón de archivo (regex)
					</label>
					<Input
						value={patron}
						onChange={(e) => setPatron(e.target.value)}
						placeholder="ej. TAREO.*\.(xlsx|XLSX)$"
						className="font-mono text-sm"
					/>
					<p className="text-xs text-text-secondary mt-1">
						Expresión regular para filtrar archivos. Dejar vacío para aceptar todos los .xlsx
					</p>
				</div>

				<div>
					<label className="block text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1.5">
						Estado
					</label>
					<button
						type="button"
						onClick={() => setActivo((v) => !v)}
						className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
							activo
								? 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'
								: 'bg-gray-50 border-gray-300 text-gray-500 hover:bg-gray-100'
						}`}
					>
						<div
							className={`w-3 h-3 rounded-full ${activo ? 'bg-green-500' : 'bg-gray-400'}`}
						/>
						{activo ? 'Activo' : 'Inactivo'}
					</button>
				</div>
			</div>

			<div className="flex gap-2 pt-1">
				<Button type="button" size="sm" onClick={handleSave} disabled={isPending}>
					{isPending ? (
						<Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
					) : (
						<Check className="mr-2 h-3.5 w-3.5" />
					)}
					{initial ? 'Guardar cambios' : 'Crear configuración'}
				</Button>
				<Button
					type="button"
					size="sm"
					variant="outline"
					onClick={onCancel}
					disabled={isPending}
				>
					<X className="mr-2 h-3.5 w-3.5" />
					Cancelar
				</Button>
			</div>
		</div>
	);
}

// ─── Config row ───────────────────────────────────────────────────────────────

interface ConfigRowProps {
	config: TareoConfiguracion;
	onEdit: () => void;
	onDelete: () => void;
	onToggleActive: () => void;
	isDeleting: boolean;
	isToggling: boolean;
}

function ConfigRow({
	config,
	onEdit,
	onDelete,
	onToggleActive,
	isDeleting,
	isToggling,
}: ConfigRowProps) {
	return (
		<div
			className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${
				config.activo
					? 'border-primary/30 bg-primary/5'
					: 'border-gray-200 bg-white hover:bg-gray-50'
			}`}
		>
			{/* Active dot */}
			<div className="flex-shrink-0">
				<button
					type="button"
					onClick={onToggleActive}
					disabled={isToggling}
					title={config.activo ? 'Haz clic para desactivar' : 'Haz clic para activar'}
					className="flex items-center justify-center"
				>
					{isToggling ? (
						<Loader2 className="h-4 w-4 animate-spin text-text-secondary" />
					) : (
						<div
							className={`w-3 h-3 rounded-full transition-colors ${
								config.activo ? 'bg-green-500' : 'bg-gray-300 hover:bg-gray-400'
							}`}
						/>
					)}
				</button>
			</div>

			{/* ID badge */}
			<span className="text-xs text-text-secondary font-mono w-6 flex-shrink-0">
				#{config.id}
			</span>

			{/* Drive folder ID */}
			<div className="flex items-center gap-2 flex-1 min-w-0">
				<FolderOpen className="h-4 w-4 text-text-secondary flex-shrink-0" />
				<span className="font-mono text-sm text-text-main truncate" title={config.drive_folder_id}>
					{config.drive_folder_id}
				</span>
			</div>

			{/* Patron */}
			{config.patron_archivo ? (
				<span className="hidden sm:block font-mono text-xs text-text-secondary bg-gray-100 px-2 py-0.5 rounded truncate max-w-[180px]">
					{config.patron_archivo}
				</span>
			) : (
				<span className="hidden sm:block text-xs text-text-secondary italic">sin patrón</span>
			)}

			{/* Status badge */}
			<span
				className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
					config.activo
						? 'bg-green-100 text-green-700'
						: 'bg-gray-100 text-gray-500'
				}`}
			>
				{config.activo ? 'ACTIVO' : 'INACTIVO'}
			</span>

			{/* Actions */}
			<div className="flex gap-1 flex-shrink-0">
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8 text-text-secondary hover:text-primary"
					onClick={onEdit}
					title="Editar"
				>
					<Pencil className="h-3.5 w-3.5" />
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8 text-text-secondary hover:text-destructive"
					onClick={onDelete}
					disabled={isDeleting}
					title="Eliminar"
				>
					{isDeleting ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : (
						<Trash2 className="h-3.5 w-3.5" />
					)}
				</Button>
			</div>
		</div>
	);
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function TareoConfiguracionPanel() {
	const { data, isLoading, error, refetch, isFetching } = useConfiguraciones();
	const crearConfig = useCrearConfiguracion();
	const actualizarConfig = useActualizarConfiguracion();
	const eliminarConfig = useEliminarConfiguracion();
	const verificarDrive = useVerificarConexionDrive();

	const [showCreate, setShowCreate] = useState(false);
	const [editingId, setEditingId] = useState<number | null>(null);
	const [deletingId, setDeletingId] = useState<number | null>(null);
	const [togglingId, setTogglingId] = useState<number | null>(null);
	const [driveStatus, setDriveStatus] = useState<'idle' | 'ok' | 'error'>('idle');

	const configuraciones = data?.data ?? [];

	const handleVerificarDrive = () => {
		setDriveStatus('idle');
		verificarDrive.mutate(undefined, {
			onSuccess: (res) => setDriveStatus(res.data.conectado ? 'ok' : 'error'),
			onError: () => setDriveStatus('error'),
		});
	};

	const handleCreate = (values: {
		drive_folder_id: string;
		patron_archivo: string;
		activo: boolean;
	}) => {
		crearConfig.mutate(
			{
				drive_folder_id: values.drive_folder_id,
				...(values.patron_archivo ? { patron_archivo: values.patron_archivo } : {}),
				activo: values.activo,
			},
			{ onSuccess: () => setShowCreate(false) }
		);
	};

	const handleUpdate = (
		id: number,
		values: { drive_folder_id: string; patron_archivo: string; activo: boolean }
	) => {
		actualizarConfig.mutate(
			{
				id,
				data: {
					drive_folder_id: values.drive_folder_id,
					patron_archivo: values.patron_archivo || undefined,
					activo: values.activo,
				},
			},
			{ onSuccess: () => setEditingId(null) }
		);
	};

	const handleDelete = (id: number) => {
		if (!confirm(`¿Eliminar configuración #${id}? Esta acción no se puede deshacer.`)) return;
		setDeletingId(id);
		eliminarConfig.mutate(id, { onSettled: () => setDeletingId(null) });
	};

	const handleToggleActive = (config: TareoConfiguracion) => {
		setTogglingId(config.id);
		actualizarConfig.mutate(
			{ id: config.id, data: { activo: !config.activo } },
			{ onSettled: () => setTogglingId(null) }
		);
	};

	return (
		<div className="space-y-5">
			{/* Panel header */}
			<div className="flex items-center justify-between flex-wrap gap-3">
				<div>
					<p className="text-sm text-text-secondary">
						{configuraciones.length === 0
							? 'Sin configuraciones registradas'
							: `${configuraciones.length} configuración${configuraciones.length !== 1 ? 'es' : ''} registrada${configuraciones.length !== 1 ? 's' : ''}`}
					</p>
				</div>
				<div className="flex gap-2">
					{/* Drive connection badge */}
					<button
						type="button"
						onClick={handleVerificarDrive}
						disabled={verificarDrive.isPending}
						className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
							driveStatus === 'ok'
								? 'bg-green-50 border-green-300 text-green-700'
								: driveStatus === 'error'
								? 'bg-red-50 border-red-300 text-red-700'
								: 'bg-gray-50 border-gray-200 text-text-secondary hover:bg-gray-100'
						}`}
					>
						{verificarDrive.isPending ? (
							<Loader2 className="h-3.5 w-3.5 animate-spin" />
						) : driveStatus === 'ok' ? (
							<Wifi className="h-3.5 w-3.5" />
						) : driveStatus === 'error' ? (
							<WifiOff className="h-3.5 w-3.5" />
						) : (
							<ShieldCheck className="h-3.5 w-3.5" />
						)}
						{driveStatus === 'ok'
							? 'Drive conectado'
							: driveStatus === 'error'
							? 'Sin conexión'
							: 'Verificar Drive'}
					</button>

					<Button
						size="sm"
						variant="outline"
						onClick={() => refetch()}
						disabled={isFetching}
					>
						<RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
					</Button>

					<Button
						size="sm"
						onClick={() => {
							setShowCreate(true);
							setEditingId(null);
						}}
						disabled={showCreate}
					>
						<Plus className="mr-2 h-3.5 w-3.5" />
						Nueva configuración
					</Button>
				</div>
			</div>

			{/* Create form */}
			{showCreate && (
				<ConfigForm
					onSave={handleCreate}
					onCancel={() => setShowCreate(false)}
					isPending={crearConfig.isPending}
				/>
			)}

			{/* List */}
			{isLoading ? (
				<div className="flex items-center justify-center py-12 text-text-secondary">
					<Loader2 className="h-5 w-5 animate-spin mr-2" />
					Cargando configuraciones...
				</div>
			) : error ? (
				<div className="text-center py-8 text-alert text-sm">
					Error al cargar configuraciones. Revisa la conexión con el backend.
				</div>
			) : configuraciones.length === 0 && !showCreate ? (
				<div className="flex flex-col items-center justify-center py-12 text-text-secondary gap-3">
					<FolderOpen className="h-10 w-10 opacity-30" />
					<p className="text-sm">No hay configuraciones de tareo.</p>
					<Button
						size="sm"
						variant="outline"
						onClick={() => setShowCreate(true)}
					>
						<Plus className="mr-2 h-3.5 w-3.5" />
						Crear primera configuración
					</Button>
				</div>
			) : (
				<div className="space-y-2">
					{configuraciones.map((config) =>
						editingId === config.id ? (
							<ConfigForm
								key={config.id}
								initial={config}
								onSave={(values) => handleUpdate(config.id, values)}
								onCancel={() => setEditingId(null)}
								isPending={actualizarConfig.isPending}
							/>
						) : (
							<ConfigRow
								key={config.id}
								config={config}
								onEdit={() => {
									setEditingId(config.id);
									setShowCreate(false);
								}}
								onDelete={() => handleDelete(config.id)}
								onToggleActive={() => handleToggleActive(config)}
								isDeleting={deletingId === config.id}
								isToggling={togglingId === config.id}
							/>
						)
					)}
				</div>
			)}
		</div>
	);
}
