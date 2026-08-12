/**
 * Nodo "Code" de n8n: Preparar Respuesta Final (Workflow 1 - Emisión)
 * -----------------------------------------------------------------------
 * Se ejecuta después de generar el XML y el RIDE. Arma el JSON que:
 *   a) se devuelve de inmediato al frontend (nodo "Responder al Cliente"), y
 *   b) se envía como entrada al Workflow 2 - Post-Venta (nodo
 *      "Disparar Flujo Post-Venta"), que se dispara sin bloquear la
 *      respuesta al cliente (waitForSubWorkflow: false).
 */

const clave = $('Generar Clave de Acceso').item.json.claveAcceso;
const factura = $('Generar Clave de Acceso').item.json.factura;
const autorizacion = $('SRI Autorizacion').item.json;
const xml = $('SRI Generar XML').item.json;
const ride = $('SRI Generar RIDE').item.json;

return [
  {
    json: {
      ok: true,
      claveAcceso: clave,
      factura,
      numeroAutorizacion: autorizacion.numeroAutorizacion,
      fechaAutorizacion: autorizacion.fechaAutorizacion,
      urlRide: ride.urlRide,
      urlXml: xml.urlXml,
      mensaje: 'Comprobante autorizado correctamente.',
    },
  },
];
