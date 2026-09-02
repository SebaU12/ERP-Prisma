'use client';

import { CreditCard } from 'lucide-react';
import { usePrestamos } from '@/modules/rrhh/hooks/usePrestamos';

function fmt(n: number) {
  return `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function PrestamosResumenCard() {
  const now = new Date();
  const mesKey = `mes_${now.getFullYear()}_${now.getMonth() + 1}`;

  const { data: dataFormal, isLoading: loadingFormal } = usePrestamos('FORMAL');
  const { data: dataPorFalta, isLoading: loadingPorFalta } = usePrestamos('POR_FALTA');

  const isLoading = loadingFormal || loadingPorFalta;

  const prestemosFormal = dataFormal?.data.prestamos ?? [];
  const prestamosPorFalta = dataPorFalta?.data.prestamos ?? [];
  const todosLosPrestamos = [...prestemosFormal, ...prestamosPorFalta];

  const totalMes = todosLosPrestamos.reduce((sum, p) => {
    const val = p[mesKey];
    return sum + (typeof val === 'number' ? val : 0);
  }, 0);

  const pendienteTotal = todosLosPrestamos.reduce(
    (sum, p) => sum + (p.saldo_restante ?? 0),
    0,
  );

  const mesNombre = now.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg p-6 shadow-sm animate-pulse">
        <div className="h-4 bg-gray-100 rounded w-40 mb-4" />
        <div className="grid grid-cols-2 gap-4">
          <div className="h-16 bg-gray-100 rounded" />
          <div className="h-16 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-orange-100 rounded-lg shrink-0">
          <CreditCard className="h-5 w-5 text-orange-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-text-main">Préstamos y Descuentos</h3>
          <p className="text-xs text-text-secondary capitalize">{mesNombre}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-orange-50 rounded-lg p-4">
          <p className="text-xs text-text-secondary mb-1">Total descontado este mes</p>
          <p className="text-xl font-bold text-orange-700">{fmt(totalMes)}</p>
          <p className="text-xs text-text-secondary mt-1">{todosLosPrestamos.length} préstamos activos</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4">
          <p className="text-xs text-text-secondary mb-1">Saldo pendiente total</p>
          <p className="text-xl font-bold text-red-700">{fmt(pendienteTotal)}</p>
          <p className="text-xs text-text-secondary mt-1">Monto aún por cobrar</p>
        </div>
      </div>
    </div>
  );
}
