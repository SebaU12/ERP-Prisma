'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Search, X } from 'lucide-react';
import { useCrearPrestamo } from '@/modules/rrhh/hooks/usePrestamos';
import { useMatrizEmpleados } from '@/modules/rrhh/hooks/useMatrizEmpleados';
import { CONCEPTOS_DESCUENTO, type TipoPrestamo } from '@/lib/api/rrhh';
import type { EmpleadoMatriz } from '@/lib/api';

interface Props {
  tipoPrestamo: TipoPrestamo;
  onClose: () => void;
}

export function CrearPrestamoModal({ tipoPrestamo, onClose }: Props) {
  const esFormal = tipoPrestamo === 'FORMAL';
  const [dniSearch, setDniSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<EmpleadoMatriz | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [concepto, setConcepto] = useState('');
  const [subConcepto, setSubConcepto] = useState('');
  const [deudaTotal, setDeudaTotal] = useState('');
  const [numeroCuotas, setNumeroCuotas] = useState('');
  const [fechaInicio, setFechaInicio] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');

  const wrapperRef = useRef<HTMLDivElement>(null);
  const { data: empleadosData } = useMatrizEmpleados();
  const crearPrestamo = useCrearPrestamo();

  const allEmpleados = empleadosData?.data?.empleados ?? [];
  const suggestions =
    dniSearch.length >= 1
      ? allEmpleados
          .filter((e) => e.dni.startsWith(dniSearch))
          .slice(0, 8)
      : [];

  // Cierra el dropdown al hacer click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function handleDniChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.replace(/\D/g, '').slice(0, 8);
    setDniSearch(val);
    setSelectedEmployee(null);
    setShowDropdown(val.length >= 1);
    setError('');
  }

  function handleSelect(emp: EmpleadoMatriz) {
    setDniSearch(emp.dni);
    setSelectedEmployee(emp);
    setShowDropdown(false);
    setError('');
  }

  // Cuota mensual para preview
  const deudaNum = parseFloat(deudaTotal) || 0;
  const cuotasNum = parseInt(numeroCuotas) || 0;
  const cuotaMensual =
    deudaNum > 0 && cuotasNum > 0
      ? Math.round((deudaNum / cuotasNum) * 100) / 100
      : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!dniSearch || !/^\d{7,8}$/.test(dniSearch)) {
      setError('Selecciona un empleado por DNI.');
      return;
    }
    if (!esFormal && !concepto) { setError('Selecciona un concepto de descuento.'); return; }
    if (!deudaTotal || parseFloat(deudaTotal) <= 0) { setError('La deuda total debe ser mayor a 0.'); return; }
    if (!numeroCuotas || parseInt(numeroCuotas) < 1) { setError('El número de cuotas debe ser al menos 1.'); return; }

    crearPrestamo.mutate(
      {
        dni: dniSearch,
        tipo_prestamo: tipoPrestamo,
        concepto_descuento: esFormal ? 'PRÉSTAMO FORMAL' : concepto,
        sub_concepto_descuento: esFormal ? '' : subConcepto,
        deuda_total: parseFloat(deudaTotal),
        numero_cuotas: parseInt(numeroCuotas),
        fecha_inicio: fechaInicio + '-01',
        observaciones: observaciones || undefined,
      },
      {
        onSuccess: () => onClose(),
        onError: (err) => setError(err.message || 'Error al crear el préstamo.'),
      }
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <h2 className="text-lg font-bold text-text-main">
            {esFormal ? 'Registrar Préstamo Formal' : 'Registrar Préstamo por Falta'}
          </h2>
          <button onClick={onClose} className="text-text-secondary hover:text-text-main">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* DNI con autocompletado */}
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

            {/* Dropdown de sugerencias */}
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
                    <span className="font-mono text-sm font-bold text-text-main shrink-0">
                      {emp.dni}
                    </span>
                    <span className="text-sm text-text-secondary truncate">
                      {emp.apellido_paterno} {emp.apellido_materno}, {emp.nombres}
                    </span>
                    <span className="ml-auto text-xs text-text-secondary shrink-0">
                      {emp.ubicacion}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {showDropdown && dniSearch.length >= 1 && suggestions.length === 0 && allEmpleados.length > 0 && (
              <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3 text-sm text-text-secondary text-center">
                No se encontró ningún empleado con DNI &ldquo;{dniSearch}&rdquo;
              </div>
            )}

            {/* Datos del empleado seleccionado */}
            {selectedEmployee && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-0.5">
                <p className="font-semibold text-text-main text-sm">
                  {selectedEmployee.apellido_paterno} {selectedEmployee.apellido_materno},{' '}
                  {selectedEmployee.nombres}
                </p>
                <div className="flex gap-4 text-xs text-text-secondary">
                  <span>
                    <span className="font-medium">C. Costo:</span>{' '}
                    {selectedEmployee.ubicacion || '—'}
                  </span>
                  <span>
                    <span className="font-medium">Estado:</span>{' '}
                    <span
                      className={
                        selectedEmployee.estado === 'CESADO'
                          ? 'text-red-600 font-medium'
                          : 'text-green-700 font-medium'
                      }
                    >
                      {selectedEmployee.estado || '—'}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Concepto y sub concepto — solo para POR_FALTA */}
          {!esFormal && (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-text-main">Concepto de Descuento</label>
                <select
                  value={concepto}
                  onChange={(e) => setConcepto(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                >
                  <option value="">Seleccionar concepto...</option>
                  {CONCEPTOS_DESCUENTO.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-text-main">Sub Concepto / Descripción</label>
                <Input
                  type="text"
                  value={subConcepto}
                  onChange={(e) => setSubConcepto(e.target.value)}
                  placeholder="Ej: Choque con daño a parachoque..."
                />
              </div>
            </>
          )}

          {/* Deuda total + cuotas */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-text-main">Deuda Total (S/)</label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={deudaTotal}
                onChange={(e) => setDeudaTotal(e.target.value)}
                placeholder="Ej: 500.00"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-text-main">N° de Cuotas</label>
              <Input
                type="number"
                min="1"
                step="1"
                value={numeroCuotas}
                onChange={(e) => setNumeroCuotas(e.target.value)}
                placeholder="Ej: 5"
              />
            </div>
          </div>

          {/* Preview cuota mensual */}
          {cuotaMensual > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm">
              <span className="text-text-secondary">Cuota mensual estimada: </span>
              <span className="font-bold text-prisma-blue text-base">
                S/ {cuotaMensual.toFixed(2)}
              </span>
              <span className="text-text-secondary ml-2">× {cuotasNum} cuotas</span>
            </div>
          )}

          {/* Mes de inicio */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-text-main">Mes de Inicio</label>
            <Input
              type="month"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
            <p className="text-xs text-text-secondary">
              El primer descuento se realizará en el mes seleccionado.
            </p>
          </div>

          {/* Observaciones */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-text-main">Observaciones (opcional)</label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              rows={2}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              placeholder="Observaciones adicionales..."
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Acciones */}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={crearPrestamo.isPending}
              className="bg-primary hover:bg-primary-dark text-white"
            >
              {crearPrestamo.isPending && <Loader2 size={16} className="animate-spin mr-1" />}
              Registrar Préstamo
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
