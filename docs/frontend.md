# Frontend — Trámite Fácil

Asistente que convierte documentos burocráticos (PDF, imagen o texto pegado) en una guía paso a paso
en lenguaje ciudadano, con lectura en voz alta y letra grande. Solo frontend: sin login ni base de datos.

← [README del proyecto](../README.md) · [Backend](backend.md) · [Infraestructura AWS](infra.md)

## Configuración

Copia `frontend/.env.example` a `frontend/.env` y define la dirección del servidor de análisis:

```env
VITE_API_URL=https://tu-servidor.example.com
```

La app llama a `POST ${VITE_API_URL}/api/analizar-documento` con `multipart/form-data`
(campos `archivo` y/o `texto`) y espera este JSON:

```json
{
  "titulo_documento": "…",
  "resumen_facil": "…",
  "tiempo_estimado": "5 minutos",
  "pasos": [
    {
      "numero": 1,
      "titulo_paso": "…",
      "explicacion_facil": "…",
      "ejemplo": "…",
      "requiere_respuesta": true,
      "placeholder": "…"
    }
  ]
}
```

La respuesta se normaliza en `src/types.ts` y tolera campos faltantes. El servidor debe permitir CORS
desde el dominio de la app. El archivo máximo es **5 MB** (PDF, PNG o JPG), por el límite de 6 MB de
Lambda por invocación síncrona; el análisis tiene un tiempo máximo de espera de 60 s en el cliente
(el backend corta a los 45 s).

## Modo de ejemplo

- Arranca **apagado**: cada visita empieza usando el backend real (`VITE_API_URL`).
- El interruptor «Usar datos de ejemplo» en la pantalla de inicio activa la guía de muestra de
  `src/mock.ts` sin llamar a ningún servidor. No se recuerda entre visitas, a propósito.
- «Probar con un ejemplo» siempre carga la muestra, con o sin modo demo.
- Del lado del servidor, `MODO_SIMULADO=true` devuelve una guía fija sin llamar a la IA.

## Empezar de nuevo

- En la hoja resumen y en la barra de acciones está **«Empezar de nuevo»**: pide confirmación
  (`AlertDialog`) para no perder las respuestas por accidente, limpia archivo, texto, respuestas y
  guía, y devuelve a la pantalla de inicio.
- El logo de la cabecera es un botón que también vuelve al inicio.

## Desarrollo

```sh
cd frontend
npm ci
npm run dev      # servidor local
npm run test     # pruebas (Vitest)
npm run build    # build de producción (.output/public)
```

El deploy es automático: Amplify Gen 3 está conectado al repo y publica `main` en producción y
cualquier otra rama en un entorno de preview. La configuración del build vive en `amplify.jsonc`
(`npm ci`, `npm run build`, `.output/public`, fallback `/index.html`). `VITE_API_URL` está definida
como variable de entorno de Amplify y se incrusta en el build.

## Estructura

- `src/types.ts` — contrato de datos, normalización y validación.
- `src/api.ts` — envío del documento, validación de tamaño/tipo, tiempo límite y errores.
- `src/mock.ts` — respuesta de ejemplo.
- `src/hooks/useSpeech.ts` — lectura en voz alta (Web Speech API).
- `src/hooks/useBigText.ts` — letra grande en 3 niveles.
- `src/components/` — `TramiteFacilApp`, `UploadScreen`, `GuideScreen`, `StepCard`,
  `SummaryScreen`, `ProgressRail`, `ActionBar`, `Logo`, `StatusScreens`.

Las respuestas y el tamaño de letra se guardan en `localStorage`; la última guía, en `sessionStorage`.
