export interface Cliente {
  nombre: string;
  identificacion: string; // RUC o Cédula
  correo: string;
  direccion: string;
}

export interface ItemFactura {
  id: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
}

export interface FacturaPayload {
  emisor: {
    ruc: string;
    razonSocial: string;
    nombreComercial: string;
    establecimiento: string; // "001"
    puntoEmision: string; // "001"
    direccionMatriz?: string;
    direccionSucursal?: string;
    telefono?: string;
    email?: string;
    obligadoLlevarContabilidad?: 'SI' | 'NO';
    contribuyenteRimpe?: boolean;
  };
  cliente: Cliente;
  items: {
    descripcion: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  }[];
  totales: {
    subtotal: number;
    iva: number;
    porcentajeIva: number;
    total: number;
  };
  fechaEmision: string; // ISO string
}

export interface RespuestaN8n {
  ok: boolean;
  claveAcceso: string;
  numeroAutorizacion?: string;
  fechaAutorizacion?: string;
  urlRide: string; // enlace de descarga del PDF (RIDE)
  urlXml: string; // enlace de descarga del XML
  mensaje?: string;
}
