'use client';

import { useMemo, useState, useEffect } from 'react';
import ItemsTable from './ItemsTable';
import SuccessModal from './SuccessModal';
import {
  Cliente,
  FacturaPayload,
  ItemFactura,
  RespuestaN8n,
} from '@/lib/types';

const IVA_PORCENTAJE = 0.15;

const clienteVacio: Cliente = {
  nombre: '',
  identificacion: '',
  correo: '',
  direccion: '',
};

// Generador seguro de IDs compatible con Server/Client Rendering
const generarId = () => {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 9);
};

const nuevoItem = (): ItemFactura => ({
  id: generarId(),
  descripcion: '',
  cantidad: 1,
  precioUnitario: 0,
});

/**
 * LISTA DE CLIENTES DEMO PARA LA DEFENSA
 */
const CLIENTES_DEMO = [
  {
    cliente: {
      nombre: 'Kevin Santana',
      identificacion: '1726789322',
      correo: 'kam.santana@yavirac.edu.ec',
      direccion: 'Alfredo Albornoz',
    },
    items: [
      {
        descripcion: 'Desarrollo de Software / Servicio Web',
        cantidad: 1,
        precioUnitario: 120.0,
      },
    ],
  },
  {
    cliente: {
      nombre: 'Alex Zaruma',
      identificacion: '1727493072',
      correo: 'ars.zaruma@yavirac.edu.ec',
      direccion: 'Catarama y Escalinatas',
    },
    items: [
      {
        descripcion: 'Taladro Percutor DeWalt 1/2"',
        cantidad: 1,
        precioUnitario: 45.0,
      },
    ],
  },
  {
    cliente: {
      nombre: 'María López',
      identificacion: '1712345678',
      correo: 'maria.lopez@correo.com',
      direccion: 'Av. De los Shyris N32-12, Quito',
    },
    items: [
      {
        descripcion: 'Consultoría e Inspección Técnica',
        cantidad: 2,
        precioUnitario: 50.0,
      },
    ],
  },
];

/**
 * DATOS DEL EMISOR
 */
const EMISOR = {
  ruc: '1792501563001',
  razonSocial: 'PROVEEDOR FERRETERO PROFERRET S.A.S.',
  nombreComercial: 'Proveedor Ferretero',
  establecimiento: '001',
  puntoEmision: '001',
  direccionMatriz: 'Calle Quitumbe y Av. del Maestro',
  direccionSucursal: 'Giovanni Calles y De los Fundadores (Calderón)',
  telefono: '02 451 1648',
  email: 'ventas@proferret.com.ec',
  obligadoLlevarContabilidad: 'NO' as const,
  contribuyenteRimpe: true,
};

export default function FacturaForm() {
  const [cliente, setCliente] = useState<Cliente>(clienteVacio);
  const [items, setItems] = useState<ItemFactura[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);
  const [resultado, setResultado] = useState<RespuestaN8n | null>(null);

  // Índice para rotar clientes demo
  const [indexDemo, setIndexDemo] = useState(0);

  // LOGO DE LA EMPRESA (Inicia en null y se carga automáticamente en Base64)
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [logoNombre, setLogoNombre] = useState<string>('logo.png');

  // CAMPOS TOCADOS
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Función reutilizable para convertir /logo.png por defecto a Base64
  const cargarLogoPorDefecto = () => {
    fetch('/logo.png')
      .then((res) => res.blob())
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setLogoBase64(reader.result as string);
        };
        reader.readAsDataURL(blob);
      })
      .catch((err) => console.error('Error al cargar logo base64 por defecto:', err));
  };

  // Inicializar ítem y cargar logo Base64 al montar el componente
  useEffect(() => {
    setItems([nuevoItem()]);
    cargarLogoPorDefecto();
  }, []);

  const marcarTouched = (campo: string) => {
    setTouched((prev) => ({
      ...prev,
      [campo]: true,
    }));
  };

  // ============================================================
  // FUNCIÓN CARGAR DEMO (ROTATIVA)
  // ============================================================
  const handleCargarDemo = () => {
    const demoActual = CLIENTES_DEMO[indexDemo];

    setCliente(demoActual.cliente);
    setItems(
      demoActual.items.map((it) => ({
        ...it,
        id: generarId(),
      }))
    );

    setTouched({
      nombre: true,
      identificacion: true,
      correo: true,
      direccion: true,
    });

    setErrorGlobal(null);
    setIndexDemo((prev) => (prev + 1) % CLIENTES_DEMO.length);
  };

  // ============================================================
  // SUBIR LOGO
  // ============================================================
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorGlobal(null);

    if (file.size > 2 * 1024 * 1024) {
      setErrorGlobal('El logo no debe superar los 2 MB.');
      e.target.value = '';
      return;
    }

    const tiposPermitidos = ['image/png', 'image/jpeg', 'image/webp'];
    if (!tiposPermitidos.includes(file.type)) {
      setErrorGlobal('Formato no válido. Selecciona PNG, JPG, JPEG o WebP.');
      e.target.value = '';
      return;
    }

    setLogoNombre(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const resultadoArchivo = reader.result;
      if (typeof resultadoArchivo === 'string') {
        setLogoBase64(resultadoArchivo);
        setErrorGlobal(null);
      } else {
        setErrorGlobal('No se pudo procesar la imagen seleccionada.');
      }
    };

    reader.onerror = () => {
      setErrorGlobal('Ocurrió un error al leer la imagen.');
    };

    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoBase64(null);
    setLogoNombre('');
    setErrorGlobal(null);
  };

  // ============================================================
  // VALIDACIÓN DE CÉDULA / RUC ECUADOR
  // ============================================================
  const validarIdentificacionEcuador = (identificacion: string): string | null => {
    const cedulaRuc = identificacion.trim();

    if (!cedulaRuc) return 'La identificación es requerida.';
    if (cedulaRuc === '9999999999999' || cedulaRuc === '9999999999') return null;
    if (!/^\d+$/.test(cedulaRuc)) return 'Solo debe contener números.';

    if (cedulaRuc.length === 10 || cedulaRuc.length === 13) {
      if (cedulaRuc.length === 13 && !cedulaRuc.endsWith('001')) {
        return 'El RUC debe terminar en 001.';
      }

      const cedula = cedulaRuc.substring(0, 10);
      const provincia = parseInt(cedula.substring(0, 2), 10);
      if (provincia < 1 || provincia > 24) return 'Código de provincia inválido.';

      const tercerDigito = parseInt(cedula.substring(2, 3), 10);
      if (tercerDigito >= 6) return 'Tercer dígito inválido.';

      const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
      const digitoVerificador = parseInt(cedula.substring(9, 10), 10);

      let suma = 0;
      for (let i = 0; i < 9; i++) {
        let valor = parseInt(cedula.substring(i, i + 1), 10) * coeficientes[i];
        if (valor >= 10) valor -= 9;
        suma += valor;
      }

      const total = Math.ceil(suma / 10) * 10;
      let resultado = total - suma;
      if (resultado === 10) resultado = 0;

      if (resultado !== digitoVerificador) {
        return 'Cédula no pasa algoritmo del SRI.';
      }

      return null;
    }

    return 'Debe tener 10 dígitos (Cédula) o 13 (RUC).';
  };

  // ============================================================
  // VALIDACIONES
  // ============================================================
  const erroresValidacion = useMemo(() => {
    const errs: Record<string, string | null> = {};

    if (!cliente.nombre.trim()) {
      errs.nombre = 'Ingresa el nombre o razón social.';
    } else if (cliente.nombre.trim().length < 3) {
      errs.nombre = 'Mínimo 3 caracteres.';
    } else {
      errs.nombre = null;
    }

    errs.identificacion = validarIdentificacionEcuador(cliente.identificacion);

    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cliente.correo.trim()) {
      errs.correo = 'Ingresa el correo.';
    } else if (!regexEmail.test(cliente.correo.trim())) {
      errs.correo = 'Formato de correo no válido.';
    } else {
      errs.correo = null;
    }

    if (!cliente.direccion.trim()) {
      errs.direccion = 'Ingresa la dirección.';
    } else {
      errs.direccion = null;
    }

    return errs;
  }, [cliente]);

  const getFieldClass = (campo: string) => {
    const baseClass =
      'w-full rounded-md border px-3 py-2 text-sm transition-colors focus:outline-none';

    if (!touched[campo]) {
      return `${baseClass} border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500`;
    }

    const tieneError = Boolean(erroresValidacion[campo]);

    if (tieneError) {
      return `${baseClass} border-red-500 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-1 focus:ring-red-500`;
    }

    return `${baseClass} border-emerald-500 bg-emerald-50/20 text-slate-800 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500`;
  };

  // ============================================================
  // TOTALES
  // ============================================================
  const totales = useMemo(() => {
    const subtotal = items.reduce(
      (acc, item) =>
        acc + Number(item.cantidad) * Number(item.precioUnitario),
      0
    );

    const iva = subtotal * IVA_PORCENTAJE;
    const total = subtotal + iva;

    return { subtotal, iva, total };
  }, [items]);

  // ============================================================
  // MANEJADORES
  // ============================================================
  const handleClienteChange = (campo: keyof Cliente, valor: string) => {
    setCliente((prev) => ({ ...prev, [campo]: valor }));
    marcarTouched(campo);
  };

  const handleItemChange = (
    id: string,
    campo: keyof ItemFactura,
    valor: string
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        if (campo === 'cantidad' || campo === 'precioUnitario') {
          const numero = Number(valor);
          return {
            ...item,
            [campo]: Number.isNaN(numero) || numero < 0 ? 0 : numero,
          };
        }

        return { ...item, [campo]: valor };
      })
    );
  };

  const handleAddItem = () => setItems((prev) => [...prev, nuevoItem()]);

  const handleRemoveItem = (id: string) =>
    setItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );

  // ============================================================
  // EMITIR FACTURA
  // ============================================================
  const handleEmitir = async () => {
    setTouched({
      nombre: true,
      identificacion: true,
      correo: true,
      direccion: true,
    });

    const hayErroresCliente = Object.values(erroresValidacion).some(
      (err) => err !== null
    );

    if (hayErroresCliente) {
      setErrorGlobal('Por favor corrige los campos marcados en rojo antes de continuar.');
      return;
    }

    if (items.length === 0) {
      setErrorGlobal('Debes agregar al menos un ítem a la factura.');
      return;
    }

    if (items.some((i) => !i.descripcion.trim())) {
      setErrorGlobal('Completa la descripción de todos los ítems.');
      return;
    }

    if (items.some((i) => Number(i.cantidad) <= 0 || Number(i.precioUnitario) <= 0)) {
      setErrorGlobal('La cantidad y precio de los ítems deben ser mayor a 0.');
      return;
    }

    setErrorGlobal(null);
    setEnviando(true);

    const payload: FacturaPayload & {
      emisor: typeof EMISOR & { logo: string | null };
    } = {
      emisor: {
        ...EMISOR,
        logo: logoBase64,
      },
      cliente: { ...cliente },
      items: items.map((item) => ({
        descripcion: item.descripcion.trim(),
        cantidad: Number(item.cantidad),
        precioUnitario: Number(item.precioUnitario),
        subtotal: Number(item.cantidad) * Number(item.precioUnitario),
      })),
      totales: {
        subtotal: totales.subtotal,
        iva: totales.iva,
        porcentajeIva: IVA_PORCENTAJE,
        total: totales.total,
      },
      fechaEmision: new Date().toISOString(),
    };

    try {
      const webhookUrl = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL;

      if (!webhookUrl) {
        throw new Error('No se configuró NEXT_PUBLIC_N8N_WEBHOOK_URL en .env.local');
      }

      const respuesta = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!respuesta.ok) {
        throw new Error(`El flujo de n8n respondió con estado ${respuesta.status}`);
      }

      const data: RespuestaN8n = await respuesta.json();

      if (!data.ok) {
        throw new Error(data.mensaje || 'El SRI simulado rechazó el comprobante.');
      }

      setResultado(data);
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'Error al emitir la factura.');
    } finally {
      setEnviando(false);
    }
  };

  const handleCerrarModalYReiniciar = () => {
    setResultado(null);
    setCliente(clienteVacio);
    setItems([nuevoItem()]);
    setTouched({});
    setErrorGlobal(null);
    setLogoNombre('logo.png');
    cargarLogoPorDefecto();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* CABECERA CON BOTÓN DEMO */}
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">
            Factura Simple
          </p>
          <h1 className="text-2xl font-bold text-slate-800">
            Emitir comprobante electrónico
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Completa los datos del cliente, selecciona un logo y agrega los ítems de la factura.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCargarDemo}
          className="w-fit rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 shadow-sm transition-colors hover:bg-amber-100"
        >
          ⚡ Cargar Datos Demo
        </button>
      </header>

      {/* SECCIÓN EMISOR + LOGO INTEGRADO */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* COLUMNA LOGO Y DATOS DE LA EMPRESA (8 COLS) */}
          <div className="flex flex-col sm:flex-row gap-5 items-start md:col-span-8">
            {/* Carga / Previsualización del Logo */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="flex h-24 w-28 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">
                {logoBase64 ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoBase64}
                    alt="Logo emisor"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">Sin logo</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="cursor-pointer text-xs font-semibold text-brand-600 hover:text-brand-700">
                  <span>{logoBase64 ? 'Cambiar' : 'Subir logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {logoBase64 && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Quitar
                  </button>
                )}
              </div>
            </div>

            {/* Información principal del Emisor */}
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-800 leading-snug">
                {EMISOR.razonSocial}
              </h2>
              <p className="text-xs font-semibold text-slate-700">
                RUC: <span className="font-normal text-slate-600">{EMISOR.ruc}</span>
              </p>
              <p className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Matriz:</span> {EMISOR.direccionMatriz}
              </p>
              {EMISOR.direccionSucursal && (
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Sucursal:</span> {EMISOR.direccionSucursal}
                </p>
              )}
              <p className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Teléfono:</span> {EMISOR.telefono}
              </p>
            </div>
          </div>

          {/* COLUMNA DATOS FISCALES SRI (4 COLS) */}
          <div className="flex flex-col justify-center rounded-lg border border-slate-100 bg-slate-50/80 p-4 text-xs space-y-2 md:col-span-4">
            <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
              <span className="text-slate-500">Punto Emisión:</span>
              <span className="font-mono font-semibold text-slate-700">
                {EMISOR.establecimiento}-{EMISOR.puntoEmision}
              </span>
            </div>

            <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
              <span className="text-slate-500">Lleva Contabilidad:</span>
              <span className="font-medium text-slate-700">{EMISOR.obligadoLlevarContabilidad}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Contribuyente RIMPE:</span>
              <span className="font-medium text-slate-700">
                {EMISOR.contribuyenteRimpe ? 'SÍ' : 'NO'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* DATOS DEL CLIENTE */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-700">
          Datos del cliente
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* NOMBRE */}
          <div>
            <div className="flex justify-between">
              <label className="mb-1 block text-sm font-medium text-slate-600">
                Nombre / Razón social
              </label>

              {touched.nombre && !erroresValidacion.nombre && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Válido
                </span>
              )}
            </div>

            <input
              type="text"
              value={cliente.nombre}
              onChange={(e) => handleClienteChange('nombre', e.target.value)}
              onBlur={() => marcarTouched('nombre')}
              className={getFieldClass('nombre')}
            />

            {touched.nombre && erroresValidacion.nombre && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {erroresValidacion.nombre}
              </p>
            )}
          </div>

          {/* RUC / CÉDULA */}
          <div>
            <div className="flex justify-between">
              <label className="mb-1 block text-sm font-medium text-slate-600">
                RUC / Cédula
              </label>

              {touched.identificacion && !erroresValidacion.identificacion && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Válido
                </span>
              )}
            </div>

            <input
              type="text"
              value={cliente.identificacion}
              onChange={(e) =>
                handleClienteChange('identificacion', e.target.value)
              }
              onBlur={() => marcarTouched('identificacion')}
              className={getFieldClass('identificacion')}
            />

            {touched.identificacion && erroresValidacion.identificacion && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {erroresValidacion.identificacion}
              </p>
            )}
          </div>

          {/* CORREO */}
          <div>
            <div className="flex justify-between">
              <label className="mb-1 block text-sm font-medium text-slate-600">
                Correo
              </label>

              {touched.correo && !erroresValidacion.correo && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Válido
                </span>
              )}
            </div>

            <input
              type="email"
              value={cliente.correo}
              onChange={(e) => handleClienteChange('correo', e.target.value)}
              onBlur={() => marcarTouched('correo')}
              className={getFieldClass('correo')}
            />

            {touched.correo && erroresValidacion.correo && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {erroresValidacion.correo}
              </p>
            )}
          </div>

          {/* DIRECCIÓN */}
          <div>
            <div className="flex justify-between">
              <label className="mb-1 block text-sm font-medium text-slate-600">
                Dirección
              </label>

              {touched.direccion && !erroresValidacion.direccion && (
                <span className="text-xs font-semibold text-emerald-600">
                  ✓ Válido
                </span>
              )}
            </div>

            <input
              type="text"
              value={cliente.direccion}
              onChange={(e) => handleClienteChange('direccion', e.target.value)}
              onBlur={() => marcarTouched('direccion')}
              className={getFieldClass('direccion')}
            />

            {touched.direccion && erroresValidacion.direccion && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {erroresValidacion.direccion}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ÍTEMS */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-700">
            Ítems de la factura
          </h2>

          <button
            type="button"
            onClick={handleAddItem}
            className="rounded-md border border-brand-600 px-3 py-1.5 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50"
          >
            + Agregar ítem
          </button>
        </div>

        <ItemsTable
          items={items}
          onChange={handleItemChange}
          onRemove={handleRemoveItem}
        />

        <div className="mt-4 flex justify-end">
          <div className="w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>${totales.subtotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>IVA (15%)</span>
              <span>${totales.iva.toFixed(2)}</span>
            </div>

            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-semibold text-slate-800">
              <span>Total</span>
              <span>${totales.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ERROR GLOBAL */}
      {errorGlobal && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm">
          <span>⚠️</span>
          <span>{errorGlobal}</span>
        </div>
      )}

      {/* BOTÓN EMITIR */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleEmitir}
          disabled={enviando}
          className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? 'Emitiendo...' : 'Emitir factura'}
        </button>
      </div>

      {/* MODAL DE ÉXITO */}
      {resultado && (
        <SuccessModal
          resultado={resultado}
          onClose={handleCerrarModalYReiniciar}
        />
      )}
    </div>
  );
}