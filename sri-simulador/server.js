/**
 * SIMULADOR LOCAL DEL SRI EN LÍNEA
 * ---------------------------------
 * Este servidor imita, con fines académicos, el comportamiento del portal
 * de comprobantes electrónicos del SRI (Ecuador):
 *   - Recepción de comprobantes.
 *   - Autorización de comprobantes.
 *   - Generación de RIDE (PDF) y XML autorizado.
 *   - Consulta pública de comprobantes autorizados (historial).
 *   - Actualización de análisis e insights de IA (Groq/n8n).
 *
 * NO se conecta al SRI real. Todo se guarda en un archivo local
 * data/comprobantes.json para persistencia simple entre reinicios.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const bwipjs = require('bwip-js');

const app = express();
const PORT = process.env.PORT || 4000;

const DATA_FILE = path.join(__dirname, 'data', 'comprobantes.json');
const PDF_DIR = path.join(__dirname, 'storage', 'pdf');
const XML_DIR = path.join(__dirname, 'storage', 'xml');

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/storage', express.static(path.join(__dirname, 'storage')));

// ---------- Utilidades de persistencia ----------

function leerComprobantes() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw || '[]');
  } catch (err) {
    return [];
  }
}

function guardarComprobantes(lista) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(lista, null, 2), 'utf-8');
}

function buscarPorClave(claveAcceso) {
  return leerComprobantes().find((c) => c.claveAcceso === claveAcceso);
}

function upsertComprobante(registro) {
  const lista = leerComprobantes();
  const idx = lista.findIndex((c) => c.claveAcceso === registro.claveAcceso);
  if (idx >= 0) {
    lista[idx] = { ...lista[idx], ...registro };
  } else {
    lista.unshift(registro);
  }
  guardarComprobantes(lista);
  return registro;
}

// ---------- 1) RECEPCIÓN ----------
// Simula el WS de Recepción del SRI: valida estructura mínima y marca "RECIBIDA".
app.post('/api/sri/recepcion', (req, res) => {
  const { claveAcceso, factura } = req.body;

  if (!claveAcceso || claveAcceso.length !== 49) {
    return res.status(400).json({
      estado: 'DEVUELTA',
      mensaje: 'Clave de acceso ausente o con longitud inválida (se esperan 49 dígitos).',
    });
  }

  upsertComprobante({
    claveAcceso,
    factura: factura || null,
    estadoRecepcion: 'RECIBIDA',
    estadoAutorizacion: 'PENDIENTE',
    fechaRecepcion: new Date().toISOString(),
  });

  return res.json({ estado: 'RECIBIDA', claveAcceso });
});

// ---------- 2) AUTORIZACIÓN ----------
// Simula el WS de Autorización del SRI: genera número de autorización y estampa la fecha/hora.
app.post('/api/sri/autorizacion', (req, res) => {
  const { claveAcceso } = req.body;

  const existente = buscarPorClave(claveAcceso);
  if (!existente) {
    return res.status(404).json({
      estado: 'NO ENCONTRADO',
      mensaje: 'La clave de acceso no fue recibida previamente. Llama primero a /api/sri/recepcion.',
    });
  }

  const fechaAutorizacion = new Date().toISOString();
  const ambiente = '1'; // 1 = Pruebas, 2 = Producción
  const numeroAutorizacion = claveAcceso;

  const registro = upsertComprobante({
    ...existente,
    estadoAutorizacion: 'AUTORIZADO',
    numeroAutorizacion,
    fechaAutorizacion,
    ambiente,
  });

  return res.json({
    estado: 'AUTORIZADO',
    claveAcceso,
    numeroAutorizacion,
    fechaAutorizacion,
    ambiente,
    registro,
  });
});

// ---------- 3) GENERAR XML AUTORIZADO ----------
app.post('/api/sri/generar-xml', (req, res) => {
  const { claveAcceso, factura } = req.body;

  const comprobante = buscarPorClave(claveAcceso);
  if (!comprobante || comprobante.estadoAutorizacion !== 'AUTORIZADO') {
    return res.status(400).json({
      mensaje: 'El comprobante debe estar autorizado antes de generar el XML.',
    });
  }

  const f = factura || comprobante.factura || {};
  const items = (f.items || [])
    .map(
      (it) => `
    <detalle>
      <descripcion>${escaparXml(it.descripcion)}</descripcion>
      <cantidad>${it.cantidad}</cantidad>
      <precioUnitario>${it.precioUnitario.toFixed(2)}</precioUnitario>
      <precioTotalSinImpuesto>${it.subtotal.toFixed(2)}</precioTotalSinImpuesto>
    </detalle>`
    )
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<autorizacion>
  <estado>AUTORIZADO</estado>
  <numeroAutorizacion>${comprobante.numeroAutorizacion}</numeroAutorizacion>
  <fechaAutorizacion>${comprobante.fechaAutorizacion}</fechaAutorizacion>
  <ambiente>PRUEBAS</ambiente>
  <comprobante><![CDATA[
    <factura id="comprobante" version="1.1.0">
      <infoTributaria>
        <ambiente>1</ambiente>
        <tipoEmision>1</tipoEmision>
        <razonSocial>${escaparXml(f.emisor?.razonSocial || '')}</razonSocial>
        <ruc>${f.emisor?.ruc || ''}</ruc>
        <claveAcceso>${claveAcceso}</claveAcceso>
        <estab>${f.emisor?.establecimiento || '001'}</estab>
        <ptoEmi>${f.emisor?.puntoEmision || '001'}</ptoEmi>
      </infoTributaria>
      <infoFactura>
        <fechaEmision>${f.fechaEmision || new Date().toISOString()}</fechaEmision>
        <razonSocialComprador>${escaparXml(f.cliente?.nombre || '')}</razonSocialComprador>
        <identificacionComprador>${f.cliente?.identificacion || ''}</identificacionComprador>
        <totalSinImpuestos>${(f.totales?.subtotal ?? 0).toFixed(2)}</totalSinImpuestos>
        <importeTotal>${(f.totales?.total ?? 0).toFixed(2)}</importeTotal>
      </infoFactura>
      <detalles>${items}
      </detalles>
    </factura>
  ]]></comprobante>
</autorizacion>`;

  if (!fs.existsSync(XML_DIR)) fs.mkdirSync(XML_DIR, { recursive: true });
  const filePath = path.join(XML_DIR, `${claveAcceso}.xml`);
  fs.writeFileSync(filePath, xml, 'utf-8');

  const urlXml = `${baseUrl(req)}/storage/xml/${claveAcceso}.xml`;
  upsertComprobante({ ...comprobante, urlXml });

  return res.json({ urlXml });
});

// ---------- 4) GENERAR RIDE (PDF) ----------
app.post('/api/sri/generar-ride', async (req, res) => {
  const { claveAcceso, factura } = req.body;

  const comprobante = buscarPorClave(claveAcceso);
  if (!comprobante || comprobante.estadoAutorizacion !== 'AUTORIZADO') {
    return res.status(400).json({
      mensaje: 'El comprobante debe estar autorizado antes de generar el RIDE.',
    });
  }

  try {
    const f = factura || comprobante.factura || {};
    if (!fs.existsSync(PDF_DIR)) fs.mkdirSync(PDF_DIR, { recursive: true });
    const filePath = path.join(PDF_DIR, `${claveAcceso}.pdf`);

    // Código de barras (Code128)
    const barcodePng = await bwipjs.toBuffer({
      bcid: 'code128',
      text: claveAcceso,
      scale: 2,
      height: 10,
      includetext: false,
      backgroundcolor: 'FFFFFF',
    });

    const establecimiento = claveAcceso.substring(24, 27);
    const puntoEmision = claveAcceso.substring(27, 30);
    const secuencial = claveAcceso.substring(30, 39);
    const numeroComprobante = `${establecimiento}-${puntoEmision}-${secuencial}`;

    const emisor = {
      ruc: f.emisor?.ruc || '',
      razonSocial: f.emisor?.razonSocial || 'FACTURA SIMPLE',
      nombreComercial: f.emisor?.nombreComercial || '',
      direccionMatriz: f.emisor?.direccionMatriz || 'Dirección no configurada',
      direccionSucursal: f.emisor?.direccionSucursal || '',
      telefono: f.emisor?.telefono || '',
      email: f.emisor?.email || '',
      obligadoLlevarContabilidad: f.emisor?.obligadoLlevarContabilidad || 'NO',
      contribuyenteRimpe: f.emisor?.contribuyenteRimpe !== false,
    };

    const doc = new PDFDocument({ size: 'A4', margin: 0 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    const M = 36;
    const PAGE_W = doc.page.width;
    const CONTENT_W = PAGE_W - M * 2;

    // ===================== BLOQUE SUPERIOR =====================
    const topY = M;
    const leftW = 300;
    const rightX = M + leftW + 12;
    const rightW = CONTENT_W - leftW - 12;
    const topH = 232;

    doc.rect(M, topY, leftW, topH).stroke();

    if (f.emisor?.logo) {
      try {
        const base64Limpio = f.emisor.logo.replace(/^data:image\/\w+;base64,/, '');
        const logoBuffer = Buffer.from(base64Limpio, 'base64');
        doc.image(logoBuffer, M + 10, topY + 10, {
          fit: [46, 46],
          align: 'center',
          valign: 'center',
        });
      } catch (err) {
        dibujarLogoGenerico(doc, emisor.razonSocial, M, topY);
      }
    } else {
      dibujarLogoGenerico(doc, emisor.razonSocial, M, topY);
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(emisor.razonSocial, M + 65, topY + 12, { width: leftW - 75 });
    if (emisor.nombreComercial) {
      doc.font('Helvetica').fontSize(8).text(emisor.nombreComercial, M + 65, doc.y, { width: leftW - 75 });
    }

    let ly = Math.max(doc.y, topY + 64) + 6;
    doc.font('Helvetica-Bold').fontSize(8).text('Dirección Matriz:', M + 10, ly, { width: 78 });
    doc.font('Helvetica').fontSize(8).text(emisor.direccionMatriz, M + 92, ly, { width: leftW - 100 });
    ly = doc.y + 8;

    if (emisor.direccionSucursal) {
      doc.font('Helvetica-Bold').fontSize(8).text('Dirección Sucursal:', M + 10, ly, { width: 78 });
      doc.font('Helvetica').fontSize(8).text(emisor.direccionSucursal, M + 92, ly, { width: leftW - 100 });
      ly = doc.y + 8;
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('Obligado a llevar contabilidad:  ', M + 10, ly, { continued: true, width: leftW - 20 });
    doc.font('Helvetica').text(emisor.obligadoLlevarContabilidad);
    ly = doc.y + 10;

    if (emisor.contribuyenteRimpe) {
      doc
        .font('Helvetica')
        .fontSize(8)
        .text('CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE', M + 10, ly, { width: leftW - 20 });
    }

    doc.rect(rightX, topY, rightW, topH).stroke();
    let ry = topY + 12;

    doc.font('Helvetica-Bold').fontSize(9).text('R.U.C.:', rightX + 10, ry, { continued: true });
    doc.font('Helvetica-Bold').fontSize(11).text(`  ${emisor.ruc}`);
    ry = doc.y + 10;

    doc.font('Helvetica-Bold').fontSize(13).text('FACTURA', rightX + 10, ry);
    ry = doc.y + 6;
    doc.font('Helvetica').fontSize(8).text(`No.  ${numeroComprobante}`, rightX + 10, ry);
    ry = doc.y + 10;

    doc.font('Helvetica-Bold').fontSize(8).text('NÚMERO DE AUTORIZACIÓN', rightX + 10, ry);
    ry = doc.y + 2;
    doc.font('Helvetica').fontSize(7).text(comprobante.numeroAutorizacion, rightX + 10, ry, { width: rightW - 20 });
    ry = doc.y + 8;

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('FECHA Y HORA DE AUTORIZACIÓN:', rightX + 10, ry, { width: rightW - 20 });
    ry = doc.y + 2;
    doc.font('Helvetica').fontSize(8).text(formatearFechaHora(comprobante.fechaAutorizacion), rightX + 10, ry);
    ry = doc.y + 8;

    doc.font('Helvetica-Bold').fontSize(8).text('AMBIENTE:', rightX + 10, ry, { continued: true });
    doc.font('Helvetica').text('  PRODUCCIÓN');
    ry = doc.y + 6;

    doc.font('Helvetica-Bold').fontSize(8).text('EMISIÓN:', rightX + 10, ry, { continued: true });
    doc.font('Helvetica').text('  NORMAL');
    ry = doc.y + 10;

    doc.font('Helvetica-Bold').fontSize(8).text('CLAVE DE ACCESO', rightX + 10, ry);
    ry = doc.y + 4;

    const barcodeW = rightW - 20;
    doc.image(barcodePng, rightX + 10, ry, { width: barcodeW, height: 34 });
    ry += 38;
    doc.font('Helvetica').fontSize(6).text(claveAcceso, rightX + 10, ry, { width: barcodeW, align: 'center' });

    // ===================== DATOS DEL COMPRADOR =====================
    const clientY = topY + topH + 10;
    const clientH = 66;
    doc.rect(M, clientY, CONTENT_W, clientH).stroke();

    const col2X = M + CONTENT_W * 0.62;
    let cy = clientY + 8;

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('Razón Social / Nombres y Apellidos:', M + 8, cy, { continued: true });
    doc.font('Helvetica').text(`  ${f.cliente?.nombre || ''}`);
    cy += 14;

    doc.font('Helvetica-Bold').fontSize(8).text('Identificación:', M + 8, cy, { continued: true });
    doc.font('Helvetica').text(`  ${f.cliente?.identificacion || ''}`);
    doc.font('Helvetica-Bold').fontSize(8).text('Placa / Matrícula:', col2X, cy);
    cy += 14;

    doc.font('Helvetica-Bold').fontSize(8).text('Fecha:', M + 8, cy, { continued: true });
    doc.font('Helvetica').text(`  ${formatearFecha(f.fechaEmision)}`);
    doc.font('Helvetica-Bold').fontSize(8).text('Guía:', col2X, cy);
    cy += 14;

    doc.font('Helvetica-Bold').fontSize(8).text('Dirección:', M + 8, cy, { continued: true });
    doc.font('Helvetica').text(`  ${f.cliente?.direccion || ''}`);

    // ===================== TABLA DE ÍTEMS =====================
    const colWidths = [35, 35, 35, 122, 78, 48, 35, 48, 39, 48];
    const colTitles = [
      'Cod.\nPrincipal',
      'Cod.\nAuxiliar',
      'Cantidad',
      'Descripción',
      'Detalle\nAdicional',
      'Precio\nUnitario',
      'Subsidio',
      'Precio sin\nSubsidio',
      'Descuento',
      'Precio\nTotal',
    ];

    const tableY = clientY + clientH + 10;
    const tableX = M;
    const headerH = 24;

    doc.font('Helvetica-Bold').fontSize(6.5);
    let cx = tableX;
    colWidths.forEach((w, i) => {
      doc.rect(cx, tableY, w, headerH).stroke();
      doc.text(colTitles[i], cx + 2, tableY + 4, { width: w - 4, align: 'center' });
      cx += w;
    });

    let rowY = tableY + headerH;
    doc.font('Helvetica').fontSize(7);

    (f.items || []).forEach((item) => {
      const subtotalItem = item.subtotal ?? item.cantidad * item.precioUnitario;
      const descHeight = doc.heightOfString(item.descripcion || '', { width: colWidths[3] - 4 });
      const rowH = Math.max(16, descHeight + 8);

      cx = tableX;
      const rowValues = [
        '0020',
        '',
        String(item.cantidad),
        item.descripcion,
        '',
        `$${item.precioUnitario.toFixed(2)}`,
        '0.00',
        `$${subtotalItem.toFixed(2)}`,
        '0.00',
        `$${subtotalItem.toFixed(2)}`,
      ];
      colWidths.forEach((w, i) => {
        doc.rect(cx, rowY, w, rowH).stroke();
        doc.text(rowValues[i], cx + 2, rowY + 4, {
          width: w - 4,
          align: i === 3 ? 'left' : 'center',
        });
        cx += w;
      });
      rowY += rowH;
    });

    // ===================== INFO ADICIONAL + FORMA DE PAGO =====================
    const bottomY = rowY + 10;
    const bottomLeftW = leftW;

    doc.rect(M, bottomY, bottomLeftW, 46).stroke();
    doc.moveTo(M + 70, bottomY).lineTo(M + 70, bottomY + 46).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(7)
      .text('Información Adicional', M, bottomY + 4, { width: bottomLeftW, align: 'center' });
    doc.font('Helvetica-Bold').fontSize(7).text('Teléfono:', M + 4, bottomY + 18);
    doc.font('Helvetica').fontSize(7).text(emisor.telefono || '—', M + 74, bottomY + 18);
    doc.font('Helvetica-Bold').fontSize(7).text('Email:', M + 4, bottomY + 32);
    doc.font('Helvetica').fontSize(7).text(emisor.email || '—', M + 74, bottomY + 32);

    const formaPagoY = bottomY + 54;
    doc.rect(M, formaPagoY, bottomLeftW, 28).stroke();
    doc.moveTo(M + bottomLeftW - 70, formaPagoY).lineTo(M + bottomLeftW - 70, formaPagoY + 28).stroke();
    doc.moveTo(M, formaPagoY + 14).lineTo(M + bottomLeftW, formaPagoY + 14).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(7)
      .text('Forma de pago', M, formaPagoY + 2, { width: bottomLeftW - 70, align: 'center' });
    doc.font('Helvetica-Bold').fontSize(7).text('Valor', M + bottomLeftW - 70, formaPagoY + 2, { width: 70, align: 'center' });
    doc
      .font('Helvetica')
      .fontSize(6.5)
      .text('01 - SIN UTILIZACIÓN DEL SISTEMA FINANCIERO', M + 3, formaPagoY + 17, { width: bottomLeftW - 76 });
    doc.text(`$${(f.totales?.total ?? 0).toFixed(2)}`, M + bottomLeftW - 70, formaPagoY + 17, {
      width: 66,
      align: 'center',
    });

    // ===================== BLOQUE DE TOTALES =====================
    const totalsRows = [
      ['SUBTOTAL 15%', f.totales?.subtotal ?? 0],
      ['SUBTOTAL NO OBJETO DE IVA', 0],
      ['SUBTOTAL EXENTO DE IVA', 0],
      ['SUBTOTAL SIN IMPUESTOS', f.totales?.subtotal ?? 0],
      ['TOTAL DESCUENTO', 0],
      ['ICE', 0],
      ['IVA 15%', f.totales?.iva ?? 0],
      ['IRBPNR', 0],
      ['PROPINA', 0],
    ];

    let totalsY = bottomY;
    const totalsRowH = 13.5;
    const labelW = rightW - 60;

    totalsRows.forEach(([label, value]) => {
      doc.rect(rightX, totalsY, rightW, totalsRowH).stroke();
      doc.moveTo(rightX + labelW, totalsY).lineTo(rightX + labelW, totalsY + totalsRowH).stroke();
      doc.font('Helvetica').fontSize(6.5).text(label, rightX + 4, totalsY + 3, { width: labelW - 8 });
      doc.text(Number(value).toFixed(2), rightX + labelW, totalsY + 3, { width: 56, align: 'right' });
      totalsY += totalsRowH;
    });

    doc.rect(rightX, totalsY, rightW, 18).fill('#0d3468');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9);
    doc.text('VALOR TOTAL', rightX + 4, totalsY + 4, { width: labelW - 8 });
    doc.text(`$${(f.totales?.total ?? 0).toFixed(2)}`, rightX + labelW, totalsY + 4, { width: 56, align: 'right' });
    doc.fillColor('#000000');
    totalsY += 18;

    const ultimaFilaH = 32;
    doc.rect(rightX, totalsY, rightW, ultimaFilaH).stroke();
    doc.moveTo(rightX + labelW, totalsY).lineTo(rightX + labelW, totalsY + ultimaFilaH).stroke();

    doc
      .font('Helvetica')
      .fontSize(6.5)
      .text('VALOR TOTAL SIN SUBSIDIO', rightX + 4, totalsY + 3, { width: labelW - 8 });
    doc.text('0.00', rightX + labelW, totalsY + 3, { width: 56, align: 'right' });

    doc
      .font('Helvetica')
      .fontSize(5.5)
      .text('AHORRO POR SUBSIDIO\n(Incluye IVA cuando corresponda)', rightX + 4, totalsY + 13, {
        width: labelW - 8,
        lineGap: 1,
      });
    doc.font('Helvetica').fontSize(6.5).text('0.00', rightX + labelW, totalsY + 16, { width: 56, align: 'right' });

    doc.end();

    stream.on('finish', () => {
      const urlRide = `${baseUrl(req)}/storage/pdf/${claveAcceso}.pdf`;
      upsertComprobante({ ...comprobante, urlRide });
      return res.json({ urlRide });
    });

    stream.on('error', (err) => {
      console.error(err);
      return res.status(500).json({ mensaje: 'Error generando el PDF del RIDE.' });
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ mensaje: 'Error inesperado generando el RIDE.' });
  }
});

// ---------- 5) ACTUALIZAR ANÁLISIS DE IA DESDE N8N ----------
app.post('/api/sri/actualizar-ia', (req, res) => {
  const { claveAcceso, categoriaIa, categoria_ia, categoria, estadoIa, iaOutput } = req.body;

  const existente = buscarPorClave(claveAcceso);
  if (!existente) {
    return res.status(404).json({
      estado: 'ERROR',
      mensaje: 'Comprobante no encontrado para asociar el análisis de IA.',
    });
  }

  // Acepta la categoría en cualquier formato enviado por n8n
  const categoriaFinal = categoriaIa || categoria_ia || categoria || 'General';

  const actualizado = upsertComprobante({
    ...existente,
    categoriaIa: categoriaFinal,
    estadoIa: estadoIa || 'OK',
    iaOutput: iaOutput || '',
  });

  return res.json({ estado: 'OK', registro: actualizado });
});

// ---------- 6) HISTORIAL DE COMPROBANTES (PARA PORTAL WEB Y IA) ----------

// Endpoint para el PORTAL WEB (Devuelve la estructura completa pero sin el base64 del logo)
app.get('/api/sri/comprobantes', (req, res) => {
  const lista = leerComprobantes().filter((c) => c.estadoAutorizacion === 'AUTORIZADO');

  // Clonar y eliminar solo el logo pesado
  const listaLimpia = JSON.parse(JSON.stringify(lista));
  listaLimpia.forEach((c) => {
    if (c.factura?.emisor?.logo) {
      delete c.factura.emisor.logo;
    }
  });

  return res.json(listaLimpia);
});

// Endpoint OPTIMIZADO PARA IA (Groq en n8n) - Devuelve solo campos clave para ahorrar tokens
app.get('/api/sri/comprobantes-ia', (req, res) => {
  const lista = leerComprobantes().filter((c) => c.estadoAutorizacion === 'AUTORIZADO');

  const listaLimpia = lista.map((c) => ({
    cliente: c.factura?.cliente?.nombre || 'N/A',
    identificacion: c.factura?.cliente?.identificacion || 'N/A',
    fecha: c.factura?.fechaEmision ? c.factura.fechaEmision.split('T')[0] : 'N/A',
    categoria: c.categoriaIa || 'General',
    total: c.factura?.totales?.total ?? 0,
    claveAcceso: c.claveAcceso
  }));

  return res.json(listaLimpia);
});

// ---------- 6.1) BÚSQUEDA POR CÉDULA / IDENTIFICACIÓN ----------

// Endpoint para el PORTAL WEB por cédula
app.get('/api/sri/comprobantes/cliente/:identificacion', (req, res) => {
  const { identificacion } = req.params;
  const lista = leerComprobantes().filter(
    (c) => c.estadoAutorizacion === 'AUTORIZADO' &&
      c.factura?.cliente?.identificacion === identificacion
  );

  if (lista.length === 0) {
    return res.status(404).json({ mensaje: 'No se encontraron facturas para esta cédula.' });
  }

  // Clonar y eliminar solo el logo pesado
  const listaLimpia = JSON.parse(JSON.stringify(lista));
  listaLimpia.forEach((c) => {
    if (c.factura?.emisor?.logo) {
      delete c.factura.emisor.logo;
    }
  });

  return res.json(listaLimpia);
});

// Endpoint OPTIMIZADO PARA IA por cédula (Usar en la Tool de n8n)
app.get('/api/sri/comprobantes-ia/cliente/:identificacion', (req, res) => {
  const { identificacion } = req.params;
  const lista = leerComprobantes().filter(
    (c) => c.estadoAutorizacion === 'AUTORIZADO' &&
      c.factura?.cliente?.identificacion === identificacion
  );

  if (lista.length === 0) {
    return res.status(404).json({ mensaje: 'No se encontraron facturas para esta cédula.' });
  }

  const listaLimpia = lista.map((c) => ({
    cliente: c.factura?.cliente?.nombre || 'N/A',
    identificacion: c.factura?.cliente?.identificacion || 'N/A',
    fecha: c.factura?.fechaEmision ? c.factura.fechaEmision.split('T')[0] : 'N/A',
    categoria: c.categoriaIa || 'General',
    total: c.factura?.totales?.total ?? 0,
    claveAcceso: c.claveAcceso
  }));

  return res.json(listaLimpia);
});

// ---------- Utilidades ----------
function baseUrl(req) {
  return `${req.protocol}://${req.get('host')}`;
}

function dibujarLogoGenerico(doc, razonSocial, M, topY) {
  const iniciales =
    (razonSocial || '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || 'FS';

  doc.roundedRect(M + 10, topY + 10, 46, 46, 6).fill('#0d3468');
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text(iniciales, M + 10, topY + 24, { width: 46, align: 'center' });
  doc.fillColor('#000000');
}

function formatearFecha(iso) {
  const d = iso ? new Date(iso) : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatearFechaHora(iso) {
  const d = iso ? new Date(iso) : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`;
}

function escaparXml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

app.listen(PORT, () => {
  console.log(`✅ Simulador del SRI escuchando en http://localhost:${PORT}`);
  console.log(`   Portal de consulta: http://localhost:${PORT}/`);
});