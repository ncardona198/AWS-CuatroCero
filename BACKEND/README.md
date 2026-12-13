# BACKEND – Asistente de trámites accesibles (CuatroCero)

API en **Python + FastAPI** que recibe un trámite (PDF, imagen o texto) y, con **Amazon Nova Lite** (Bedrock vía `boto3`), devuelve una guía paso a paso en lenguaje ciudadano con el contrato JSON acordado. El gestor de paquetes es **uv**.

## Puesta en marcha

```bash
cd BACKEND
uv sync                       # crea .venv e instala dependencias
cp .env.example .env          # en Windows: copy .env.example .env
uv run uvicorn app.main:app --reload
```

- Documentación interactiva: http://127.0.0.1:8000/docs
- Salud: `GET /api/salud`

Para trabajar **sin AWS** (por ejemplo, el frontend), pon `MODO_SIMULADO=true` en `.env`: el endpoint devuelve la guía de ejemplo de la beca.

## Credenciales de AWS

1. Inicia sesión con la AWS CLI (`aws login` o `aws configure`) y pon el nombre del perfil en `AWS_PROFILE`.
2. Habilita el acceso a **Amazon Nova Lite** en la consola de Bedrock (región `us-east-1`).
3. El usuario o rol necesita el permiso `bedrock:InvokeModel` sobre el modelo o perfil de inferencia.

## Endpoint

`POST /api/analizar-documento` — `multipart/form-data` con **uno** de estos campos:

| Campo     | Tipo   | Descripción                              |
|-----------|--------|------------------------------------------|
| `archivo` | file   | PDF o imagen (PNG/JPG/WEBP), máx. 10 MB  |
| `texto`   | string | Texto pegado por el usuario              |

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

Errores: `400` sin entrada · `413` archivo muy grande · `422` formato no soportado · `429` límite de Bedrock · `502/503` problema con la IA o las credenciales.

## Cómo funciona

1. **`app/extraccion.py`**: un PDF con texto se lee con PyMuPDF. Un PDF escaneado (casi sin texto) se convierte en imágenes de sus primeras 5 páginas. Las imágenes se envían tal cual, porque Nova Lite es multimodal.
2. **`app/ia.py`**: llama a la API `Converse` obligando al modelo a usar una herramienta cuyo `inputSchema` es el contrato JSON (salida estructurada). Luego valida el resultado con Pydantic y reintenta una vez si no cumple.
3. **`app/schemas.py`**: el contrato. Si se cambia un campo, hay que avisar al frontend.

## Pruebas

```bash
uv run pytest
```
