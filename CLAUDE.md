# Wichteln – Secret Santa app

Single-page app: each participant opens `/#<token>`, is greeted by name, and reveals their gift recipient.

## Invariants (do not break)

- The draw happens only in Postgres (`admin.draw`). Never move it to the client or to a public RPC.
- Public API surface = exactly `public.get_participant_name(access_token)` and `public.reveal_partner(access_token)`. Each returns a single name for a valid token. No function or policy may expose lists of participants or assignments.
- Tables stay RLS-enabled without policies and revoked from `anon`/`authenticated`.
- Store only `sha256(token)`, never plaintext tokens.
- Token lives in the URL fragment, never in the path or query string (keeps it out of server logs).
- Frontend uses only the public anon/publishable key. The service_role key never goes into this repo or `VITE_*` vars.

## Conventions

- UI copy is German, using „…“ quotes, – dashes and … ellipses.
- Tailwind v4 theme tokens live in `src/index.css` (`@theme`).
- No supabase-js: `src/lib/api.ts` calls PostgREST with `fetch` to keep the bundle small.
- Package manager: bun. `bun run build` must pass (strict TS).
- Schema changes: add a new file in `supabase/migrations/`, don't edit `0001_init.sql` after it's deployed.
