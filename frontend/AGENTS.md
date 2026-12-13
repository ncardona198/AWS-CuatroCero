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

## Project rules

- The whole flow (inicio, analizando, guía, resumen, error) is one screen state machine in `src/components/TramiteFacilApp.tsx` rendered by `/`; no extra routes. Why: the guide lives only in browser storage, so deep links would have nothing to load.
- Frontend only: analysis comes from `POST ${VITE_API_URL}/api/analizar-documento` via `src/api.ts`; never add a backend, login or database. Why: user requirement.
- Every API response goes through `normalizarGuia` in `src/types.ts` before reaching UI. Why: the contract must tolerate missing fields.
- Size everything in rem (no px for text, spacing or widths); side columns use `clamp()` with vw. Why: "Letra grande" scales the root font-size and must not overflow at 360 px.
- UI copy and identifiers for domain concepts are in Spanish.
