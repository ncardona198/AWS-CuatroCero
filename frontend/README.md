# Trámite Fácil

Asistente que convierte documentos burocráticos (PDF, imagen o texto pegado) en una guía paso a paso
en lenguaje ciudadano, con lectura en voz alta y letra grande. Solo frontend: sin login ni base de datos.

## Configuración

Copia `.env.example` a `.env` y define la dirección del servidor de análisis:

```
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

La respuesta se valida con zod en `src/types.ts` y tolera campos faltantes.
El servidor debe permitir CORS desde el dominio de la app.

## Modo demo

- Está **activo por defecto**: «Analizar documento» devuelve la respuesta de muestra de `src/mock.ts`
  sin llamar a ningún servidor.
- Para **desactivarlo**, apaga el interruptor «Usar datos de ejemplo» en la pantalla de inicio
  (se recuerda en el navegador). Con el modo demo apagado se usa `VITE_API_URL`.
- «Probar con un ejemplo» siempre carga la muestra, con o sin modo demo.

## Desarrollo

```sh
bun install
bun run dev      # servidor local
bun run test     # pruebas
```

## Estructura

- `src/types.ts` — contrato de datos y validación.
- `src/api.ts` — envío del documento, tiempo límite y errores.
- `src/mock.ts` — respuesta de ejemplo.
- `src/hooks/useSpeech.ts` — lectura en voz alta (Web Speech API).
- `src/hooks/useBigText.ts` — letra grande en 3 niveles.
- `src/components/` — `UploadScreen`, `GuideScreen`, `StepCard`, `SummaryScreen`, `ProgressRail`, `ActionBar`.

Las respuestas y el tamaño de letra se guardan en `localStorage`; la última guía, en `sessionStorage`.
