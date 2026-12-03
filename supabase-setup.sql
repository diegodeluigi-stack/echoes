-- =====================================================================
--  ECHOES · Arena del Tempo — Database online (Supabase / PostgreSQL)
--
--  COME SI USA: Supabase → SQL Editor → New query → incolla TUTTO questo
--  file → Run. Si può rieseguire senza problemi (crea solo ciò che manca).
--
--  Cosa crea:
--   • profiles       profilo pubblico (nome, avatar) di ogni account
--   • saves          salvataggio nel cloud dei progressi di ogni giocatore
--   • guilds         gilde
--   • guild_members  membri delle gilde (un giocatore = al massimo una gilda)
--   • scores         punteggi per classifiche (Storia e modalità Infinita)
--   + funzioni RPC sicure e regole RLS (Row Level Security).
--
--  Regole principali:
--   • ognuno legge/modifica SOLO il proprio salvataggio e profilo;
--   • gli OSPITI (accesso anonimo) possono giocare e salvare, ma NON
--     possono vedere/usare gilde e classifiche;
--   • i punteggi si inviano solo tramite la funzione submit_score, che
--     controlla che siano plausibili e limita la frequenza.
-- =====================================================================

-- ---------- utilità ----------
-- vero se l'utente ha fatto l'accesso con un account vero (non ospite)
create or replace function public.is_registered()
returns boolean language sql stable
set search_path = ''
as $$
  select auth.uid() is not null
     and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql
set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;

-- ---------- tabelle ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null check (char_length(username) between 3 and 20 and username ~ '^[A-Za-z0-9_.\-]+$'),
  avatar      text not null default '🦊' check (char_length(avatar) between 1 and 8),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists profiles_username_unique on public.profiles (lower(username));

create table if not exists public.saves (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  data        jsonb not null,
  rev         integer not null default 1,
  updated_at  timestamptz not null default now(),
  constraint saves_size check (pg_column_size(data) < 1500000)
);

create table if not exists public.guilds (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 3 and 30),
  motto       text check (char_length(motto) <= 80),
  emblem      text not null default '🛡️' check (char_length(emblem) between 1 and 8),
  color       text not null default '#7c5cff' check (color ~ '^#[0-9a-fA-F]{6}$'),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create unique index if not exists guilds_name_unique on public.guilds (lower(name));

create table if not exists public.guild_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  guild_id    bigint not null references public.guilds (id) on delete cascade,
  role        text not null default 'membro' check (role in ('capo', 'membro')),
  joined_at   timestamptz not null default now()
);
create index if not exists guild_members_guild on public.guild_members (guild_id);

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  mission_id  integer not null check (mission_id between 1 and 99),
  mode        text not null check (mode in ('storia', 'infinita')),
  hero_name   text not null check (char_length(hero_name) between 1 and 30),
  hero_class  text not null check (hero_class in ('guerriero', 'mago', 'arciere', 'ninja', 'paladino', 'alchimista')),
  score       integer not null check (score between 0 and 2000000),
  stars       smallint not null check (stars between 0 and 3),
  duration    integer not null check (duration between 3 and 36000),
  stage       integer check (stage between 1 and 5000),
  victory     boolean not null,
  created_at  timestamptz not null default now()
);
create index if not exists scores_mission_score on public.scores (mission_id, score desc);
create index if not exists scores_endless on public.scores (stage desc, score desc) where mode = 'infinita';
create index if not exists scores_user on public.scores (user_id, created_at desc);

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- ---------- sicurezza: Row Level Security ----------
alter table public.profiles      enable row level security;
alter table public.saves         enable row level security;
alter table public.guilds        enable row level security;
alter table public.guild_members enable row level security;
alter table public.scores        enable row level security;

drop policy if exists "profili: leggi il tuo o (se registrato) tutti" on public.profiles;
create policy "profili: leggi il tuo o (se registrato) tutti" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_registered()));
drop policy if exists "profili: crea il tuo" on public.profiles;
create policy "profili: crea il tuo" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "profili: modifica il tuo" on public.profiles;
create policy "profili: modifica il tuo" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "salvataggi: solo il tuo" on public.saves;
create policy "salvataggi: solo il tuo" on public.saves for select to authenticated using (user_id = (select auth.uid()));
-- scrittura dei salvataggi solo tramite la funzione save_game (controllo versioni)

drop policy if exists "gilde: solo registrati" on public.guilds;
create policy "gilde: solo registrati" on public.guilds for select to authenticated using ((select public.is_registered()));
drop policy if exists "membri: solo registrati" on public.guild_members;
create policy "membri: solo registrati" on public.guild_members for select to authenticated using ((select public.is_registered()));
drop policy if exists "punteggi: solo registrati" on public.scores;
create policy "punteggi: solo registrati" on public.scores for select to authenticated using ((select public.is_registered()));
-- nessuna policy di INSERT/UPDATE/DELETE su gilde, membri e punteggi:
-- si modificano SOLO con le funzioni qui sotto (che fanno i controlli).

revoke all on public.saves, public.guilds, public.guild_members, public.scores from anon;
revoke all on public.profiles from anon;

-- ---------- funzioni (RPC) ----------
-- Salvataggio con controllo di versione: evita di sovrascrivere progressi
-- più recenti fatti da un altro dispositivo.
create or replace function public.save_game(p_data jsonb, p_rev integer)
returns integer language plpgsql security definer
set search_path = ''
as $$
declare v_rev integer; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if jsonb_typeof(p_data) <> 'object' then raise exception 'bad_data'; end if;
  select rev into v_rev from public.saves where user_id = v_uid for update;
  if v_rev is null then
    insert into public.saves (user_id, data, rev) values (v_uid, p_data, 1);
    return 1;
  end if;
  if p_rev is distinct from v_rev then raise exception 'conflict' using detail = v_rev::text; end if;
  update public.saves set data = p_data, rev = v_rev + 1, updated_at = now() where user_id = v_uid;
  return v_rev + 1;
end $$;

-- Invio di un punteggio (solo account registrati): controlli di plausibilità
-- e massimo un invio ogni 10 secondi.
create or replace function public.submit_score(
  p_mission integer, p_score integer, p_stars integer, p_duration integer,
  p_stage integer, p_victory boolean, p_hero_name text, p_hero_class text)
returns bigint language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_id bigint; v_mode text;
begin
  if not public.is_registered() then raise exception 'guest_not_allowed'; end if;
  if exists (select 1 from public.scores where user_id = v_uid and created_at > now() - interval '10 seconds') then
    raise exception 'too_fast';
  end if;
  v_mode := case when p_mission = 99 then 'infinita' else 'storia' end;
  if v_mode = 'storia' and (p_mission < 1 or p_mission > 30) then raise exception 'bad_mission'; end if;
  if p_duration < 3 then raise exception 'too_short'; end if;
  -- un punteggio "umano" non cresce più di così al secondo
  if p_score > 4000 + p_duration * 450 then raise exception 'implausible_score'; end if;
  if v_mode = 'infinita' and (p_stage is null or p_stage > 2 + p_duration / 4) then raise exception 'implausible_stage'; end if;
  insert into public.scores (user_id, mission_id, mode, hero_name, hero_class, score, stars, duration, stage, victory)
  values (v_uid, p_mission, v_mode, left(p_hero_name, 30), p_hero_class, p_score, p_stars, p_duration,
          case when v_mode = 'infinita' then p_stage end, p_victory)
  returning id into v_id;
  return v_id;
end $$;

-- Classifica di una missione (miglior punteggio di ogni giocatore)
create or replace function public.leaderboard(p_mission integer default null, p_limit integer default 25)
returns table (username text, avatar text, hero_name text, hero_class text, mission_id integer, score integer, stars smallint, duration integer, stage integer, is_me boolean, created_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select p.username, p.avatar, b.hero_name, b.hero_class, b.mission_id, b.score, b.stars, b.duration, b.stage, b.user_id = auth.uid(), b.created_at
  from (
    select distinct on (s.user_id) s.*
    from public.scores s
    where public.is_registered()
      and ((p_mission is null and s.mode = 'storia') or s.mission_id = p_mission)
    order by s.user_id, case when s.mode = 'infinita' then s.stage end desc nulls last, s.score desc
  ) b join public.profiles p on p.id = b.user_id
  order by b.stage desc nulls last, b.score desc
  limit least(greatest(p_limit, 1), 100)
$$;

-- Migliori giocatori: somma del miglior punteggio di ogni missione
create or replace function public.top_players(p_limit integer default 10)
returns table (username text, avatar text, guild_emblem text, total bigint, best_stage integer, is_me boolean)
language sql stable security definer
set search_path = ''
as $$
  with best as (
    select user_id, mission_id, max(score) as score, max(stage) as stage from public.scores
    where public.is_registered() group by user_id, mission_id
  )
  select p.username, p.avatar, g.emblem, sum(b.score)::bigint, max(b.stage), b.user_id = auth.uid()
  from best b join public.profiles p on p.id = b.user_id
  left join public.guild_members m on m.user_id = b.user_id left join public.guilds g on g.id = m.guild_id
  group by b.user_id, p.username, p.avatar, g.emblem
  order by 4 desc limit least(greatest(p_limit, 1), 100)
$$;

-- Elenco gilde con numero di membri e punteggio totale
create or replace function public.guild_list()
returns table (id bigint, name text, motto text, emblem text, color text, members bigint, total bigint, is_mine boolean, created_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  with pts as (
    select user_id, sum(best) as tot from (
      select user_id, mission_id, max(score) as best from public.scores group by user_id, mission_id) x group by user_id)
  select g.id, g.name, g.motto, g.emblem, g.color, count(m.user_id), coalesce(sum(pts.tot), 0)::bigint,
         bool_or(m.user_id = auth.uid()), g.created_at
  from public.guilds g
  left join public.guild_members m on m.guild_id = g.id
  left join pts on pts.user_id = m.user_id
  where public.is_registered()
  group by g.id order by 7 desc, g.created_at
$$;

create or replace function public.guild_members_of(p_guild bigint)
returns table (username text, avatar text, role text, total bigint, is_me boolean, joined_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select p.username, p.avatar, m.role,
         coalesce((select sum(best) from (select max(score) as best from public.scores s where s.user_id = m.user_id group by s.mission_id) x), 0)::bigint,
         m.user_id = auth.uid(), m.joined_at
  from public.guild_members m join public.profiles p on p.id = m.user_id
  where public.is_registered() and m.guild_id = p_guild
  order by 4 desc
$$;

create or replace function public.create_guild(p_name text, p_motto text, p_emblem text, p_color text)
returns bigint language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_id bigint;
begin
  if not public.is_registered() then raise exception 'guest_not_allowed'; end if;
  if exists (select 1 from public.guild_members where user_id = v_uid) then raise exception 'already_in_guild'; end if;
  if exists (select 1 from public.guilds where lower(name) = lower(trim(p_name))) then raise exception 'name_taken'; end if;
  insert into public.guilds (name, motto, emblem, color, owner_id)
  values (trim(p_name), nullif(trim(coalesce(p_motto, '')), ''), coalesce(nullif(p_emblem, ''), '🛡️'), coalesce(p_color, '#7c5cff'), v_uid)
  returning id into v_id;
  insert into public.guild_members (user_id, guild_id, role) values (v_uid, v_id, 'capo');
  return v_id;
end $$;

create or replace function public.join_guild(p_guild bigint)
returns void language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if not public.is_registered() then raise exception 'guest_not_allowed'; end if;
  if not exists (select 1 from public.guilds where id = p_guild) then raise exception 'guild_not_found'; end if;
  if exists (select 1 from public.guild_members where user_id = v_uid) then raise exception 'already_in_guild'; end if;
  if (select count(*) from public.guild_members where guild_id = p_guild) >= 30 then raise exception 'guild_full'; end if;
  insert into public.guild_members (user_id, guild_id, role) values (v_uid, p_guild, 'membro');
end $$;

create or replace function public.leave_guild()
returns void language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_guild bigint; v_role text; v_next uuid;
begin
  if not public.is_registered() then raise exception 'guest_not_allowed'; end if;
  select guild_id, role into v_guild, v_role from public.guild_members where user_id = v_uid;
  if v_guild is null then return; end if;
  delete from public.guild_members where user_id = v_uid;
  if v_role = 'capo' then
    select user_id into v_next from public.guild_members where guild_id = v_guild order by joined_at limit 1;
    if v_next is null then delete from public.guilds where id = v_guild;   -- gilda vuota: si chiude
    else
      update public.guild_members set role = 'capo' where user_id = v_next;
      update public.guilds set owner_id = v_next where id = v_guild;
    end if;
  end if;
end $$;

create or replace function public.my_guild()
returns table (id bigint, name text, emblem text, role text)
language sql stable security definer
set search_path = ''
as $$
  select g.id, g.name, g.emblem, m.role from public.guild_members m join public.guilds g on g.id = m.guild_id
  where m.user_id = auth.uid() and public.is_registered()
$$;

-- Eliminazione dell'account (obbligatoria per pubblicare: diritto all'oblio)
create or replace function public.delete_my_account()
returns void language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  perform public.leave_guild_internal(v_uid);
  delete from auth.users where id = v_uid;   -- cancella a cascata profilo, salvataggio, punteggi
end $$;

create or replace function public.leave_guild_internal(p_uid uuid)
returns void language plpgsql security definer
set search_path = ''
as $$
declare v_guild bigint; v_role text; v_next uuid;
begin
  select guild_id, role into v_guild, v_role from public.guild_members where user_id = p_uid;
  if v_guild is null then return; end if;
  delete from public.guild_members where user_id = p_uid;
  if v_role = 'capo' then
    select user_id into v_next from public.guild_members where guild_id = v_guild order by joined_at limit 1;
    if v_next is null then delete from public.guilds where id = v_guild;
    else update public.guild_members set role = 'capo' where user_id = v_next; update public.guilds set owner_id = v_next where id = v_guild; end if;
  end if;
end $$;

-- solo gli utenti con accesso possono chiamare le funzioni; leave_guild_internal è interna
revoke execute on all functions in schema public from anon, public;
grant execute on function public.is_registered(), public.save_game(jsonb, integer), public.submit_score(integer, integer, integer, integer, integer, boolean, text, text),
  public.leaderboard(integer, integer), public.top_players(integer), public.guild_list(), public.guild_members_of(bigint),
  public.create_guild(text, text, text, text), public.join_guild(bigint), public.leave_guild(), public.my_guild(), public.delete_my_account()
  to authenticated;
revoke execute on function public.leave_guild_internal(uuid) from authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.saves, public.guilds, public.guild_members, public.scores to authenticated;
