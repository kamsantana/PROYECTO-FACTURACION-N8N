# 🧾 SISTEMA AUTOMATIZADO PARA LA SIMULACIÓN DE FACTURACIÓN ELECTRÓNICA MEDIANTE LA PLATAFORMA N8N

Sistema web y empresarial para la **simulación de facturación electrónica**, desarrollado con **Next.js, Node.js, Express, n8n e Inteligencia Artificial**. El proyecto está adaptado a la estructura y procesos de comprobantes electrónicos utilizados por el **Servicio de Rentas Internas (SRI) del Ecuador** y permite automatizar la emisión, autorización simulada, generación de comprobantes, almacenamiento, notificaciones y consulta mediante Telegram.

> ⚠️ **Importante:** Este proyecto es un **simulador académico/local del SRI**. No representa una conexión oficial con los servicios productivos del SRI ni permite emitir comprobantes tributarios reales.

---

## 📋 Descripción del proyecto

El sistema está compuesto por tres componentes principales:

1. **Cliente web** desarrollado con Next.js.
2. **Backend / Simulador del SRI** desarrollado con Node.js y Express.
3. **Automatización mediante n8n**, incluyendo el agente conversacional de Telegram con Inteligencia Artificial.

El sistema permite automatizar el procesamiento de una factura electrónica desde su recepción hasta la generación del XML, RIDE (PDF), respaldo en Google Drive, notificación por correo electrónico y consulta mediante Telegram.

---

# 🏗️ Arquitectura del sistema

```text
                    ┌─────────────────────────┐
                    │      CLIENTE WEB         │
                    │      Next.js 14.2.5      │
                    └────────────┬────────────┘
                                 │
                                 │ HTTP
                                 ▼
                    ┌─────────────────────────┐
                    │       n8n 2.22.6         │
                    │     Workflow 1           │
                    │ Emisión y Autorización   │
                    └────────────┬────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
              ▼                  ▼                  ▼
      ┌───────────────┐  ┌───────────────┐  ┌───────────────┐
      │ Generación    │  │ Simulador SRI │  │ Notificación  │
      │ Clave / XML   │  │ Node/Express  │  │ SMTP / Email  │
      └───────────────┘  └───────┬───────┘  └───────────────┘
                                  │
                                  ▼
                         ┌─────────────────┐
                         │  Generación RIDE│
                         │      PDF        │
                         └────────┬────────┘
                                  │
                     ┌────────────┴────────────┐
                     │                         │
                     ▼                         ▼
             ┌───────────────┐        ┌─────────────────┐
             │ Google Drive  │        │ API Comprobantes│
             │ PDF / XML     │        │      /consulta  │
             └───────────────┘        └────────┬────────┘
                                               │
                                               ▼
                                    ┌──────────────────────┐
                                    │      n8n 2.22.6       │
                                    │      Workflow 2       │
                                    │  Agente Telegram + IA │
                                    └──────────┬───────────┘
                                               │
                                               ▼
                                    ┌──────────────────────┐
                                    │    Bot de Telegram   │
                                    └──────────────────────┘
```

---

# 🛠️ Stack tecnológico

## Frontend

| Tecnología |              Versión |
| ---------- | -------------------: |
| Next.js    |           **14.2.5** |
| Node.js    |          **22.20.0** |
| npm        | Incluido con Node.js |

El cliente web se encuentra en:

```text
cliente-facturasimple/
```

---

## Backend

El backend / simulador local del SRI está desarrollado con:

* Node.js
* Express
* PDFKit
* bwip-js
* CORS

Servidor local:

```text
http://localhost:4000
```

El backend se encarga de:

* Recibir comprobantes.
* Simular la recepción del SRI.
* Simular la autorización.
* Generar XML.
* Generar RIDE en PDF.
* Consultar comprobantes.
* Proporcionar información al agente de IA.

---

## Automatización

| Tecnología |     Versión |
| ---------- | ----------: |
| n8n        |  **2.22.6** |
| Node.js    | **22.20.0** |

Los workflows se encuentran en:

```text
n8n-workflow/
```

---

# 🤖 Inteligencia Artificial

El agente conversacional utiliza:

**Groq API**

Modelo:

```text
llama-3.3-70b-versatile
```

### Herramientas del agente

#### `buscar_factura`

Permite consultar los comprobantes almacenados en el backend.

```text
GET http://localhost:4000/api/sri/comprobantes-ia
```

#### `enviar_correo`

Permite enviar información o comprobantes mediante correo electrónico utilizando SMTP.

### Memoria conversacional

Se utiliza:

```text
Simple Memory
Window Buffer Memory
LangChain
```

Esto permite mantener el contexto de las conversaciones realizadas mediante Telegram.

---

# 🔄 Flujos de n8n

El proyecto utiliza dos workflows principales:

```text
n8n-workflow/
│
├── 1 - Emision y Autorizacion en Tiempo Real
│
└── 2 - Chatbot Telegram SRI
```

---

# 🚀 Flujo 1 — Emisión y Autorización en Tiempo Real

```text
[ Webhook Recibir Factura ]
             │
             ▼
[ Generar Clave de Acceso ]
             │
             ▼
[ SRI Recepción ]
             │
             ▼
      [ Recepción OK? ]
        │           │
      TRUE        FALSE
        │           │
        ▼           ▼
[ SRI Autorización ]  [ Responder Error ]
        │
        ▼
[ SRI Generar XML ]
        │
        ▼
[ SRI Generar RIDE ]
        │
        ▼
[ Preparar Respuesta Final ]
        │
        ├──────────► [ Responder al Cliente ]
        │
        └──────────► [ Descargar PDF/XML ]
                            │
                   ┌────────┴────────┐
                   ▼                 ▼
             [ Send Email ]   [ Google Drive ]
```

---

# 🤖 Flujo 2 — Chatbot Telegram SRI

```text
[ Telegram Trigger ]
          │
          ▼
     [ AI Agent ]
          │
     ┌────┴────┐
     │         │
     ▼         ▼
[ buscar ]  [ enviar ]
[ factura ] [ correo ]
     │         │
     └────┬────┘
          │
          ▼
    [ Telegram API ]
```

---

# 📦 Requisitos del sistema

Para ejecutar el proyecto se requiere:

* **Node.js 22.20.0**
* **Next.js 14.2.5**
* **n8n 2.22.6**
* npm
* Cuenta de Groq
* API Key de Groq
* Cuenta de Google Drive
* Credenciales SMTP
* Bot de Telegram
* Git

> Se recomienda utilizar las mismas versiones indicadas en este documento para mantener la compatibilidad con el proyecto.

---

# 🔧 Instalación

## 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
```

Ingresar al proyecto:

```bash
cd proyecto-facturacion
```

---

## 2. Instalar el backend

Ingresar a la carpeta correspondiente al servidor:

```bash
cd servidor
```

Instalar dependencias:

```bash
npm install
```

Iniciar el servidor:

```bash
npm start
```

El backend estará disponible en:

```text
http://localhost:4000
```

> El nombre exacto de la carpeta del backend debe coincidir con la estructura existente en el repositorio.

---

# 🌐 3. Ejecutar el cliente web

Ingresar a:

```bash
cd cliente-facturasimple
```

Instalar dependencias:

```bash
npm install
```

Ejecutar el proyecto:

```bash
npm run dev
```

El cliente Next.js se ejecutará normalmente en:

```text
http://localhost:3000
```

---

# ⚙️ 4. Ejecutar n8n

Desde la carpeta:

```text
n8n-workflow/
```

se puede verificar la versión instalada mediante:

```bash
npx n8n --version
```

Versión utilizada:

```text
2.22.6
```

Para iniciar n8n:

```bash
npx n8n
```

Posteriormente acceder a la interfaz web de n8n.

---

# 📥 Importación de workflows

En n8n:

1. Abrir **Workflows**.
2. Seleccionar la opción para importar un workflow.
3. Importar:

```text
1 - Emision y Autorizacion en Tiempo Real
```

4. Importar:

```text
2 - Chatbot Telegram SRI
```

5. Configurar las credenciales.
6. Verificar las URL del backend.
7. Verificar las credenciales de Groq.
8. Configurar Google Drive.
9. Configurar SMTP.
10. Configurar Telegram.
11. Activar ambos workflows.

---

# 🔐 Credenciales requeridas

| Servicio     | Credencial           |
| ------------ | -------------------- |
| Groq         | API Key              |
| Google Drive | OAuth2               |
| SMTP         | Usuario y contraseña |
| Telegram     | Bot Token            |

> ⚠️ **No subir credenciales al repositorio de GitHub.**

Nunca publicar:

```text
GROQ_API_KEY
TELEGRAM_BOT_TOKEN
SMTP_PASSWORD
GOOGLE_CLIENT_SECRET
GOOGLE_REFRESH_TOKEN
```

Se recomienda utilizar las credenciales administradas directamente por n8n o variables de entorno.

---

# 🧪 Casos de uso

## Emisión de factura

El cliente web envía la información de la factura.

El sistema:

```text
1. Recibe la factura.
2. Genera la clave de acceso.
3. Simula la recepción.
4. Simula la autorización.
5. Genera el XML.
6. Genera el RIDE.
7. Envía una notificación.
8. Respalda el PDF.
9. Respalda el XML.
```

---

## Consulta mediante Telegram

Ejemplo:

```text
Usuario:
Busca mis facturas de servicios.
```

El agente consulta automáticamente:

```text
GET /api/sri/comprobantes-ia
```

y devuelve los resultados al usuario.

---

## Reenvío por correo

Ejemplo:

```text
Usuario:
Envíame la primera factura al correo usuario@ejemplo.com
```

El agente utiliza:

```text
enviar_correo
```

para realizar el envío mediante SMTP.

---

# 📊 Funcionalidades

| Funcionalidad                      | Estado |
| ---------------------------------- | :----: |
| Cliente web                        |    ✅   |
| Next.js                            |    ✅   |
| Recepción de facturas              |    ✅   |
| Generación de clave de acceso      |    ✅   |
| Simulación de recepción SRI        |    ✅   |
| Simulación de autorización SRI     |    ✅   |
| Generación XML                     |    ✅   |
| Generación RIDE PDF                |    ✅   |
| Envío de correo                    |    ✅   |
| Respaldo en Google Drive           |    ✅   |
| Bot de Telegram                    |    ✅   |
| Agente de IA                       |    ✅   |
| Consulta de comprobantes           |    ✅   |
| Filtrado mediante lenguaje natural |    ✅   |
| Reenvío por correo                 |    ✅   |
| Memoria conversacional             |    ✅   |

---

# 📁 Estructura del proyecto

```text
proyecto-facturacion/
│
├── cliente-facturasimple/
│   ├── app/
│   ├── components/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── n8n-workflow/
│   ├── 1 - Emision y Autorizacion en Tiempo Real
│   ├── 2 - Chatbot Telegram SRI
│   └── ...
│
├── servidor/
│   ├── server.js
│   ├── package.json
│   ├── data/
│   └── storage/
│
├── .gitignore
└── README.md
```

> La estructura de carpetas puede variar ligeramente dependiendo de la organización final del repositorio.

---

# 🧰 Versiones utilizadas

Las versiones verificadas durante el desarrollo son:

```text
Node.js     v22.20.0
Next.js     14.2.5
n8n         2.22.6
```

Comandos utilizados para verificar las versiones:

```powershell
node -v
```

Resultado:

```text
v22.20.0
```

Para verificar Next.js:

```powershell
npm list next
```

Resultado:

```text
next@14.2.5
```

Para verificar n8n:

```powershell
npx n8n --version
```

Resultado:

```text
2.22.6
```

---

# 🔒 Seguridad

Agregar al `.gitignore`:

```gitignore
node_modules/
.env
.env.*
!.env.example

storage/
data/

*.log

credentials/
secrets/
```

No se deben subir al repositorio:

```text
API Keys
Tokens
Contraseñas
Credenciales SMTP
Credenciales de Google
Token del Bot de Telegram
```

---

# 📌 Consideraciones importantes

Este proyecto tiene fines:

* Académicos.
* Educativos.
* Demostrativos.
* De desarrollo local.

El sistema **no sustituye al sistema oficial del SRI**.

La comunicación con el SRI es simulada mediante un backend local desarrollado para representar los procesos de recepción y autorización de comprobantes electrónicos.

---

# 🎓 Contexto académico

El proyecto demuestra la integración de diferentes tecnologías para automatizar un proceso empresarial:

```text
                    ┌───────────────┐
                    │    Next.js    │
                    │  Cliente Web  │
                    └───────┬───────┘
                            │
                            ▼
                    ┌───────────────┐
                    │     n8n       │
                    │ Automatización│
                    └───────┬───────┘
                            │
             ┌──────────────┼──────────────┐
             ▼              ▼              ▼
        ┌─────────┐   ┌──────────┐   ┌──────────┐
        │ Node.js │   │  Groq IA │   │ Telegram │
        └─────────┘   └──────────┘   └──────────┘
             │
             ▼
        ┌──────────┐
        │ Google   │
        │ Drive    │
        └──────────┘
```

El proyecto integra:

* Desarrollo web.
* Automatización de procesos.
* APIs REST.
* Facturación electrónica.
* Generación de documentos.
* Inteligencia Artificial.
* Telegram.
* Correo electrónico.
* Almacenamiento en la nube.

---

# 👥 Créditos y autoría

**Proyecto:**

> Sistema Automatizado para la Simulación de Facturación Electrónica mediante la Plataforma n8n

**Desarrollado para:**

**Ferretería Proferret S.A.S.**

**Institución:**

**Instituto Superior Tecnológico Yavirac**

**Autores:**

**Kevin Adrian Santana Maldonado**
**Alex Robinson Zaruma Suntasig**

**Contacto:**

`kam.santana@yavirac.edu.ec`
`ars.zaruma@yavirac.edu.ec`

---

# 📄 Licencia

Proyecto desarrollado con fines académicos y demostrativos.

El código puede utilizarse como referencia para proyectos educativos relacionados con:

* n8n
* Next.js
* Node.js
* Automatización de procesos
* Facturación electrónica
* APIs REST
* Inteligencia Artificial
* Telegram Bots
* Google Drive
* Integración de servicios
