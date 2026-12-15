# 🎄 La Correspondencia de Santa

Aplicación web navideña construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, lista para desplegarse en **Vercel** (deploy principal) o en contenedor sobre **Google Cloud Run** (deploy alternativo).

Permite escribir una carta al Polo Norte, recibir al instante una respuesta cálida de Santa Claus en formato de postal navideña y explorar el buzón con las cartas recientes.

🌐 **Demo en vivo (Vercel, principal):** https://correspondencia-santa.vercel.app

☁️ **Deploy alternativo (Google Cloud Run):** https://correspondencia-santa-829378481170.us-central1.run.app/ _(puede estar caído por falta de créditos de GCP)_

---

## ✨ Funcionalidades

- **Formulario de carta (panel izquierdo):**
  - Campos para **Tu nombre** (máx. 80 caracteres), **Tu ciudad** (máx. 80 caracteres) y **Tu carta para Santa** (máx. 500 caracteres con contador en vivo).
  - **Chips de sugerencias rápidas** para inspirar el mensaje con un clic.
  - Validación en cliente y servidor (sin campos vacíos y límite estricto de 500 caracteres).
- **Buzón postal navideño (panel derecho):**
  - **Pestaña "Postal de Santa":** muestra el estado de entrega (*"Los elfos están entregando tu carta..."*) y renderiza la respuesta en una postal con borde de correo aéreo, sello del Polo Norte y copia del mensaje enviado.
  - **Pestaña "Cartas recientes":** lista las últimas cartas recibidas (hasta 50 en memoria del servidor) con opción para abrir cada postal completa.
- **Footer con datos del autor:** enlace a GitHub y LinkedIn.

---

## 🧰 Stack técnico

| Capa | Tecnología |
| --- | --- |
| Framework | [Next.js 15](https://nextjs.org/) (App Router, `output: "standalone"`) |
| Lenguaje | [TypeScript](https://www.typescriptlang.org/) (`strict: true`) |
| UI y estilos | React 19 + [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`) |
| Herramienta de desarrollo | Google Antigravity |
| Linter | ESLint 9 (`eslint-config-next`) |
| Contenedor | Docker multi-etapa (`node:22-alpine`, usuario `nextjs`, `0.0.0.0:8080`) |
| Hosting principal | Vercel (`vercel.json`) |
| Hosting alternativo / CI-CD | Google Cloud Run + Cloud Build + Artifact Registry |

---

## 📁 Estructura del proyecto

```text
correspondencia-santa/
├── public/
│   └── .gitkeep                 # Garantiza public/ para la etapa runner de Docker
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── carta/
│   │   │       └── route.ts     # Endpoints GET y POST /api/carta
│   │   ├── globals.css          # Tailwind CSS v4 y utilidades de estilo navideño
│   │   ├── layout.tsx           # Layout raíz y metadatos
│   │   └── page.tsx             # Interfaz principal en dos paneles
│   ├── components/
│   │   └── Footer.tsx           # Pie de página con autor y redes
│   └── lib/
│       ├── santa.ts             # Respuestas con Gemini y plantillas de respaldo
│       └── store.ts             # Almacén en memoria del servidor (máx. 50 cartas)
├── .dockerignore
├── .eslintrc.json
├── .gcloudignore
├── .gitignore
├── Dockerfile
├── vercel.json
├── README.md
├── SPEC.md
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

---

## 🔌 API

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/carta` | Devuelve las cartas recientes almacenadas en memoria (`{ cartas }`). |
| `POST` | `/api/carta` | Valida `{ nombre, ciudad, carta }`, genera la respuesta de Santa, la guarda en memoria y devuelve `201 Created` con `{ carta }`. |

> **Nota de arquitectura:** `generarRespuesta({ nombre, ciudad, carta })` usa Gemini con Vertex AI cuando está configurado; si falla o falta configuración, utiliza las plantillas festivas existentes.

---

## 💻 Cómo levantar en local

### Requisitos previos
- **Node.js 22+** (probado con Node `v25.8.1`)
- **npm**

### Pasos

1. Clona el repositorio e ingresa al directorio:
   ```bash
   git clone https://github.com/FabianNorbertoEscobar/correspondencia-santa.git
   cd correspondencia-santa
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

Para usar Gemini localmente, ejecuta `gcloud auth application-default login` y configura `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION=global` y `GEMINI_MODEL=gemini-3.8-flash`. Sin estas variables se utilizan las plantillas.

En Vercel, la aplicación usa federación OIDC con Google Cloud: no se guarda una clave privada. Las variables `GCP_PROJECT_NUMBER`, `GCP_SERVICE_ACCOUNT_EMAIL`, `GCP_WORKLOAD_IDENTITY_POOL_ID` y `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID` se configuran como variables privadas del proyecto.

### Comandos de verificación y build local

```bash
npx tsc --noEmit   # Verificación de tipos TypeScript
npm run lint       # Análisis estático con ESLint
npm test           # Pruebas de Gemini y de las plantillas
npm run build      # Compilación de producción (genera .next/standalone)
npm run start      # Sirve el build de producción en http://localhost:3000
```

Las pruebas requieren Node.js 22.6 o superior y usan las opciones experimentales de Node para simular el SDK.

Si quieres probar localmente la imagen Docker exactamente como corre en Cloud Run:

```bash
docker build -t correspondencia-santa .
docker run --rm -p 8080:8080 correspondencia-santa
```

---

## 🚀 Deploy principal (Vercel)

Vercel detecta Next.js automáticamente; `vercel.json` fija el framework y los comandos de build.

### Opción A: desde el dashboard (recomendada, con deploy continuo)
1. Entra a [vercel.com/new](https://vercel.com/new) e inicia sesión con GitHub.
2. Importa el repositorio `FabianNorbertoEscobar/correspondencia-santa`.
3. Deja los valores por defecto y pulsa **Deploy**. Cada push a `main` se redespliega solo.

### Opción B: con la CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

> **Limitación:** en Vercel (serverless) la memoria no se comparte entre instancias, por lo que las "cartas recientes" (`src/lib/store.ts`) pueden reiniciarse o variar entre invocaciones. Para persistencia real, ver Pendientes.

---

## 🚀 Deploy alternativo (Google Cloud Run)

### Requisitos previos
- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) instalada
- Un proyecto de Google Cloud con **facturación habilitada**

### Pasos

1. Inicia sesión y selecciona tu proyecto:
   ```bash
   gcloud auth login
   gcloud config set project <TU_PROJECT_ID>
   ```

2. Habilita las APIs necesarias:
   ```bash
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com aiplatform.googleapis.com
   ```

3. Despliega desde la raíz del proyecto (usando `Dockerfile` y `.gcloudignore`):
   ```bash
   gcloud run deploy correspondencia-santa \
     --source . \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars 'GOOGLE_CLOUD_PROJECT=<TU_PROJECT_ID>,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.8-flash'
   ```

El contenedor escucha en `0.0.0.0:8080` mediante el servidor `standalone` de Next.js.
La cuenta de servicio de Cloud Run necesita el rol `roles/aiplatform.user`. Las llamadas a Gemini pueden generar cargos; las alertas de presupuesto no los limitan automáticamente.

---

## 🗺️ Pendientes / Próximas mejoras

- Reemplazar el almacenamiento en memoria (`src/lib/store.ts`) por una base de datos persistente (Firestore, PostgreSQL/Cloud SQL o Supabase).
- Agregar pruebas unitarias y de integración para la API.

Para más detalles técnicos de diseño, consulta [SPEC.md](SPEC.md).

---

## 👤 Autor

**Fabián Norberto Escobar**
- GitHub: [FabianNorbertoEscobar](https://github.com/FabianNorbertoEscobar)
- LinkedIn: [Fabián Norberto Escobar](https://www.linkedin.com/in/fabian-norberto-escobar/)
