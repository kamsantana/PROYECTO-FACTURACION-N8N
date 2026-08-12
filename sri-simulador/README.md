# Parte 3 · Simulador del SRI

Servidor Express que imita el portal "SRI en Línea" con fines académicos:
recepción, autorización, generación de RIDE (PDF) y XML, e historial
público de comprobantes.

## Instalación

```bash
cd sri-simulador
npm install
npm start
```

El servidor queda escuchando en `http://localhost:4000`.

- Portal visual (historial de comprobantes): `http://localhost:4000/`
- Endpoints usados por n8n:
  - `POST /api/sri/recepcion`
  - `POST /api/sri/autorizacion`
  - `POST /api/sri/generar-xml`
  - `POST /api/sri/generar-ride`
  - `GET /api/sri/comprobantes`

## Persistencia

Los comprobantes se guardan en `data/comprobantes.json`. Los archivos
generados quedan en:

- `storage/pdf/{claveAcceso}.pdf` (RIDE)
- `storage/xml/{claveAcceso}.xml` (XML autorizado)

Ambos se sirven como archivos estáticos en `/storage/...`, por lo que los
enlaces "Ver RIDE" y "Ver XML" del cliente funcionan directamente.

## Reiniciar el historial (opcional)

Para limpiar el historial de comprobantes durante tus pruebas:

```bash
echo "[]" > data/comprobantes.json
rm -f storage/pdf/*.pdf storage/xml/*.xml
```

## Diseño del RIDE

El PDF (RIDE) generado en `POST /api/sri/generar-ride` replica el layout
típico de una factura electrónica autorizada por el SRI:

- Caja izquierda con logo genérico (dibujado con vectores, sin depender de
  ninguna imagen externa — usa las iniciales de la razón social), datos del
  emisor y dirección.
- Caja derecha con R.U.C., "FACTURA", número de comprobante, número de
  autorización, fecha/hora de autorización, ambiente, emisión, clave de
  acceso y su código de barras (Code128).
- Caja de datos del comprador.
- Tabla de ítems con las 10 columnas estándar (Cod. Principal, Cod.
  Auxiliar, Cantidad, Descripción, Detalle Adicional, Precio Unitario,
  Subsidio, Precio sin Subsidio, Descuento, Precio Total).
- Bloque de totales (subtotales, IVA 15%, ICE, IRBPNR, propina, valor
  total) y forma de pago.

Para cambiar el logo por uno propio (una imagen real en vez del genérico
dibujado), reemplaza en `server.js`, dentro de `/api/sri/generar-ride`, el
bloque que dibuja `doc.roundedRect(...).fill(...)` + iniciales, por:

```js
doc.image('ruta/a/tu-logo.png', M + 10, topY + 10, { width: 46, height: 46 });
```

(coloca el archivo de imagen, por ejemplo, en `sri-simulador/assets/logo.png`).

## Notas para el jurado

Este simulador **no** se conecta a los servidores reales del SRI. Los
estados "RECIBIDA" y "AUTORIZADO", el número de autorización y la
estampa de fecha/hora son generados localmente para efectos de
demostración del flujo completo de facturación electrónica.
