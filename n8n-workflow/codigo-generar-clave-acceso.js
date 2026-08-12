/**
 * Nodo "Code" de n8n: Generar Clave de Acceso (49 dígitos) - SRI Ecuador
 * -----------------------------------------------------------------------
 * Modo de ejecución recomendado: "Run Once for All Items"
 *
 * Estructura de la clave de acceso (48 dígitos + 1 dígito verificador):
 *   [8]  Fecha de emisión (ddmmaaaa)
 *   [2]  Tipo de comprobante ("01" = Factura)
 *   [13] RUC del emisor
 *   [1]  Ambiente (1 = Pruebas, 2 = Producción)
 *   [3]  Establecimiento
 *   [3]  Punto de emisión
 *   [9]  Secuencial
 *   [8]  Código numérico (aleatorio)
 *   [1]  Tipo de emisión (1 = Normal)
 *   [1]  Dígito verificador (Módulo 11)
 * Total: 49 dígitos
 */

// El webhook de n8n entrega el body del POST dentro de `.json.body`
const items = $input.all();
const factura = items[0].json.body ?? items[0].json;

// --- 1) Fecha de emisión (ddmmaaaa) ---
const fecha = new Date(factura.fechaEmision || Date.now());
const dd = String(fecha.getDate()).padStart(2, '0');
const mm = String(fecha.getMonth() + 1).padStart(2, '0');
const yyyy = String(fecha.getFullYear());
const fechaEmisionStr = `${dd}${mm}${yyyy}`;

// --- 2) Tipo de comprobante ---
const tipoComprobante = '01'; // Factura

// --- 3) RUC del emisor (13 dígitos) ---
const ruc = String(factura.emisor.ruc).padStart(13, '0').slice(0, 13);

// --- 4) Ambiente ---
const ambiente = '1'; // 1 = Pruebas

// --- 5 y 6) Establecimiento y punto de emisión ---
const establecimiento = String(factura.emisor.establecimiento || '001').padStart(3, '0');
const puntoEmision = String(factura.emisor.puntoEmision || '001').padStart(3, '0');

// --- 7) Secuencial autoincremental ---
// Se persiste en la memoria estática del workflow (sobrevive entre ejecuciones
// mientras n8n siga corriendo). Para un contador persistente en disco, este
// mismo valor podría leerse/escribirse contra el simulador del SRI.
const staticData = $getWorkflowStaticData('global');
staticData.secuencial = (staticData.secuencial || 0) + 1;
const secuencial = String(staticData.secuencial).padStart(9, '0');

// --- 8) Código numérico aleatorio de 8 dígitos ---
const codigoNumerico = String(Math.floor(Math.random() * 100000000)).padStart(8, '0');

// --- 9) Tipo de emisión ---
const tipoEmision = '1'; // Normal

// --- Concatenar los 48 dígitos ---
const clave48 =
  fechaEmisionStr +
  tipoComprobante +
  ruc +
  ambiente +
  establecimiento +
  puntoEmision +
  secuencial +
  codigoNumerico +
  tipoEmision;

// --- Dígito verificador: algoritmo oficial Módulo 11 del SRI ---
function calcularDigitoVerificadorModulo11(clave) {
  const factores = [2, 3, 4, 5, 6, 7];
  let factorIndex = 0;
  let suma = 0;

  // Se recorre la clave de derecha a izquierda multiplicando cada
  // dígito por los factores 2,3,4,5,6,7 de forma cíclica.
  for (let i = clave.length - 1; i >= 0; i--) {
    const digito = parseInt(clave[i], 10);
    suma += digito * factores[factorIndex];
    factorIndex = (factorIndex + 1) % factores.length;
  }

  const modulo = suma % 11;
  let verificador = 11 - modulo;

  if (verificador === 11) verificador = 0;
  if (verificador === 10) verificador = 1;

  return String(verificador);
}

const digitoVerificador = calcularDigitoVerificadorModulo11(clave48);
const claveAcceso = clave48 + digitoVerificador; // 49 dígitos

if (claveAcceso.length !== 49) {
  throw new Error(`La clave de acceso generada no tiene 49 dígitos: ${claveAcceso.length}`);
}

return [
  {
    json: {
      claveAcceso,
      secuencial,
      factura,
    },
  },
];
