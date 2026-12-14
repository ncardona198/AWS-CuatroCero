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
![uv](https://img.shields.io/badge/uv-DE5FE9?style=flat&logo=uv&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-000000?style=flat&logo=bun&logoColor=white)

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

- **Entrada flexible:** acepta un PDF, una foto del documento (PNG o JPG) o el texto pegado. Un PDF escaneado, sin texto, se envía como imagen para que el modelo lo lea.
- **IA con salida estricta:** Amazon Nova 2 Lite responde siempre con el mismo esquema JSON, que el backend valida con Pydantic y reintenta si no cumple.
- **Lenguaje ciudadano y fiel al documento:** la guía incluye lugar, horario, costo y plazo cuando el documento los menciona, respeta sus palabras (boleta, arriendo, UTM) y no inventa requisitos.
- **Un paso por pantalla:** barra de progreso y navegación simple para no sobrecargar.
- **Accesibilidad integrada:** lectura en voz alta (Web Speech API) y letra grande en tres niveles.
- **Modo simulado:** el backend y el frontend funcionan con una guía de ejemplo, sin clave de IA, para desarrollar y hacer demos.

## 🏗️ Arquitectura

```
 Ciudadano: PDF, imagen o texto
        │
        ▼
 Frontend (React + TanStack Start)
        │   POST /api/analizar-documento
        ▼
 Backend (FastAPI)
        │
        ├── PDF con texto ─────► PyMuPDF extrae el texto
        ├── PDF escaneado ─────► páginas convertidas en imagen
        └── Imagen o texto ────► se envían tal cual
        │
        ▼
 Amazon Nova 2 Lite (API de Nova o AWS Bedrock)
        │   JSON con el contrato
        ▼
 Validación con Pydantic ──► Guía paso a paso
        │
        ▼
 Frontend: un paso por pantalla, voz, letra grande y hoja resumen
```

### Arquitectura real en AWS

![Arquitectura AWS de CuatroCero](docs/arquitectura-aws.png)

> Recursos desplegados en la cuenta del proyecto (us-east-2). Versión interactiva: [`docs/arquitectura-aws.html`](docs/arquitectura-aws.html).

## 🖥️ Interfaz de Usuario y Experiencia Ciudadana

### 1. Ingreso del documento

La persona sube un PDF o una imagen del trámite, o pega el texto que no entiende. La app valida el tipo y el tamaño del archivo (máximo 10 MB) antes de enviarlo.

<!-- Captura: pantalla de carga del documento -->

### 2. Guía paso a paso

Cada requisito o pregunta aparece en su propia pantalla, con una explicación fácil y un ejemplo cotidiano. Si el paso pide un dato propio, la persona lo escribe ahí mismo. El botón de voz lee el paso y el de letra grande ajusta el tamaño del texto.

<!-- Captura: un paso de la guía con voz y letra grande -->

### 3. Hoja resumen

Al terminar, la app muestra una hoja limpia con los datos ingresados, lista para copiar o trasladar al formulario oficial.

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
- **Frontend:** [Bun](https://bun.sh/)
- **IA (opcional):** una clave gratuita de Amazon Nova, en [nova.amazon.com/dev-apis](https://nova.amazon.com/dev-apis)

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

Configura el `.env`:

```env
MODO_SIMULADO=false
IA_PROVEEDOR=nova_api
NOVA_API_KEY=tu_clave
NOVA_MODELO=nova-2-lite-v1
```

Sin clave, usa `MODO_SIMULADO=true` y el backend responde una guía de ejemplo. La documentación interactiva queda en http://127.0.0.1:8000/docs.

**3. Frontend**

```bash
cd frontend
bun install
cp .env.example .env          # VITE_API_URL=http://127.0.0.1:8000
bun run dev
```

La app parte en **modo demo**. Para usar el backend, apaga el interruptor «Usar datos de ejemplo» en la pantalla de inicio.

**4. Pruebas**

```bash
cd BACKEND && uv run pytest      # backend
cd frontend && bun run test      # frontend
```

#### Uso con AWS Bedrock

El backend también puede llamar a Nova a través de **AWS Bedrock**. Inicia sesión con la AWS CLI y configura el `.env`:

```env
IA_PROVEEDOR=bedrock
AWS_REGION=us-east-1
AWS_PROFILE=tu_perfil
BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0
```

El usuario necesita el permiso `bedrock:InvokeModel` sobre el modelo.

#### Windows: "Acceso denegado (os error 5)"

Si un PC con restricciones bloquea el Python del entorno virtual, sigue la sección correspondiente en [BACKEND/README.md](BACKEND/README.md).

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
  <img src="https://flagcdn.com/w20/mx.png" width="16" style="vertical-align: middle;" /> <strong>Luis Eduardo Rello Cal y Mayor</strong> <em>(Project Manager)</em>
  <div style="margin-top: 8px;">
    <a href="https://www.linkedin.com/in/luis-rello-cal-y-mayor-a77b07183/"><img src="https://img.shields.io/badge/LinkedIn-%230A66C2.svg?style=flat&logo=linkedin&logoColor=white" /></a> · 
    <a href="https://github.com/RelloMayor"><img src="https://img.shields.io/badge/GitHub-%23121011.svg?style=flat&logo=github&logoColor=white" /></a>
  </div>
</blockquote>

---

> **Aviso:** Trámite Fácil es un proyecto de demostración creado para el Hackathon de AWS. Sus explicaciones son una ayuda para entender documentos y no reemplazan la asesoría legal ni la información oficial de cada institución. Revisa siempre el documento original antes de firmar o presentar un trámite.
