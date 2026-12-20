-- ============================================================
-- α Chess — schéma Supabase (Postgres)
-- Projet : alpha-chess  ·  ref : nczolpuipmyyiegpjjra
-- Appliqué via la migration « init_alpha_chess_schema ».
-- ============================================================

create extension if not exists "pgcrypto";

-- ============ PROFILES ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
      split_part(coalesce(new.email, 'player'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lecture : tous les authentifiés (affichage des pseudos)
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

-- Écriture : uniquement son propre profil
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ============ GAMES ============
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (char_length(code) between 4 and 12),
  white_player uuid not null references public.profiles(id) on delete set null,
  black_player uuid references public.profiles(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished')),
  result text check (result in ('white', 'black', 'draw')),
  result_reason text,
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists games_white_player_idx on public.games (white_player);
create index if not exists games_black_player_idx on public.games (black_player);
create index if not exists games_status_idx on public.games (status);

alter table public.games enable row level security;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists games_touch_updated_at on public.games;
create trigger games_touch_updated_at
  before update on public.games
  for each row execute function public.touch_updated_at();

-- Lecture : participants, ou toute partie en attente (rejoindre par code)
create policy "games_select"
  on public.games for select
  to authenticated
  using (
    auth.uid() in (white_player, black_player)
    or status = 'waiting'
  );

-- Création : soi-même en Blanc
create policy "games_insert_own"
  on public.games for insert
  to authenticated
  with check (auth.uid() = white_player and status = 'waiting');

-- Mise à jour : rejoindre une partie en attente, ou jouer sa propre partie
create policy "games_update_join_or_play"
  on public.games for update
  to authenticated
  using (
    (status = 'waiting' and auth.uid() <> white_player and black_player is null)
    or auth.uid() in (white_player, black_player)
  )
  with check (
    auth.uid() in (white_player, black_player)
  );

-- ============ MOVES ============
create table if not exists public.moves (
  id bigserial primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  move_number int not null check (move_number > 0),
  player uuid not null references public.profiles(id),
  san text not null,
  fen text not null,
  created_at timestamptz not null default now(),
  unique (game_id, move_number)
);

create index if not exists moves_game_id_idx on public.moves (game_id, move_number);

alter table public.moves enable row level security;

-- Lecture : participants de la partie
create policy "moves_select_players"
  on public.moves for select
  to authenticated
  using (
    exists (
      select 1 from public.games g
      where g.id = game_id
        and auth.uid() in (g.white_player, g.black_player)
    )
  );

-- Écriture : uniquement ses propres coups, dans une partie active.
-- Aucune policy UPDATE/DELETE → les coups sont immuables.
create policy "moves_insert_players"
  on public.moves for insert
  to authenticated
  with check (
    player = auth.uid()
    and exists (
      select 1 from public.games g
      where g.id = game_id
        and g.status = 'active'
        and auth.uid() in (g.white_player, g.black_player)
    )
  );

-- ============ REALTIME ============
alter publication supabase_realtime add table public.games;
alter publication supabase_realtime add table public.moves;
