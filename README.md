# Wichteln

Minimalistische, mobile-first Web-App für eine geheime Wichtelauslosung. Jede Person bekommt einen persönlichen Link und sieht ausschließlich ihren eigenen Wichtelpartner.

**Stack:** React + TypeScript + Tailwind CSS (Vite) · Supabase (Postgres) · Vercel

## Architektur

```
Browser ──fetch──▶ Supabase REST /rpc/get_participant_name ─┐
  (Token im #Fragment)        /rpc/reveal_partner ──────────┤──▶ Postgres (RLS, keine Policies)
                                                            │
SQL Editor (Owner) ──▶ admin.draw(base_url) / admin.reissue_link(...)
```

- **Auslosung nur serverseitig:** `admin.draw()` läuft in Postgres. Es zieht eine gleichverteilte Permutation aus dem kryptografisch sicheren Zufallsgenerator (`gen_random_bytes`) und verwirft sie, solange sich jemand selbst ziehen würde. Danach steht die Zuordnung fest: Eine zweite Auslosung wird abgelehnt, und Constraints garantieren „niemand sich selbst“ sowie „jede Person genau einmal beschenkt“.
- **Tokens:** 256 Bit Zufall, base64url-kodiert. In der Datenbank liegt nur der SHA-256-Hash. Wer die Datenbank ausliest, kann damit keine Links nachbauen.
- **Kein Datenleck über die API:** Die Tabellen sind für `anon`/`authenticated` per RLS und `REVOKE` gesperrt. Öffentlich gibt es nur zwei Funktionen, die zu einem gültigen Token genau einen Namen liefern.
- **Admin-Funktionen:** Sie liegen im Schema `admin`, das PostgREST nicht veröffentlicht. Ausführen darf sie nur der Datenbank-Owner, also du im SQL Editor. Teilnehmende können nicht neu auslosen.
- **Token im URL-Fragment (`/#…`):** Das Fragment wird nie an den Server geschickt. Der Token landet deshalb nicht in Vercels Access-Logs, und `Referrer-Policy: no-referrer` hält ihn auch aus Referrern heraus.

## Einrichtung

### 1. Supabase

1. Projekt auf [supabase.com](https://supabase.com) anlegen.
2. Im **SQL Editor** den Inhalt von `supabase/migrations/0001_init.sql` ausführen.
3. Namen in `supabase/seed.sql` anpassen und das Skript ebenfalls ausführen.

### 2. Vercel

1. Repository in Vercel importieren (Framework: Vite, wird erkannt).
2. Supabase verbinden – entweder:
   - **Vercel-Integration** (Storage → Supabase): setzt `SUPABASE_URL` und `SUPABASE_PUBLISHABLE_KEY` automatisch, nichts weiter zu tun; oder
   - manuell `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` setzen (Supabase → Project Settings → API).

   Es wird nur der öffentliche Publishable-/Anon-Key ins Frontend übernommen, nie der `service_role`-/Secret-Key. Fehlt die Konfiguration, bricht der Build mit einer klaren Fehlermeldung ab.

3. Deployen und die finale URL notieren, z. B. `https://wichteln.vercel.app`.

### 3. Auslosen (einmalig)

Im Supabase SQL Editor:

```sql
select * from admin.draw('https://wichteln.vercel.app');
```

Die Abfrage liefert pro Person den persönlichen Link. **Die Links werden nur dieses eine Mal angezeigt.** Verteile sie einzeln, z. B. per Messenger.

### Link verloren?

```sql
select admin.reissue_link('Anna', 'https://wichteln.vercel.app');
```

Das erzeugt einen neuen Link für Anna, der alte wird ungültig. Die Zuordnung bleibt unverändert.

### Testlauf zurücksetzen

Nur für Tests vor der echten Auslosung:

```sql
truncate public.assignments;
update public.participants set token_hash = null;
```

## Lokale Entwicklung

```bash
cp .env.example .env     # Werte eintragen
bun install
bun run dev
```

Dann einen Link aus `admin.draw('http://localhost:5173')` öffnen.

| Befehl              | Zweck                        |
| ------------------- | ---------------------------- |
| `bun run dev`       | Dev-Server                   |
| `bun run build`     | Typecheck + Production-Build |
| `bun run typecheck` | Nur Typecheck                |
| `bun run format`    | Prettier                     |

## Projektstruktur

```
supabase/
  migrations/0001_init.sql   Schema, RLS, öffentliche RPCs, Admin-Funktionen
  seed.sql                   Die sechs Teilnehmenden
src/
  App.tsx                    Seitenzustände (laden, ungültig, Fehler, Begrüßung/Enthüllen)
  components/GiftTag.tsx     Geschenkanhänger mit Flip-Animation
  lib/api.ts                 Zwei RPC-Aufrufe per fetch
  lib/token.ts               Token aus dem URL-Fragment lesen
vercel.json                  Security-Header (CSP, no-referrer, noindex)
```
