# Especificación técnica — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña en la que las personas pueden escribir una carta dirigida al Polo Norte, enviarla y recibir al instante una respuesta personalizada de Santa Claus en formato de postal, además de consultar un buzón con las cartas enviadas recientemente.

La aplicación puede generar respuestas con Gemini en **Google Cloud Run**, usando autenticación de la cuenta de servicio y plantillas locales como respaldo.

---

## 2. Stack técnico

- **Framework:** Next.js 15 (`App Router`, `output: "standalone"`)
- **Lenguaje:** TypeScript (`strict: true`)
- **IA:** Google Gen AI SDK (`@google/genai`) con Vertex AI y credenciales ADC, sin API keys.
- **UI y estilos:** React 19 + Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Calidad de código:** ESLint 9 (`eslint-config-next`)
- **Contenedorización y despliegue:** Docker multi-etapa (`node:22-alpine`, puerto `8080`, host `0.0.0.0`) para Google Cloud Run

---

## 3. Funcionalidades

### Formulario de envío
- Ubicado en el panel izquierdo de [src/app/page.tsx](src/app/page.tsx).
- Campos requeridos:
  - **Tu nombre** (máximo 80 caracteres)
  - **Tu ciudad** (máximo 80 caracteres)
  - **Tu carta para Santa** (máximo 500 caracteres, con contador en vivo)
- **Chips de sugerencias rápidas:** cuatro botones predefinidos que rellenan el área de texto para facilitar la escritura (*Agradecer por este año*, *Preguntar por Rodolfo y los elfos*, *Desear salud y unión*, *Contar un buen deseo*).
- Validación tanto en el cliente como en el servidor (`POST /api/carta`), rechazando campos vacíos o cartas que superen los 500 caracteres con mensajes claros en español (`HTTP 400`).

### Postal de Santa
- Pestaña **"Postal de Santa"** en el panel derecho del buzón postal navideño.
- Al enviar el formulario, cambia automáticamente a esta pestaña y muestra el estado de carga `"Los elfos están entregando tu carta..."`.
- Una vez recibida la respuesta (`HTTP 201`), renderiza una postal con borde de correo aéreo navideño, sello del Polo Norte, destinatario, ciudad, fecha/hora, el mensaje generado por `generarRespuesta({ nombre, ciudad, carta })` y una copia del mensaje enviado.

### Cartas recientes
- Pestaña **"Cartas recientes"** en el panel derecho, con contador dinámico de cartas recibidas.
- Al cargar la página consulta `GET /api/cartas` (`dynamic = "force-dynamic"`) y se actualiza inmediatamente tras cada nuevo envío.
- Muestra las últimas 20 respuestas de Firestore, ordenadas por fecha descendente, con nombre, ciudad, fecha y un botón **"Ver postal completa"**.

### Footer
- Componente dedicado en [src/components/Footer.tsx](src/components/Footer.tsx), integrado al pie de la interfaz principal en [src/app/page.tsx](src/app/page.tsx).
- Mantiene la estética navideña cálida, buen contraste y diseño responsivo en escritorio y móvil.
- Muestra el nombre del autor (**Fabián Norberto Escobar**) inmediatamente a la izquierda de los enlaces externos seguros (`target="_blank"` y `rel="noopener noreferrer"`):
  - **GitHub:** `https://github.com/FabianNorbertoEscobar`
  - **LinkedIn:** `https://www.linkedin.com/in/fabian-norberto-escobar/`

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── public/
│   └── .gitkeep                 # Garantiza la existencia de public/ para el Dockerfile
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── carta/
│   │   │   │   └── route.ts     # POST /api/carta con validaciones y guardado
│   │   │   └── cartas/
│   │   │       └── route.ts     # GET /api/cartas, historial reciente
│   │   ├── globals.css          # Tailwind CSS v4, paleta navideña y clase .borde-postal
│   │   ├── layout.tsx           # Layout raíz (lang="es") y metadatos
│   │   └── page.tsx             # Interfaz principal en dos paneles (formulario + buzón)
│   ├── components/
│   │   └── Footer.tsx           # Pie de página con enlaces a GitHub y LinkedIn
│   └── lib/
│       ├── carta-types.ts       # Tipos de carta compartidos con la interfaz
│       ├── santa.ts             # Gemini, prompt de Santa, respaldo y límites
│       └── store.ts             # Acceso servidor a Cloud Firestore
├── .dockerignore                # Excluye node_modules, .next, .git, .env*, etc.
├── .eslintrc.json               # Reglas next/core-web-vitals y next/typescript
├── .gcloudignore                # Excluye node_modules, .next, .git, .env*, etc.
├── .gitignore                   # Exclusiones estándar de Next.js y archivos .env*
├── Dockerfile                   # Build multi-etapa para Cloud Run (0.0.0.0:8080)
├── README.md                    # Documentación principal para GitHub
├── SPEC.md                      # Especificación técnica del proyecto
├── next.config.ts               # Configuración Next.js con output: "standalone"
├── package.json                 # Scripts y dependencias
├── postcss.config.mjs           # Plugin @tailwindcss/postcss
└── tsconfig.json                # Configuración TypeScript y alias @/*
```

---

## 5. Cómo correr en local

Requisitos previos: **Node.js 22+** (probado en `v25.8.1`) y **npm**.

Para probar Gemini localmente, ejecutar `gcloud auth application-default login` y configurar `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` y `GEMINI_MODEL` como en el despliegue. Sin configuración de IA se usan las plantillas.

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   La aplicación estará disponible en `http://localhost:3000`.

3. Comandos adicionales de verificación y producción local:
   ```bash
   npx tsc --noEmit   # Verificación de tipos
   npm run lint       # Análisis estático con ESLint
   npm run build      # Compilación de producción (genera .next/standalone)
   ```

   Para probar localmente el servidor `standalone` igual que en Cloud Run:
   ```bash
   PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
   ```
   *(En Windows PowerShell, asignar `$env:PORT="8080"` y `$env:HOSTNAME="0.0.0.0"` antes de ejecutar `node .next/standalone/server.js`, teniendo en cuenta copiar `.next/static` y `public` si se ejecuta fuera de Docker).*

---

## 6. Cómo desplegar en Cloud Run

1. Verificar proyecto activo y APIs habilitadas (`run.googleapis.com`, `cloudbuild.googleapis.com`, `artifactregistry.googleapis.com`, `aiplatform.googleapis.com`, `firestore.googleapis.com`):
   ```bash
   gcloud config set project <TU_PROJECT_ID>
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com aiplatform.googleapis.com firestore.googleapis.com
   ```

2. Construir y desplegar desde la raíz del proyecto usando el `Dockerfile` y `.gcloudignore`:
   ```bash
   gcloud run deploy correspondencia-santa \
     --source . \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars GOOGLE_CLOUD_PROJECT=<TU_PROJECT_ID>,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.8-flash
   ```
   Cloud Run inyecta `PORT=8080` y el contenedor expone el servidor `standalone` de Next.js escuchando en `0.0.0.0:8080` bajo un usuario sin privilegios (`nextjs`).
   La cuenta de servicio de Cloud Run necesita `roles/aiplatform.user` y `roles/datastore.user`. La base Firestore `(default)` debe estar creada en modo Native y en `us-central1`. Cada llamada a Gemini y operación de Firestore puede generar cargos; las alertas de presupuesto no detienen el gasto.

---

## 7. Decisiones tomadas

- **Respuestas con respaldo:** `generarRespuesta({ nombre, ciudad, carta })` solicita una respuesta festiva de hasta tres párrafos, en el idioma de la carta, a Gemini. Si falta configuración, la llamada falla o no devuelve texto, registra el problema y usa una de las cuatro plantillas existentes. La API espera la respuesta sin modificar su formato público.
- **Cartas persistidas en Firestore:** `src/lib/store.ts` usa ADC en Cloud Run/local y federación OIDC en Vercel. Cada documento de `cartas` guarda nombre, ciudad, texto, respuesta y `createdAt` asignado por Firestore. `GET /api/cartas` devuelve como máximo 20 documentos y omite el texto original; si falla la escritura, se registra el error y aun así se muestra la respuesta de Santa con un aviso.
- **Prompt de Santa:** `SANTA_SYSTEM_PROMPT` en `src/lib/santa.ts` define la personalidad y el límite de tres párrafos.
- **Salida `standalone` de Next.js:** `next.config.ts` usa `output: "standalone"` para producir una imagen Docker ligera y de arranque rápido en Cloud Run sin copiar todo `node_modules`.
- **Tipografías del sistema:** Se utilizaron pilas tipográficas nativas (`Georgia` para detalles editoriales de la postal y `system-ui` para la interfaz) en lugar de descargar fuentes externas en tiempo de compilación, asegurando builds reproducibles incluso sin acceso a internet.
- **Espera visual breve en el envío:** El cliente combina la petición `POST /api/carta` con un mínimo de `650 ms` para que el estado de carga `"Los elfos están entregando tu carta..."` sea perceptible en lugar de parpadear en respuestas locales instantáneas.

---

## 8. Pendientes

- **Moderación y control de abuso:** Incorporar filtrado de contenido inapropiado y rate limiting en `POST /api/carta` antes de abrir el buzón público a gran escala.
- **Pruebas de integración:** Añadir pruebas de integración con un emulador de Firestore para `GET /api/cartas` y `POST /api/carta`.
