-- =====================================================================
-- Automat realizacji stron — schemat bazy (Supabase)
-- Wklej CAŁOŚĆ w Supabase → SQL Editor → New query → Run.
-- Można uruchomić ponownie: niczego nie kasuje, tylko uzupełnia.
-- =====================================================================

create extension if not exists pg_net;

-- ---------------------------------------------------------------------
-- Właściciel panelu: pierwsza osoba, która się zaloguje, zostaje
-- właścicielem. Nikt inny nie widzi danych, nawet jeśli założy konto.
-- ---------------------------------------------------------------------
create table if not exists public.wlasciciel (
  email text primary key,
  od timestamptz not null default now()
);

create or replace function public.jestem_wlascicielem() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.wlasciciel where email = lower(auth.email()));
$$;

create or replace function public.zostan_wlascicielem() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.email() is null then return false; end if;
  if not exists (select 1 from public.wlasciciel) then
    insert into public.wlasciciel(email) values (lower(auth.email()));
  end if;
  return public.jestem_wlascicielem();
end $$;

-- ---------------------------------------------------------------------
-- Ustawienia (klucze Slacka, Fathoma, zadania w chmurze Claude)
-- ---------------------------------------------------------------------
create table if not exists public.ustawienia (
  klucz text primary key,
  wartosc text
);
insert into public.ustawienia(klucz, wartosc)
values ('sekret_wewnetrzny', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (klucz) do nothing;

-- ---------------------------------------------------------------------
-- Projekty (karta projektu)
-- ---------------------------------------------------------------------
create table if not exists public.projekty (
  id bigint generated always as identity primary key,
  numer text generated always as ('#' || lpad(id::text, 3, '0')) stored,
  klient text not null,
  branza text,
  opis text,
  email_klienta text,
  adres_roboczy text,
  kolory text,
  notatki text,
  etap text not null default 'nowy',
  -- nowy → teksty_do_akceptacji → projekt_do_akceptacji → do_budowy → sprint_do_akceptacji → poprawki_do_wprowadzenia
  slack_watek text,
  token_podgladu text not null default replace(gen_random_uuid()::text, '-', ''),
  utworzono timestamptz not null default now()
);

-- Materiały: transkrypcje i notatki
create table if not exists public.materialy (
  id bigint generated always as identity primary key,
  projekt_id bigint not null references public.projekty(id) on delete cascade,
  rodzaj text not null default 'inne',          -- warsztat | sprint | rozmowa | notatka | inne
  tytul text,
  tresc text,
  zrodlo text not null default 'recznie',      -- fathom | fireflies | recznie
  zewnetrzne_id text,
  utworzono timestamptz not null default now(),
  unique (zrodlo, zewnetrzne_id)
);

-- Wyniki agentów: brief, struktura, teksty, specyfikacja, projekty HTML…
create table if not exists public.wyniki (
  id bigint generated always as identity primary key,
  projekt_id bigint not null references public.projekty(id) on delete cascade,
  rodzaj text not null,                         -- brief | struktura | teksty | koncepcje | specyfikacja | strona-glowna | podstrona-… | poprawki
  tytul text,
  tresc text,                                   -- tekst (markdown)
  html text,                                    -- podgląd strony
  ma_html boolean generated always as (html is not null) stored,
  utworzono timestamptz not null default now()
);

-- Wiadomości: rozmowa agenta z wykonawcą (Slack)
create table if not exists public.wiadomosci (
  id bigint generated always as identity primary key,
  projekt_id bigint references public.projekty(id) on delete cascade,
  kierunek text not null,                       -- do_wykonawcy | od_wykonawcy
  tresc text not null,
  slack_ts text,
  wyslano timestamptz,
  utworzono timestamptz not null default now()
);

create index if not exists materialy_projekt on public.materialy(projekt_id);
create index if not exists wyniki_projekt on public.wyniki(projekt_id, utworzono desc);
create index if not exists wiadomosci_projekt on public.wiadomosci(projekt_id, utworzono);

-- ---------------------------------------------------------------------
-- Dostęp: tylko właściciel (przez panel). Klucz publiczny (anon) nie ma
-- praw do niczego. Funkcje serwera używają klucza serwisowego.
-- ---------------------------------------------------------------------
alter table public.wlasciciel enable row level security;
alter table public.ustawienia enable row level security;
alter table public.projekty  enable row level security;
alter table public.materialy enable row level security;
alter table public.wyniki    enable row level security;
alter table public.wiadomosci enable row level security;

revoke all on public.wlasciciel, public.ustawienia, public.projekty, public.materialy, public.wyniki, public.wiadomosci from anon;

drop policy if exists wl_odczyt on public.wlasciciel;
create policy wl_odczyt on public.wlasciciel for select to authenticated using (public.jestem_wlascicielem());

do $$
declare t text;
begin
  foreach t in array array['ustawienia','projekty','materialy','wyniki','wiadomosci'] loop
    execute format('drop policy if exists wlasciciel_wszystko on public.%I', t);
    execute format('create policy wlasciciel_wszystko on public.%I for all to authenticated using (public.jestem_wlascicielem()) with check (public.jestem_wlascicielem())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Funkcje dla agenta (zadanie w chmurze Claude, przez connector Supabase)
-- ---------------------------------------------------------------------
create or replace function public.agent_stan(p_projekt bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'projekt', (select to_jsonb(p) - 'token_podgladu' from public.projekty p where p.id = p_projekt),
    'materialy', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'rodzaj', m.rodzaj, 'tytul', m.tytul, 'utworzono', m.utworzono, 'znakow', length(m.tresc)) order by m.utworzono)
                           from public.materialy m where m.projekt_id = p_projekt), '[]'::jsonb),
    'wyniki', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'rodzaj', w.rodzaj, 'tytul', w.tytul, 'utworzono', w.utworzono, 'ma_html', w.html is not null) order by w.utworzono)
                        from public.wyniki w where w.projekt_id = p_projekt), '[]'::jsonb),
    'panel_url', (select wartosc from public.ustawienia where klucz = 'panel_url'),
    'zdjecia', coalesce((select jsonb_agg(
                 (select rtrim(wartosc, '/') from public.ustawienia where klucz = 'supabase_url') || '/storage/v1/object/public/zdjecia/' || o.name
                 order by o.name)
               from storage.objects o where o.bucket_id = 'zdjecia' and o.name like p_projekt::text || '/%'), '[]'::jsonb),
    'ostatnie_wiadomosci', coalesce((select jsonb_agg(x order by x.utworzono) from (
                        select kierunek, tresc, utworzono from public.wiadomosci
                        where projekt_id = p_projekt order by utworzono desc limit 10) x), '[]'::jsonb)
  );
$$;

create or replace function public.agent_zapisz_wynik(p_projekt bigint, p_rodzaj text, p_tytul text, p_tresc text, p_html text default null)
returns bigint language sql security definer set search_path = public as $$
  insert into public.wyniki(projekt_id, rodzaj, tytul, tresc, html)
  values (p_projekt, p_rodzaj, p_tytul, p_tresc, p_html) returning id;
$$;

create or replace function public.agent_wiadomosc(p_projekt bigint, p_tresc text)
returns bigint language sql security definer set search_path = public as $$
  insert into public.wiadomosci(projekt_id, kierunek, tresc) values (p_projekt, 'do_wykonawcy', p_tresc) returning id;
$$;

create or replace function public.agent_etap(p_projekt bigint, p_etap text)
returns void language sql security definer set search_path = public as $$
  update public.projekty set etap = p_etap where id = p_projekt;
$$;

create or replace function public.agent_wiadomosc_ogolna(p_tresc text)
returns bigint language sql security definer set search_path = public as $$
  insert into public.wiadomosci(projekt_id, kierunek, tresc) values (null, 'do_wykonawcy', p_tresc) returning id;
$$;
revoke all on function public.agent_wiadomosc_ogolna(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Zdjęcia projektu (publiczny koszyk: linki trafiają do projektu strony)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('zdjecia', 'zdjecia', true) on conflict (id) do nothing;
drop policy if exists zdjecia_wlasciciel on storage.objects;
create policy zdjecia_wlasciciel on storage.objects for all to authenticated
  using (bucket_id = 'zdjecia' and public.jestem_wlascicielem())
  with check (bucket_id = 'zdjecia' and public.jestem_wlascicielem());

revoke all on function public.agent_stan(bigint), public.agent_zapisz_wynik(bigint, text, text, text, text),
  public.agent_wiadomosc(bigint, text), public.agent_etap(bigint, text) from public, anon, authenticated;
revoke all on function public.zostan_wlascicielem(), public.jestem_wlascicielem() from public, anon;
grant execute on function public.zostan_wlascicielem(), public.jestem_wlascicielem() to authenticated;

-- ---------------------------------------------------------------------
-- Każda nowa wiadomość „do wykonawcy” trafia przez panel na Slacka
-- ---------------------------------------------------------------------
create or replace function public.wyslij_na_slacka() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_url text := (select wartosc from public.ustawienia where klucz = 'panel_url');
  v_sekret text := (select wartosc from public.ustawienia where klucz = 'sekret_wewnetrzny');
begin
  if new.kierunek = 'do_wykonawcy' and v_url is not null then
    perform net.http_post(
      url := rtrim(v_url, '/') || '/api/wewnetrzne',
      body := jsonb_build_object('wiadomosc_id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-sekret', v_sekret)
    );
  end if;
  return new;
exception when others then
  return new;  -- wiadomość zostaje w bazie, nawet gdy wysyłka się nie uda
end $$;

drop trigger if exists wiadomosci_na_slacka on public.wiadomosci;
create trigger wiadomosci_na_slacka after insert on public.wiadomosci
  for each row execute function public.wyslij_na_slacka();

-- ---------------------------------------------------------------------
-- Publikacja na Vercelu: strona klienta serwowana z bazy przez panel
-- (adres panel/s/<numer>/ albo domena klienta podpięta w Vercelu)
-- ---------------------------------------------------------------------
alter table public.projekty add column if not exists domena text unique;
alter table public.projekty add column if not exists opublikowano timestamptz;

create table if not exists public.strony (
  projekt_id bigint not null references public.projekty(id) on delete cascade,
  sciezka text not null,            -- '' = strona główna, 'oferta', 'kontakt'…
  html text not null,
  zaktualizowano timestamptz not null default now(),
  primary key (projekt_id, sciezka)
);
create table if not exists public.zgloszenia (
  id bigint generated always as identity primary key,
  projekt_id bigint references public.projekty(id) on delete cascade,
  dane jsonb not null,
  utworzono timestamptz not null default now()
);
alter table public.strony enable row level security;
alter table public.zgloszenia enable row level security;
revoke all on public.strony, public.zgloszenia from anon;
drop policy if exists wlasciciel_wszystko on public.strony;
create policy wlasciciel_wszystko on public.strony for all to authenticated using (public.jestem_wlascicielem()) with check (public.jestem_wlascicielem());
drop policy if exists wlasciciel_wszystko on public.zgloszenia;
create policy wlasciciel_wszystko on public.zgloszenia for all to authenticated using (public.jestem_wlascicielem()) with check (public.jestem_wlascicielem());

-- Publikuje najnowsze wersje: strona-glowna → '/', podstrona-<adres> → '/<adres>'
create or replace function public.agent_opublikuj(p_projekt bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  insert into public.strony(projekt_id, sciezka, html, zaktualizowano)
  select distinct on (w.rodzaj) p_projekt,
    case when w.rodzaj = 'strona-glowna' then '' else lower(substr(w.rodzaj, 11)) end,
    w.html, now()
  from public.wyniki w
  where w.projekt_id = p_projekt and w.html is not null
    and (w.rodzaj = 'strona-glowna' or w.rodzaj like 'podstrona-%')
  order by w.rodzaj, w.utworzono desc
  on conflict (projekt_id, sciezka) do update set html = excluded.html, zaktualizowano = now();
  update public.projekty set opublikowano = now() where id = p_projekt;
  return jsonb_build_object('adresy', (select jsonb_agg('/' || sciezka order by sciezka) from public.strony where projekt_id = p_projekt));
end $$;
revoke all on function public.agent_opublikuj(bigint) from public, anon, authenticated;
