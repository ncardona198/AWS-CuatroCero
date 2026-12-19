# Backend — CuatroCero

API en **Python + FastAPI** que recibe un trámite (PDF, imagen o texto) y devuelve una guía paso a paso
en lenguaje ciudadano, siguiendo el contrato JSON acordado. El gestor de paquetes es **uv**.

← [README del proyecto](../README.md) · [Frontend](frontend.md) · [Infraestructura AWS](infra.md)

Hay dos proveedores de IA intercambiables con la variable `IA_PROVEEDOR` del `.env`:

| `IA_PROVEEDOR` | Modelo | Qué necesita |
|---|---|---|
| `nova_api` (por defecto en `config.py`) | Nova 2 Lite (`nova-2-lite-v1`) en la API directa de Amazon Nova | Clave gratuita de nova.amazon.com/dev-apis, sin cuenta de AWS ni tarjeta |
| `bedrock` (**usado en producción**) | Amazon Nova Lite en AWS Bedrock (`us.amazon.nova-lite-v1:0`) | Cuenta de AWS con método de pago y la AWS CLI configurada |

## Puesta en marcha

```bash
cd BACKEND
uv sync                       # crea .venv e instala dependencias
cp .env.example .env          # en Windows: copy .env.example .env
uv run uvicorn app.main:app --reload
```

- Documentación interactiva: http://127.0.0.1:8000/docs
- Salud: `GET /api/salud` (muestra el proveedor y el modelo activos)

Para trabajar **sin ninguna IA** (por ejemplo, el frontend), pon `MODO_SIMULADO=true` en `.env`: el
endpoint devuelve la guía de ejemplo de la beca.

### Nova API (recomendado para desarrollo local sin cuenta AWS)

1. Entra a https://nova.amazon.com/dev-apis con tu cuenta de Amazon y presiona **Generate Key**.
2. En `.env`: `IA_PROVEEDOR=nova_api`, `NOVA_API_KEY=tu_clave` y `MODO_SIMULADO=false`.

El límite gratuito de Nova 2 Lite es de 20 solicitudes por minuto y 500 por día. **Nunca subas tu
`.env` al repositorio.**

### AWS Bedrock (Nova Lite)

1. Inicia sesión con la AWS CLI (`aws login --profile <tu-perfil>`) y pon `AWS_PROFILE=<tu-perfil>`.
2. En `.env`: `IA_PROVEEDOR=bedrock`, `AWS_REGION=us-east-2` (la región del despliegue de ejemplo;
   usa la región donde tengas habilitado el modelo) y `BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0`.
3. El usuario necesita el permiso `bedrock:InvokeModel` sobre el modelo o el perfil de inferencia.

### Windows: error "Acceso denegado (os error 5)" al usar `uv run`

Algunos PC (por antivirus o políticas corporativas) bloquean el `python.exe` del entorno virtual. En ese
caso, instala las dependencias en el Python que trae uv y úsalo directamente:

```cmd
set PY=%APPDATA%\uv\python\cpython-3.12-windows-x86_64-none\python.exe
uv pip install --python "%PY%" --break-system-packages -r requirements.txt
"%PY%" -m pytest
"%PY%" -m uvicorn app.main:app --reload
```

`requirements.txt` se genera desde `uv.lock` con
`uv export --no-hashes --no-emit-project -o requirements.txt`. Regenéralo cada vez que agregues una
dependencia con `uv add`.

## Endpoint

`POST /api/analizar-documento` — `multipart/form-data` con **uno** de estos campos:

| Campo     | Tipo   | Descripción |
|-----------|--------|-------------|
| `archivo` | file   | PDF o imagen (PNG/JPG/WEBP). Límite configurable con `MAX_MB_ARCHIVO`: 10 MB por defecto en `config.py`, **5 MB en producción** (Lambda acepta 6 MB por invocación síncrona). |
| `texto`   | string | Texto pegado por el usuario (máx. 60 000 caracteres). |

```bash
curl -F "texto=Requisitos para postular a la beca..." http://127.0.0.1:8000/api/analizar-documento
curl -F "archivo=@tramite.pdf" http://127.0.0.1:8000/api/analizar-documento
```

Desde el frontend (JavaScript):

```js
const fd = new FormData();
fd.append("archivo", inputArchivo.files[0]);   // o fd.append("texto", textarea.value)
const r = await fetch("http://127.0.0.1:8000/api/analizar-documento", { method: "POST", body: fd });
const guia = await r.json();                    // si falla: { "detail": "mensaje" }
```

Respuesta `200`:

```json
{
  "titulo_documento": "Solicitud de Beca o Apoyo Económico",
  "resumen_facil": "Este documento sirve para pedir apoyo económico...",
  "tiempo_estimado": "5 minutos",
  "pasos": [
    {
      "numero": 1,
      "titulo_paso": "¿Tienes tu clasificación socioeconómica (SISFOH)?",
      "explicacion_facil": "El Estado necesita saber si tu hogar tiene pocos recursos...",
      "ejemplo": "Ejemplo: Estar registrado como 'Pobre' o 'Pobre Extremo'...",
      "requiere_respuesta": true,
      "placeholder": "Escribe aquí si ya tienes SISFOH o tu distrito"
    }
  ]
}
```

Errores: `400` sin entrada · `413` archivo muy grande · `422` formato no soportado · `429` límite del
proveedor de IA · `502/503` problema con la IA o con la clave/credenciales.

## Cómo funciona

1. **`app/extraccion.py`**: un PDF con texto se lee con PyMuPDF. Un PDF escaneado (casi sin texto) se
   convierte en imágenes de sus primeras 5 páginas (`MAX_PAGINAS_COMO_IMAGEN`). Las imágenes se envían
   tal cual, porque ambos modelos leen imágenes.
2. **`app/ia.py`**: un cliente por proveedor.
   - **Nova API** (formato OpenAI) pide `response_format` con el JSON Schema del contrato. Si la API no
     lo acepta, prueba con `json_object` y luego sin formato (el schema también va en el prompt), y
     recuerda cuál funcionó.
   - **Bedrock** obliga a Nova a usar una herramienta cuyo `inputSchema` es el contrato.
   - El prompt cubre cuatro tipos de entrada: **A) trámite**, **B) contrato**, **C) condiciones** y
     **D) consulta general**.
   - En los dos casos el resultado se valida con Pydantic y se reintenta una vez si no cumple. Todo el
     análisis tiene un tope de **45 segundos** (`IA_TIEMPO_MAX_S`), menor que el límite de 60 s del
     frontend, para devolver un error claro antes de que el cliente desista.
3. **`app/schemas.py`**: el contrato. Si se cambia un campo, hay que avisar al frontend.

## Pruebas

```bash
cd BACKEND
uv run pytest      # no llaman a ninguna IA
```

En local, un test de configuración de Bedrock puede intentar leer el perfil `login_session` de
`~/.aws/config` y pedir `botocore[crt]`; en CI/entorno limpio pasa sin problema.
