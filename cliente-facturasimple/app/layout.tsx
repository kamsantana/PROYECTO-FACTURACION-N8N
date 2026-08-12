import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Factura Simple | Facturación Electrónica Ecuador',
  description: 'Emisión de comprobantes electrónicos con flujo SRI simulado',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}
