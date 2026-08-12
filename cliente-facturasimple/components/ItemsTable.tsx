'use client';

import { ItemFactura } from '@/lib/types';

interface ItemsTableProps {
  items: ItemFactura[];
  onChange: (id: string, campo: keyof ItemFactura, valor: string) => void;
  onRemove: (id: string) => void;
}

const formatoMoneda = (valor: number) =>
  valor.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ItemsTable({ items, onChange, onRemove }: ItemsTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-slate-600">Descripción</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600 w-28">Cantidad</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600 w-36">P. Unitario</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-600 w-32">Subtotal</th>
            <th className="px-4 py-3 w-12"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {items.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                Agrega al menos un ítem para emitir la factura.
              </td>
            </tr>
          )}
          {items.map((item) => {
            const subtotal = item.cantidad * item.precioUnitario;
            return (
              <tr key={item.id}>
                <td className="px-4 py-2">
                  <input
                    type="text"
                    value={item.descripcion}
                    onChange={(e) => onChange(item.id, 'descripcion', e.target.value)}
                    placeholder="Ej. Servicio de consultoría"
                    className="w-full rounded-md border border-slate-300 px-2 py-1.5 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={item.cantidad}
                    onChange={(e) => onChange(item.id, 'cantidad', e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-right focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={item.precioUnitario}
                    onChange={(e) => onChange(item.id, 'precioUnitario', e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-right focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </td>
                <td className="px-4 py-2 text-right font-medium text-slate-700">
                  ${formatoMoneda(subtotal)}
                </td>
                <td className="px-4 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label="Eliminar ítem"
                    className="text-slate-400 hover:text-red-600 transition-colors"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
