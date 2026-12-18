'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useForm } from 'react-hook-form'
import { X, Scale, Search, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMatrizEmpleados } from '@/modules/rrhh/hooks/useMatrizEmpleados'
import {
  useBuscarEmpleadoParaDescuento,
  useCrearDescuentoJudicial,
  useActualizarDescuentoJudicial,
} from '@/modules/rrhh/hooks/useDescuentosJudiciales'
import type { DescuentoJudicialRow, TipoDescuento, EmpleadoInfoParaDescuento } from '@/lib/api/rrhh'
import type { EmpleadoMatriz } from '@/lib/api'

interface FormData {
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
  const [dniSearch, setDniSearch] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<EmpleadoMatriz | null>(null)
  const [empleadoInfo, setEmpleadoInfo] = useState<EmpleadoInfoParaDescuento | null>(null)
  const [errorBanner, setErrorBanner] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)

  const { data: empleadosData } = useMatrizEmpleados()
  const buscarEmpleado = useBuscarEmpleadoParaDescuento()
  const crearDescuento = useCrearDescuentoJudicial()
  const actualizarDescuento = useActualizarDescuentoJudicial()

  const allEmpleados: EmpleadoMatriz[] = useMemo(
    () => empleadosData?.data?.empleados ?? [],
    [empleadosData]
  )

  const suggestions = useMemo(
    () =>
      dniSearch.length >= 1
        ? allEmpleados.filter((e) => e.dni.startsWith(dniSearch)).slice(0, 8)
        : [],
    [dniSearch, allEmpleados]
  )

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormData>({
    defaultValues: {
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
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (editando) {
      setDniSearch(editando.dni)
      reset({
        demandante: editando.demandante,
        motivo: editando.motivo,
        tipo: editando.tipo,
        monto: editando.monto != null ? String(editando.monto) : '',
        porcentaje: editando.porcentaje != null ? String(editando.porcentaje) : '',
        observaciones: editando.observaciones ?? '',
      })
    }
  }, [editando, reset])

  function handleDniChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.replace(/\D/g, '').slice(0, 8)
    setDniSearch(val)
    setSelectedEmployee(null)
    setEmpleadoInfo(null)
    setShowDropdown(val.length >= 1)
    setErrorBanner('')
  }

  async function handleSelect(emp: EmpleadoMatriz) {
    setDniSearch(emp.dni)
    setSelectedEmployee(emp)
    setShowDropdown(false)
    setErrorBanner('')
    try {
      const info = await buscarEmpleado.mutateAsync({ dni: emp.dni, mes, anio })
      setEmpleadoInfo(info)
      if (info.monto_sugerido_25 != null && tipo === 'FIJO' && !watch('monto')) {
        setValue('monto', String(info.monto_sugerido_25))
      }
    } catch {
      // el empleado queda seleccionado aunque falle la referencia de ingresos
    }
  }

  function handleTipoChange(nuevoTipo: TipoDescuento) {
    setValue('tipo', nuevoTipo)
    if (nuevoTipo === 'FIJO' && empleadoInfo?.monto_sugerido_25 != null && !watch('monto')) {
      setValue('monto', String(empleadoInfo.monto_sugerido_25))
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
        if (!selectedEmployee) {
          setErrorBanner('Selecciona un empleado de la lista.')
          return
        }
        await crearDescuento.mutateAsync({
          dni: dniSearch,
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
            <div className="p-2 bg-primary/10 rounded-lg">
              <Scale className="h-5 w-5 text-primary" />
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

              <div ref={wrapperRef} className="relative space-y-1.5">
                <label className="text-sm font-semibold text-text-main">DNI / CE del Empleado</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" />
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={dniSearch}
                    onChange={handleDniChange}
                    onFocus={() => dniSearch.length >= 1 && setShowDropdown(true)}
                    placeholder="Escriba el DNI para buscar..."
                    className="pl-9"
                    maxLength={8}
                    autoComplete="off"
                  />
                </div>

                {/* Dropdown sugerencias */}
                {showDropdown && suggestions.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                    {suggestions.map((emp) => (
                      <button
                        key={emp.dni}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleSelect(emp)}
                        className="w-full text-left px-4 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0 flex items-baseline gap-3"
                      >
                        <span className="font-mono text-sm font-bold text-text-main shrink-0">{emp.dni}</span>
                        <span className="text-sm text-text-secondary truncate">
                          {emp.apellido_paterno} {emp.apellido_materno}, {emp.nombres}
                        </span>
                        <span className="ml-auto text-xs text-text-secondary shrink-0">{emp.ubicacion}</span>
                      </button>
                    ))}
                  </div>
                )}

                {showDropdown && dniSearch.length >= 1 && suggestions.length === 0 && allEmpleados.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3 text-sm text-text-secondary text-center">
                    No se encontró ningún empleado con DNI &ldquo;{dniSearch}&rdquo;
                  </div>
                )}

                {/* Empleado seleccionado */}
                {selectedEmployee && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-0.5">
                    <p className="font-semibold text-text-main text-sm">
                      {selectedEmployee.apellido_paterno} {selectedEmployee.apellido_materno}, {selectedEmployee.nombres}
                    </p>
                    <div className="flex gap-4 text-xs text-text-secondary flex-wrap">
                      <span><span className="font-medium">C. Costo:</span> {selectedEmployee.ubicacion || '—'}</span>
                      <span className={selectedEmployee.estado === 'CESADO' ? 'text-red-600 font-medium' : 'text-green-700 font-medium'}>
                        {selectedEmployee.estado || '—'}
                      </span>
                    </div>
                    {buscarEmpleado.isPending && (
                      <p className="text-xs text-text-secondary flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" /> Calculando referencia de ingresos...
                      </p>
                    )}
                    {empleadoInfo?.monto_sugerido_25 != null && (
                      <p className="text-xs text-green-700">
                        Ingreso bruto ref.: S/ {empleadoInfo.ingreso_bruto_referencia?.toFixed(2)} → 25% sugerido: <strong>S/ {empleadoInfo.monto_sugerido_25.toFixed(2)}</strong>
                      </p>
                    )}
                  </div>
                )}
              </div>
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
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white text-text-secondary border-gray-200 hover:bg-secondary'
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
                  {empleadoInfo?.monto_sugerido_25 != null && (
                    <button
                      type="button"
                      className="ml-2 text-primary hover:underline"
                      onClick={() => setValue('monto', String(empleadoInfo!.monto_sugerido_25))}
                    >
                      usar sugerido: S/ {empleadoInfo.monto_sugerido_25.toFixed(2)}
                    </button>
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
              disabled={isPending || (!editando && !selectedEmployee)}
            >
              {isPending
                ? <><Loader2 className="h-4 w-4 animate-spin mr-1" />Guardando...</>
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
