-- =====================================================================
-- Wichteln – Schema, Auslosung und Abruf
--
-- Sicherheitsmodell:
--   * Tabellen sind per RLS (ohne Policies) und REVOKE für anon/authenticated
--     komplett gesperrt. Niemand kann sie über die öffentliche API lesen.
--   * Teilnehmer nutzen nur zwei RPCs, die anhand ihres Tokens genau
--     einen Datensatz liefern: den eigenen Namen und den eigenen Partner.
--   * Gespeichert wird nur der SHA-256-Hash des Tokens, nie das Token selbst.
--   * Auslosung und Link-Neuausgabe liegen im Schema "admin", das PostgREST
--     nicht exponiert, und sind nur für den Datenbank-Owner ausführbar
--     (Supabase SQL Editor).
-- =====================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------

create table public.participants (
  id         smallint generated always as identity primary key,
  name       text not null unique check (length(btrim(name)) > 0),
  -- SHA-256 des Zugangstokens; null bis zur Auslosung
  token_hash bytea unique
);

create table public.assignments (
  giver_id    smallint primary key references public.participants (id) on delete cascade,
  receiver_id smallint not null unique references public.participants (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint no_self_assignment check (giver_id <> receiver_id)
);

alter table public.participants enable row level security;
alter table public.assignments  enable row level security;
-- Bewusst keine Policies: RLS ohne Policy = kein Zugriff.
revoke all on public.participants, public.assignments from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Öffentliche RPCs (für die Web-App, Rolle anon)
-- ---------------------------------------------------------------------

-- Liefert den Namen des Token-Inhabers – sonst null.
create or replace function public.get_participant_name(access_token text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.name
  from public.participants p
  where length(access_token) between 32 and 128
    and p.token_hash = sha256(convert_to(access_token, 'UTF8'));
$$;

-- Liefert ausschließlich den Wichtelpartner des Token-Inhabers – sonst null.
create or replace function public.reveal_partner(access_token text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select receiver.name
  from public.participants giver
  join public.assignments a     on a.giver_id = giver.id
  join public.participants receiver on receiver.id = a.receiver_id
  where length(access_token) between 32 and 128
    and giver.token_hash = sha256(convert_to(access_token, 'UTF8'));
$$;

revoke all on function public.get_participant_name(text) from public;
revoke all on function public.reveal_partner(text)       from public;
grant execute on function public.get_participant_name(text) to anon, authenticated;
grant execute on function public.reveal_partner(text)       to anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin-Funktionen (nur SQL Editor / Datenbank-Owner)
-- ---------------------------------------------------------------------

create schema if not exists admin;
revoke all on schema admin from public;

-- 256 Bit aus dem kryptografisch sicheren Zufallsgenerator, base64url-kodiert (43 Zeichen).
create or replace function admin.generate_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select translate(rtrim(encode(extensions.gen_random_bytes(32), 'base64'), '='), '+/', '-_');
$$;

create or replace function admin.build_link(base_url text, token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select rtrim(base_url, '/') || '/#' || token;
$$;

-- Führt die einmalige Auslosung durch und gibt pro Teilnehmer den
-- persönlichen Link zurück. Die Links werden nur hier einmalig angezeigt.
create or replace function admin.draw(base_url text)
returns table (teilnehmer text, link text)
language plpgsql
set search_path = ''
as $$
declare
  givers    smallint[];
  receivers smallint[];
  p         record;
  token     text;
begin
  if base_url !~ '^https?://[^/]+' then
    raise exception 'base_url muss mit http:// oder https:// beginnen, z. B. https://wichteln.vercel.app';
  end if;

  -- Verhindert parallele Auslosungen.
  lock table public.assignments in exclusive mode;

  if exists (select 1 from public.assignments) then
    raise exception 'Die Auslosung wurde bereits durchgeführt.';
  end if;

  select array_agg(id order by id) into givers from public.participants;

  if coalesce(array_length(givers, 1), 0) < 2 then
    raise exception 'Für die Auslosung werden mindestens zwei Teilnehmer benötigt.';
  end if;

  -- Gleichverteilte Zufallspermutation (Sortierung nach kryptografisch
  -- zufälligen Schlüsseln); verworfen, solange jemand sich selbst zieht.
  -- Ergebnis: eine gleichverteilte fixpunktfreie Permutation.
  loop
    select array_agg(g order by extensions.gen_random_bytes(16))
      into receivers
      from unnest(givers) as g;

    exit when not exists (
      select 1 from generate_subscripts(givers, 1) as i where givers[i] = receivers[i]
    );
  end loop;

  insert into public.assignments (giver_id, receiver_id)
  select givers[i], receivers[i] from generate_subscripts(givers, 1) as i;

  for p in select pa.id, pa.name from public.participants pa order by pa.name loop
    token := admin.generate_token();
    update public.participants set token_hash = sha256(convert_to(token, 'UTF8')) where id = p.id;
    teilnehmer := p.name;
    link := admin.build_link(base_url, token);
    return next;
  end loop;
end;
$$;

-- Stellt einen neuen Link für einen Teilnehmer aus (z. B. wenn er verloren ging).
-- Der alte Link wird dabei ungültig. Die Zuordnung bleibt unverändert.
create or replace function admin.reissue_link(participant_name text, base_url text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  token text := admin.generate_token();
begin
  if not exists (select 1 from public.assignments) then
    raise exception 'Es gibt noch keine Auslosung.';
  end if;

  update public.participants
     set token_hash = sha256(convert_to(token, 'UTF8'))
   where name = participant_name;

  if not found then
    raise exception 'Teilnehmer "%" nicht gefunden.', participant_name;
  end if;

  return admin.build_link(base_url, token);
end;
$$;

revoke all on all functions in schema admin from public, anon, authenticated;
