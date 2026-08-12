'use client';

import { RespuestaN8n } from '@/lib/types';

interface SuccessModalProps {
  resultado: RespuestaN8n;
  onClose: () => void;
}

export default function SuccessModal({ resultado, onClose }: SuccessModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-8 w-8 text-green-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h2 className="text-center text-lg font-semibold text-slate-800">
          Factura autorizada por el SRI
        </h2>
        <p className="mt-1 text-center text-sm text-slate-500">
          El comprobante fue recibido y autorizado correctamente.
        </p>

        <div className="mt-4 rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Clave de acceso
          </p>
          <p className="mt-1 break-all font-mono text-sm text-slate-700">
            {resultado.claveAcceso}
          </p>
        </div>

        {resultado.numeroAutorizacion && (
          <div className="mt-2 rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Número de autorización
            </p>
            <p className="mt-1 break-all font-mono text-sm text-slate-700">
              {resultado.numeroAutorizacion}
            </p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href={resultado.urlRide}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
          >
            Ver RIDE (PDF)
          </a>
          <a
            href={resultado.urlXml}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-lg border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors"
          >
            Ver XML
          </a>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 transition-colors"
        >
          Cerrar y crear otra factura
        </button>
      </div>
    </div>
  );
}
