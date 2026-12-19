<!-- Banner: reemplazar por la imagen del proyecto cuando esté lista, por ejemplo: [![Trámite Fácil](docs/banner.png)](ENLACE_A_LA_DEMO) -->

# AWS-CuatroCero · Trámite Fácil

**Asistente con IA que convierte trámites complejos y documentos difíciles en una guía paso a paso en lenguaje ciudadano, con letra grande y lectura en voz alta**

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)
![Amazon Nova](https://img.shields.io/badge/Amazon%20Nova-2%20Lite-FF9900?style=flat&logo=amazon&logoColor=white)
![AWS Bedrock](https://img.shields.io/badge/AWS-Bedrock-232F3E?style=flat&logo=amazonwebservices&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![TanStack](https://img.shields.io/badge/TanStack-Start-FF4154?style=flat&logo=reactquery&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![AWS Lambda](https://img.shields.io/badge/AWS%20Lambda-FF9900?style=flat&logo=awslambda&logoColor=white)
![AWS Amplify](https://img.shields.io/badge/AWS%20Amplify-FF9900?style=flat&logo=awsamplify&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat&logo=githubactions&logoColor=white)
![uv](https://img.shields.io/badge/uv-DE5FE9?style=flat&logo=uv&logoColor=white)

---

<div align="center">

### 🚀 **¡Prueba la aplicación en vivo!**

Puedes acceder directamente a la interfaz de usuario desplegada aquí:

### 👉 🌐 **[Abrir Aplicación - Trámite Fácil](https://cuatrocero.amplify.app/)** 🌐 👈

</div>

---

## 🧩 Problemática

Realizar un trámite complejo suele ser **súper enredado**, ya sea pedir una beca, llenar un formulario del Estado o interpretar un contrato de prestación de servicios. Hay jerga legal, preguntas confusas, letra chica y documentos largos. Muchas personas se traban, no terminan el trámite o firman sin entender a qué se comprometen, sobre todo las personas mayores, con baja alfabetización o con discapacidad visual. No saben **qué les piden, qué dice el documento, dónde ir, cuánto cuesta ni cuánto demora**.

## 💡 Solución

Un asistente que toma un trámite o documento difícil y lo **explica paso a paso en palabras fáciles**, como si se lo explicaras a un familiar, con **letra grande y voz** para que nadie se trabe.

## 🔑 Características clave

- **Entrada flexible:** acepta un PDF, una foto del documento (PNG o JPG) o el texto pegado, hasta **5 MB**. Un PDF escaneado, sin texto, se envía como imagen para que el modelo lo lea.
- **Cuatro tipos de contenido:** trámites (becas, certificados, licencias), contratos (prestación de servicios, arriendo, trabajo, crédito), condiciones (términos y condiciones, bases de convocatorias) y consultas generales escritas con las palabras del usuario.
- **IA con salida estricta:** Amazon Nova responde siempre con el mismo esquema JSON, que el backend valida con Pydantic y reintenta si no cumple, con un tope de **45 segundos** por análisis para responder a tiempo. En producción usa **Amazon Nova Lite vía AWS Bedrock**; la API directa de Nova queda como alternativa local.
- **Lenguaje ciudadano y fiel al documento:** la guía incluye lugar, horario, costo y plazo cuando el documento los menciona, respeta sus palabras (boleta, arriendo, UTM) y no inventa requisitos.
- **Un paso por pantalla:** barra de progreso y navegación simple para no sobrecargar.
- **Empezar de nuevo sin miedo:** desde el resumen se puede reiniciar el trámite, con una confirmación previa para no perder las respuestas por accidente. El logo de la app también lleva al inicio.
- **Accesibilidad integrada:** lectura en voz alta (Web Speech API) y letra grande en tres niveles.
- **Modo de ejemplo:** el interruptor «Usar datos de ejemplo» (apagado por defecto) permite recorrer la app con una guía de muestra sin llamar al backend; en local, `MODO_SIMULADO=true` hace lo mismo del lado del servidor.

## 🏗️ Arquitectura

```
 Ciudadano: PDF, imagen o texto
        │
        ▼
 Frontend (React + TanStack Start, SPA estático en Amplify)
        │   POST /api/analizar-documento
        ▼
 Backend (FastAPI en AWS Lambda, imagen Docker + Function URL)
        │
        ├── PDF con texto ─────► PyMuPDF extrae el texto
        ├── PDF escaneado ─────► páginas convertidas en imagen
        └── Imagen o texto ────► se envían tal cual
        │
        ▼
 Amazon Nova (AWS Bedrock en producción; API de Nova como alternativa)
        │   JSON con el contrato
        ▼
 Validación con Pydantic ──► Guía paso a paso
        │
        ▼
 Frontend: un paso por pantalla, voz, letra grande, hoja resumen y reinicio
```

### Arquitectura real en AWS

![Arquitectura AWS de CuatroCero](docs/arquitectura-aws.png)

> Recursos desplegados en la cuenta del proyecto (`us-east-2`). Versión interactiva: [`docs/arquitectura-aws.html`](docs/arquitectura-aws.html).

## 🖥️ Interfaz de Usuario y Experiencia Ciudadana

### 1. Ingreso del documento

La persona sube un PDF o una imagen del trámite (máximo 5 MB), o pega el texto que no entiende. La app valida el tipo y el tamaño del archivo antes de enviarlo.

<!-- Captura: pantalla de carga del documento -->

### 2. Guía paso a paso

Cada requisito o pregunta aparece en su propia pantalla, con una explicación fácil y un ejemplo cotidiano. Si el paso pide un dato propio, la persona lo escribe ahí mismo. El botón de voz lee el paso, el de letra grande ajusta el tamaño del texto y «Empezar de nuevo» reinicia la guía (con confirmación).

<!-- Captura: un paso de la guía con voz y letra grande -->

### 3. Hoja resumen

Al terminar, la app muestra una hoja limpia con los datos ingresados, lista para copiar o trasladar al formulario oficial. Desde ahí se puede imprimir, volver a un paso o empezar un trámite nuevo.

<!-- Captura: hoja resumen -->

---

### ⚙️ Instrucciones de Ejecución

#### Requisitos previos

- **Backend:** Python 3.12 y [uv](https://docs.astral.sh/uv/getting-started/installation/)
  ```bash
  # Windows
  winget install --id astral-sh.uv -e
  # macOS / Linux
  curl -LsSf https://astral.sh/uv/install.sh | sh
  ```
- **Frontend:** [Node.js](https://nodejs.org/) 22 o superior (npm); también funciona con [Bun](https://bun.sh/)
- **IA (opcional):** una cuenta de AWS con acceso a **Amazon Bedrock** (Nova Lite) o una clave gratuita de Amazon Nova en [nova.amazon.com/dev-apis](https://nova.amazon.com/dev-apis)

#### Ejecución en entorno local

**1. Clonar el repositorio**

```bash
git clone https://github.com/ncardona198/AWS-CuatroCero.git
cd AWS-CuatroCero
```

**2. Backend**

```bash
cd BACKEND
uv sync
cp .env.example .env          # en Windows: copy .env.example .env
uv run uvicorn app.main:app --reload
```

Configura el `.env` según el proveedor de IA:

```env
MODO_SIMULADO=false

# Opción A (producción): Amazon Nova Lite en AWS Bedrock
IA_PROVEEDOR=bedrock
AWS_REGION=us-east-2
AWS_PROFILE=tu_perfil
BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0
```

```env
# Opción B: API directa de Amazon Nova (gratuita, sin cuenta de AWS)
IA_PROVEEDOR=nova_api
NOVA_API_KEY=tu_clave
NOVA_MODELO=nova-2-lite-v1
```

Sin credenciales ni clave, usa `MODO_SIMULADO=true` y el backend responde una guía de ejemplo. La documentación interactiva queda en http://127.0.0.1:8000/docs y la salud en http://127.0.0.1:8000/api/salud.

**3. Frontend**

```bash
cd frontend
npm ci
cp .env.example .env          # VITE_API_URL=http://127.0.0.1:8000
npm run dev
```

La app arranca usando el backend real. El interruptor «Usar datos de ejemplo» de la pantalla de inicio activa la guía de muestra sin llamar al servidor; «Probar con un ejemplo» también la carga.

**4. Pruebas**

```bash
cd BACKEND && uv run pytest      # backend (no llaman a ninguna IA)
cd frontend && npm run test      # frontend (Vitest)
cd frontend && npm run build     # build de producción (SPA)
```

#### Uso con AWS Bedrock

Inicia sesión con la AWS CLI y configura el `.env` con tu perfil y región:

```env
IA_PROVEEDOR=bedrock
AWS_REGION=us-east-2
AWS_PROFILE=tu_perfil
BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0
```

El usuario necesita el permiso `bedrock:InvokeModel` sobre el modelo o el perfil de inferencia.

#### Windows: "Acceso denegado (os error 5)"

Si un PC con restricciones bloquea el Python del entorno virtual, sigue la sección correspondiente en [docs/backend.md](docs/backend.md).

---

## ☁️ Despliegue en AWS y CI/CD

El proyecto se despliega en AWS con una arquitectura serverless: el frontend estático en **AWS Amplify Gen 3** y el backend **FastAPI** en un contenedor sobre **AWS Lambda**, expuesto mediante una Function URL. La infraestructura se define con CloudFormation y los despliegues se automatizan con GitHub Actions.

### Frontend — AWS Amplify Gen 3

- La app de Amplify está conectada al repositorio de GitHub (root dir `frontend`).
- Cada push a `main` publica en producción; las demás ramas y los pull requests generan un entorno de preview con su propia URL.
- Build: `npm ci` → `npm run build` → `.output/public`, SPA con fallback a `/index.html`.
- `VITE_API_URL` se configura como variable de entorno en Amplify y se incrusta en el build.

### Backend — Lambda + Function URL

- API FastAPI en una imagen Docker publicada en Amazon ECR y ejecutada en Lambda (Lambda Web Adapter + Uvicorn).
- Endpoint público mediante Function URL; el frontend lo consume con `VITE_API_URL`.
- Salud: `GET /api/salud` devuelve el proveedor y modelo de IA activos.
- En producción usa Amazon Bedrock (Nova Lite) con `MODO_SIMULADO=false` y un límite de 5 MB por archivo.
- Rol, logs, función y Function URL se definen en `infra/backend.yaml` (CloudFormation).

### GitHub Actions (sin secretos guardados en GitHub)

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `Backend CI` | push/PR que toquen `BACKEND/` | `uv sync` + `uv run pytest` |
| `Frontend CI` | push/PR que toquen `frontend/` | `npm ci` + `npm run test` + `npm run build` |
| `Deploy backend` | push a `main` que toque `BACKEND/` | build de la imagen → push a ECR → `lambda update-function-code` → smoke test `/api/salud` |

`Deploy backend` se autentica con **OIDC** mediante un rol de IAM restringido al repositorio y a la rama `main`, sin claves de AWS almacenadas en GitHub.

### Cambios de infraestructura

Si cambia `infra/backend.yaml` o algún parámetro de infraestructura (CORS, proveedor de IA, memoria, tamaño máximo, `NOVA_API_KEY`), corre:

```bash
bash infra/desplegar-backend.sh                 # ajusta lo necesario con variables de entorno
FORZAR_CFN=1 bash infra/desplegar-backend.sh    # fuerza el update del stack aunque no haya cambios
```

El script publica la imagen nueva y **solo actualiza CloudFormation si la infraestructura cambió** (compara una huella `InfraHash` guardada en un tag del stack). Si solo cambió el código del backend, actualiza la Lambda directamente.

### Monitoreo y presupuesto

- Presupuesto mensual de **$3 USD** con alertas por correo (50 %, 80 % y 100 % del gasto real, y 100 % del proyectado).
- Alarmas de CloudWatch para errores, throttles y latencia de la Lambda, respuestas 4xx de la Function URL y latencia/volumen de Bedrock, con notificaciones por SNS.
- Detalles y comandos en [`docs/infra.md`](docs/infra.md).

### Documentación detallada

- [`docs/frontend.md`](docs/frontend.md) — configuración, contrato de la API, modo demo y estructura del frontend.
- [`docs/backend.md`](docs/backend.md) — proveedores de IA, endpoint, extracción de documentos y pruebas.
- [`docs/infra.md`](docs/infra.md) — despliegue, CI/CD, monitoreo, presupuesto y notas de AWS.
- [`docs/arquitectura-aws.html`](docs/arquitectura-aws.html) — diagrama interactivo de la arquitectura en AWS.

---

## 👤 Autores

<blockquote>
  <img src="https://flagcdn.com/w20/co.png" width="16" style="vertical-align: middle;" /> <strong>Nicolas Cardona Ramirez</strong> <em>(AI Engineer)</em>
  <div style="margin-top: 8px;">
    <a href="https://www.linkedin.com/in/nicolas-c-53144a101"><img src="https://img.shields.io/badge/LinkedIn-%230A66C2.svg?style=flat&logo=linkedin&logoColor=white" /></a> · 
    <a href="https://github.com/ncardona198"><img src="https://img.shields.io/badge/GitHub-%23121011.svg?style=flat&logo=github&logoColor=white" /></a>
  </div>
</blockquote>

<blockquote>
  <img src="https://flagcdn.com/w20/cl.png" width="16" style="vertical-align: middle;" /> <strong>Jimmy Pérez Cortés</strong> <em>(LLM Engineer)</em>
  <div style="margin-top: 8px;">
    <a href="http://www.linkedin.com/in/jimmy-p%C3%A9rez-cort%C3%A9s-ba700587"><img src="https://img.shields.io/badge/LinkedIn-%230A66C2.svg?style=flat&logo=linkedin&logoColor=white" /></a> · 
    <a href="https://github.com/JimmyUC82"><img src="https://img.shields.io/badge/GitHub-%23121011.svg?style=flat&logo=github&logoColor=white" /></a>
  </div>
</blockquote>

<blockquote>
  <img src="https://flagcdn.com/w20/pe.png" width="16" style="vertical-align: middle;" /> <strong>Daniel Lara</strong> <em>(Cloud Engineer)</em>
  <div style="margin-top: 8px;">
    <a href="https://linkedin.com/in/daniel-lara-mendoza"><img src="https://img.shields.io/badge/LinkedIn-%230A66C2.svg?style=flat&logo=linkedin&logoColor=white" /></a> · 
    <a href="https://github.com/Sts87"><img src="https://img.shields.io/badge/GitHub-%23121011.svg?style=flat&logo=github&logoColor=white" /></a>
  </div>
</blockquote>

<blockquote>
  <img src="https://flagcdn.com/w20/mx.png" width="16" style="vertical-align: middle;" /> <strong>Luis Eduardo Rello CalyMayor</strong> <em>(Project Manager)</em>
  <div style="margin-top: 8px;">
    <a href="https://www.linkedin.com/in/luis-rello-cal-y-mayor-a77b07183/"><img src="https://img.shields.io/badge/LinkedIn-%230A66C2.svg?style=flat&logo=linkedin&logoColor=white" /></a> · 
    <a href="https://github.com/RelloMayor"><img src="https://img.shields.io/badge/GitHub-%23121011.svg?style=flat&logo=github&logoColor=white" /></a>
  </div>
</blockquote>

---

> **Aviso:** Trámite Fácil es un proyecto de demostración creado para el Hackathon de AWS. Sus explicaciones son una ayuda para entender documentos y no reemplazan la asesoría legal ni la información oficial de cada institución. Revisa siempre el documento original antes de firmar o presentar un trámite.
