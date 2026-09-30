'use client'

import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useForm } from 'react-hook-form'
import { X, Scale, Search, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  useBuscarEmpleadoParaDescuento,
  useCrearDescuentoJudicial,
  useActualizarDescuentoJudicial,
} from '@/modules/rrhh/hooks/useDescuentosJudiciales'
import type { DescuentoJudicialRow, TipoDescuento, EmpleadoInfoParaDescuento } from '@/lib/api/rrhh'

interface FormData {
  dni: string
  demandante: string
  motivo: string
  tipo: TipoDescuento
  monto: string
  porcentaje: string
  observaciones: string
}

interface Props {
  mes: number
  anio: number
  editando?: DescuentoJudicialRow | null
  onClose: () => void
}

export function DescuentoJudicialModal({ mes, anio, editando, onClose }: Props) {
  const [mounted, setMounted] = useState(false)
  const [empleado, setEmpleado] = useState<EmpleadoInfoParaDescuento | null>(null)
  const [errorBanner, setErrorBanner] = useState('')

  const buscarEmpleado = useBuscarEmpleadoParaDescuento()
  const crearDescuento = useCrearDescuentoJudicial()
  const actualizarDescuento = useActualizarDescuentoJudicial()

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      dni: '',
      demandante: '',
      motivo: '',
      tipo: 'FIJO',
      monto: '',
      porcentaje: '',
      observaciones: '',
    },
  })

  const tipo = watch('tipo')

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (editando) {
      reset({
        dni: editando.dni,
        demandante: editando.demandante,
        motivo: editando.motivo,
        tipo: editando.tipo,
        monto: editando.monto != null ? String(editando.monto) : '',
        porcentaje: editando.porcentaje != null ? String(editando.porcentaje) : '',
        observaciones: editando.observaciones ?? '',
      })
      setEmpleado({
        id: editando.empleado_id ?? 0,
        dni: editando.dni,
        nombres_apellidos: editando.nombres_apellidos,
        cargo: editando.cargo,
        area: editando.area,
        ingreso_bruto_referencia: null,
        monto_sugerido_25: null,
      })
    }
  }, [editando, reset])

  const handleBuscarEmpleado = useCallback(async () => {
    const dni = watch('dni').trim()
    if (!/^\d{7,8}$/.test(dni)) {
      setErrorBanner('Ingrese un DNI válido (7 u 8 dígitos).')
      return
    }
    setErrorBanner('')
    try {
      const result = await buscarEmpleado.mutateAsync({ dni, mes, anio })
      setEmpleado(result)
      if (result.monto_sugerido_25 != null && tipo === 'FIJO' && !watch('monto')) {
        setValue('monto', String(result.monto_sugerido_25))
      }
    } catch {
      setErrorBanner('No se encontró empleado con ese DNI.')
      setEmpleado(null)
    }
  }, [watch, mes, anio, buscarEmpleado, tipo, setValue])

  const handleTipoChange = (nuevoTipo: TipoDescuento) => {
    setValue('tipo', nuevoTipo)
    if (nuevoTipo === 'FIJO' && empleado?.monto_sugerido_25 != null && !watch('monto')) {
      setValue('monto', String(empleado.monto_sugerido_25))
    }
  }

  const onSubmit = async (data: FormData) => {
    setErrorBanner('')
    try {
      if (editando) {
        await actualizarDescuento.mutateAsync({
          id: editando.id,
          data: {
            demandante: data.demandante,
            motivo: data.motivo,
            tipo: data.tipo,
            monto: data.tipo === 'FIJO' ? Number(data.monto) : undefined,
            porcentaje: data.tipo === 'PORCENTAJE' ? Number(data.porcentaje) : undefined,
            observaciones: data.observaciones || undefined,
          },
        })
      } else {
        await crearDescuento.mutateAsync({
          dni: data.dni.trim(),
          mes,
          anio,
          demandante: data.demandante,
          motivo: data.motivo,
          tipo: data.tipo,
          monto: data.tipo === 'FIJO' ? Number(data.monto) : undefined,
          porcentaje: data.tipo === 'PORCENTAJE' ? Number(data.porcentaje) : undefined,
          observaciones: data.observaciones || undefined,
        })
      }
      onClose()
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al guardar descuento judicial.')
    }
  }

  const isPending = crearDescuento.isPending || actualizarDescuento.isPending

  if (!mounted) return null

  const modal = (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-50 rounded-lg">
              <Scale className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-main">
                {editando ? 'Editar Descuento Judicial' : 'Nuevo Descuento Judicial'}
              </h2>
              <p className="text-sm text-text-secondary">
                Período: {String(mes).padStart(2, '0')}/{anio}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-text-secondary">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          {errorBanner && (
            <div className="flex items-start gap-3 rounded-xl border p-3 bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{errorBanner}</p>
              <button onClick={() => setErrorBanner('')} className="ml-auto opacity-60 hover:opacity-100 text-sm">✕</button>
            </div>
          )}

          {/* Búsqueda de empleado */}
          {!editando && (
            <div className="border border-gray-200 rounded-lg p-4 space-y-3">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">Empleado</p>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    {...register('dni', {
                      required: 'DNI requerido',
                      pattern: { value: /^\d{7,8}$/, message: 'DNI debe tener 7 u 8 dígitos' },
                    })}
                    placeholder="DNI del empleado"
                    maxLength={8}
                  />
                  {errors.dni && <p className="text-xs text-alert mt-1">{errors.dni.message}</p>}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBuscarEmpleado}
                  disabled={buscarEmpleado.isPending}
                >
                  {buscarEmpleado.isPending
                    ? <Loader2 className="h-4 w-4 animate-spin" />
                    : <Search className="h-4 w-4" />}
                  Buscar
                </Button>
              </div>

              {empleado && (
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-main truncate">{empleado.nombres_apellidos}</p>
                    <p className="text-xs text-text-secondary">{empleado.cargo} — {empleado.area}</p>
                    {empleado.monto_sugerido_25 != null && (
                      <p className="text-xs text-green-700 mt-0.5">
                        Referencia bruto: S/ {empleado.ingreso_bruto_referencia?.toFixed(2)} → 25% sugerido: S/ {empleado.monto_sugerido_25.toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Datos del descuento */}
          <div className="border border-gray-200 rounded-lg p-4 space-y-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">Datos de la orden judicial</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Demandante *</label>
                <Input
                  {...register('demandante', { required: 'Demandante requerido' })}
                  placeholder="Nombre del demandante"
                />
                {errors.demandante && <p className="text-xs text-alert mt-1">{errors.demandante.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Motivo *</label>
                <Input
                  {...register('motivo', { required: 'Motivo requerido' })}
                  placeholder="Ej: Alimentos, Embargo"
                />
                {errors.motivo && <p className="text-xs text-alert mt-1">{errors.motivo.message}</p>}
              </div>
            </div>

            {/* Tipo de descuento */}
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-2">Tipo de descuento *</label>
              <div className="flex gap-2">
                {(['FIJO', 'PORCENTAJE'] as TipoDescuento[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleTipoChange(t)}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                      tipo === t
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-white text-text-secondary border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {t === 'FIJO' ? 'Monto Fijo (S/)' : 'Porcentaje (%)'}
                  </button>
                ))}
              </div>
            </div>

            {tipo === 'FIJO' ? (
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Monto (S/) *
                  {empleado?.monto_sugerido_25 != null && (
                    <span className="ml-2 text-green-600 cursor-pointer hover:underline" onClick={() => setValue('monto', String(empleado.monto_sugerido_25))}>
                      usar sugerido: S/ {empleado.monto_sugerido_25.toFixed(2)}
                    </span>
                  )}
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('monto', {
                    required: tipo === 'FIJO' ? 'Monto requerido' : false,
                    min: { value: 0.01, message: 'Monto debe ser mayor a 0' },
                  })}
                  placeholder="0.00"
                />
                {errors.monto && <p className="text-xs text-alert mt-1">{errors.monto.message}</p>}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Porcentaje (%) *</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  {...register('porcentaje', {
                    required: tipo === 'PORCENTAJE' ? 'Porcentaje requerido' : false,
                    min: { value: 0.01, message: 'Porcentaje debe ser mayor a 0' },
                    max: { value: 100, message: 'Porcentaje no puede exceder 100' },
                  })}
                  placeholder="25.00"
                />
                {errors.porcentaje && <p className="text-xs text-alert mt-1">{errors.porcentaje.message}</p>}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Observaciones</label>
              <Input
                {...register('observaciones')}
                placeholder="Observaciones adicionales (opcional)"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex-shrink-0">
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit(onSubmit)}
              disabled={isPending || (!editando && !empleado)}
              className="bg-orange-500 hover:bg-orange-600 text-white"
            >
              {isPending
                ? <><Loader2 className="h-4 w-4 animate-spin mr-1" /> Guardando...</>
                : editando ? 'Guardar cambios' : 'Crear descuento'
              }
            </Button>
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
