'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, X } from 'lucide-react';
import { useActualizarPrestamo } from '@/modules/rrhh/hooks/usePrestamos';
import { CONCEPTOS_DESCUENTO, type PrestamoRow } from '@/lib/api/rrhh';

interface Props {
  prestamo: PrestamoRow;
  onClose: () => void;
}

export function EditarPrestamoModal({ prestamo, onClose }: Props) {
  const esFormal = prestamo.tipo_prestamo === 'FORMAL';
  const [concepto, setConcepto] = useState(prestamo.concepto_descuento);
  const [subConcepto, setSubConcepto] = useState(prestamo.sub_concepto_descuento);
  const [deudaTotal, setDeudaTotal] = useState(String(prestamo.deuda_total));
  const [numeroCuotas, setNumeroCuotas] = useState(String(prestamo.numero_cuotas));
  const [fechaInicio, setFechaInicio] = useState(prestamo.fecha_inicio.slice(0, 7)); // YYYY-MM
  const [error, setError] = useState('');

  const actualizar = useActualizarPrestamo();

  const deudaNum = parseFloat(deudaTotal) || 0;
  const cuotasNum = parseInt(numeroCuotas) || 0;
  const cuotaMensual =
    deudaNum > 0 && cuotasNum > 0
      ? Math.round((deudaNum / cuotasNum) * 100) / 100
      : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!esFormal && !concepto) { setError('Selecciona un concepto de descuento.'); return; }
    if (!deudaTotal || parseFloat(deudaTotal) <= 0) { setError('La deuda total debe ser mayor a 0.'); return; }
    if (!numeroCuotas || parseInt(numeroCuotas) < 1) { setError('El número de cuotas debe ser al menos 1.'); return; }

    actualizar.mutate(
      {
        id: prestamo.id,
        data: {
          concepto_descuento: concepto,
          sub_concepto_descuento: subConcepto,
          deuda_total: parseFloat(deudaTotal),
          numero_cuotas: parseInt(numeroCuotas),
          fecha_inicio: fechaInicio + '-01',
        },
      },
      {
        onSuccess: () => onClose(),
        onError: (err) => setError(err.message || 'Error al actualizar el préstamo.'),
      }
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-bold text-text-main">Editar Préstamo</h2>
            <p className="text-sm text-text-secondary mt-0.5">{prestamo.apellidos_nombres}</p>
          </div>
          <button onClick={onClose} className="text-text-secondary hover:text-text-main">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* DNI — solo lectura */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-text-main">DNI / CE</label>
            <Input value={prestamo.dni} disabled className="bg-gray-50 text-text-secondary" />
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
              />
            </div>
          </div>

          {/* Preview cuota */}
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
              disabled={actualizar.isPending}
              className="bg-primary hover:bg-primary-dark text-white"
            >
              {actualizar.isPending && <Loader2 size={16} className="animate-spin mr-1" />}
              Guardar Cambios
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
