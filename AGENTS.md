# AGENTS.md — AWS-CuatroCero

Guía para agentes de IA que trabajen en este repositorio. Aplica a todo el proyecto; las secciones
marcadas como **Frontend** aplican a `frontend/` (la parte conectada a Lovable).

## Proyecto

- `frontend/`: SPA React 19 + TanStack Start + Tailwind (sin login ni base de datos).
- `BACKEND/`: API FastAPI + Python 3.12 con uv (Amazon Nova vía Bedrock o API directa de Nova).
- `infra/`: CloudFormation (`backend.yaml`), scripts de despliegue y monitoreo en AWS (`us-east-2`).
- `docs/`: documentación detallada (`frontend.md`, `backend.md`, `infra.md` y arquitectura AWS).
- Documentación: **un solo `README.md` en la raíz**; el detalle va en `docs/`, no crear READMEs en
  subcarpetas.
- No guardar secretos en el repositorio (`.env` está ignorado; en AWS, la clave va por parámetro
  `NoEcho`).
- No reescribir historia publicada de git (force push, rebase, amend o squash de commits ya subidos).

### Pruebas y despliegue

- Backend: `cd BACKEND && uv run pytest` (no llaman a ninguna IA).
- Frontend: `cd frontend && npm run test` y `npm run build` (Vitest + Vite).
- Frontend deploy: Amplify Gen 3 conectado al repo (`main` → producción, otras ramas → preview).
- Backend deploy: push a `main` que toque `BACKEND/**` → workflow `Deploy backend` (OIDC).
- Cambios de infraestructura AWS: `bash infra/desplegar-backend.sh` (solo actualiza CloudFormation si
  cambia la infra; `FORZAR_CFN=1` lo fuerza).

## Frontend — integración con Lovable

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

### Reglas del proyecto (frontend)

- The whole flow (inicio, analizando, guía, resumen, error) is one screen state machine in `src/components/TramiteFacilApp.tsx` rendered by `/`; no extra routes. Why: the guide lives only in browser storage, so deep links would have nothing to load.
- Frontend only: analysis comes from `POST ${VITE_API_URL}/api/analizar-documento` via `src/api.ts`; never add a backend, login or database. Why: user requirement.
- Every API response goes through `normalizarGuia` in `src/types.ts` before reaching UI. Why: the contract must tolerate missing fields.
- Size everything in rem (no px for text, spacing or widths); side columns use `clamp()` with vw. Why: "Letra grande" scales the root font-size and must not overflow at 360 px.
- UI copy and identifiers for domain concepts are in Spanish.

### Rutas de TanStack Start (`frontend/src/routes`)

TanStack Start uses **file-based routing**. Every `.tsx` file in this directory defines a route. Do
**not** create `src/pages/`, `src/routes/_app/index.tsx`, or `app/layout.tsx` — those are Next.js /
Remix conventions. The only root layout is `src/routes/__root.tsx`.

| File | URL |
| --- | --- |
| `index.tsx` | `/` |
| `about.tsx` | `/about` |
| `users/index.tsx` | `/users` |
| `users/$id.tsx` | `/users/:id` (dynamic — bare `$`, no curly braces) |
| `posts/{-$category}.tsx` | `/posts/:category?` (optional segment) |
| `files/$.tsx` | `/files/*` (splat — read via `_splat` param, never `*`) |
| `_layout.tsx` | layout route (renders children via `<Outlet />`) |
| `__root.tsx` | app shell — wraps every page; preserve `<Outlet />` |

`routeTree.gen.ts` is auto-generated. Don't edit it by hand.

> Nota: la app solo usa la ruta `/` (ver reglas de frontend); el resto de la tabla es la convención
> general del router por si se agrega alguna ruta en el futuro.
