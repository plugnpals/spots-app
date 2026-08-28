-- =============================================================================
-- S.P.O.T.S. — databaseskema og sikkerhedspolitikker (Row Level Security)
-- =============================================================================
-- Kør denne fil i Supabase Dashboard -> SQL Editor -> "New query" -> indsæt -> Run.
-- Filen er skrevet så den kan køres igen fra bunden uden fejl (IF NOT EXISTS osv.).
-- =============================================================================

-- Nødvendigt for gen_random_uuid()
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES — den offentlige, ANONYME identitet.
--    auth.users (Supabase Auth) indeholder email/telefon, men den tabel er
--    ALDRIG synlig eller læsbar for andre brugere. Alt andre brugere ser er
--    en selvvalgt pseudonym + avatar herfra.
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  pseudonym     text not null unique check (char_length(pseudonym) between 2 and 24),
  avatar_emoji  text not null default '🙂',
  is_banned     boolean not null default false,
  created_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Alle logget-ind brugere må se andres pseudonym/avatar (det er jo hele pointen
-- med appen), men INGEN kan se andet end det der ligger i denne tabel.
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all" on public.profiles
  for select using (auth.role() = 'authenticated');

-- Man må kun oprette/opdatere sin egen profil.
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id and is_banned = false);


-- -----------------------------------------------------------------------------
-- 2. APP_SETTINGS — "kill switch". Én række der styrer om appen er "live".
--    Kun du (via service_role / Supabase dashboard) kan ændre denne værdi.
-- -----------------------------------------------------------------------------
create table if not exists public.app_settings (
  id          int primary key default 1,
  is_live     boolean not null default true,
  message     text not null default '',
  updated_at  timestamptz not null default now(),
  constraint single_row check (id = 1)
);
insert into public.app_settings (id, is_live, message)
  values (1, true, '')
  on conflict (id) do nothing;

alter table public.app_settings enable row level security;

-- Alle må læse status (så appen kan vise en "lukket"-side).
drop policy if exists "app_settings_select_all" on public.app_settings;
create policy "app_settings_select_all" on public.app_settings
  for select using (true);

-- Ingen almindelige brugere kan skrive til denne tabel (kun service_role,
-- som altid ignorerer RLS — det er sådan du styrer kill-switchen).


-- -----------------------------------------------------------------------------
-- 3. SPOTS — de pinnede steder.
-- -----------------------------------------------------------------------------
create table if not exists public.spots (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 80),
  description  text check (char_length(description) <= 500),
  lat          double precision not null check (lat between -90 and 90),
  lng          double precision not null check (lng between -180 and 180),
  photo_url    text,
  created_by   uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now()
);

alter table public.spots enable row level security;

drop policy if exists "spots_select_all" on public.spots;
create policy "spots_select_all" on public.spots
  for select using (auth.role() = 'authenticated');

drop policy if exists "spots_insert_when_live" on public.spots;
create policy "spots_insert_when_live" on public.spots
  for insert with check (
    auth.uid() = created_by
    and (select is_live from public.app_settings where id = 1) = true
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_banned)
  );

drop policy if exists "spots_update_own" on public.spots;
create policy "spots_update_own" on public.spots
  for update using (auth.uid() = created_by) with check (auth.uid() = created_by);

drop policy if exists "spots_delete_own" on public.spots;
create policy "spots_delete_own" on public.spots
  for delete using (auth.uid() = created_by);


-- -----------------------------------------------------------------------------
-- 4. CHECK_INS — hvem er checket ind hvor lige nu, med status + antal personer.
--    Udløber automatisk (default 3 timer) — vises ikke længere som "aktiv".
-- -----------------------------------------------------------------------------
create table if not exists public.check_ins (
  id             uuid primary key default gen_random_uuid(),
  spot_id        uuid not null references public.spots(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade,
  status_message text check (char_length(status_message) <= 140),
  people_count   int not null default 1 check (people_count between 1 and 50),
  created_at     timestamptz not null default now(),
  expires_at     timestamptz not null default (now() + interval '3 hours')
);

create index if not exists check_ins_spot_active_idx
  on public.check_ins (spot_id, expires_at);

alter table public.check_ins enable row level security;

-- Kun AKTIVE check-ins er synlige for andre — ingen historik af hvor folk har været.
drop policy if exists "check_ins_select_active" on public.check_ins;
create policy "check_ins_select_active" on public.check_ins
  for select using (
    auth.role() = 'authenticated'
    and (expires_at > now() or user_id = auth.uid())
  );

drop policy if exists "check_ins_insert_when_live" on public.check_ins;
create policy "check_ins_insert_when_live" on public.check_ins
  for insert with check (
    auth.uid() = user_id
    and (select is_live from public.app_settings where id = 1) = true
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_banned)
  );

drop policy if exists "check_ins_update_own" on public.check_ins;
create policy "check_ins_update_own" on public.check_ins
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "check_ins_delete_own" on public.check_ins;
create policy "check_ins_delete_own" on public.check_ins
  for delete using (auth.uid() = user_id);


-- -----------------------------------------------------------------------------
-- 5. BLOCKS — en bruger kan blokere en anden. Bruges til at filtrere chat.
-- -----------------------------------------------------------------------------
create table if not exists public.blocks (
  blocker_id  uuid not null references public.profiles(id) on delete cascade,
  blocked_id  uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

alter table public.blocks enable row level security;

drop policy if exists "blocks_select_own" on public.blocks;
create policy "blocks_select_own" on public.blocks
  for select using (auth.uid() = blocker_id);

drop policy if exists "blocks_insert_own" on public.blocks;
create policy "blocks_insert_own" on public.blocks
  for insert with check (auth.uid() = blocker_id and blocker_id <> blocked_id);

drop policy if exists "blocks_delete_own" on public.blocks;
create policy "blocks_delete_own" on public.blocks
  for delete using (auth.uid() = blocker_id);


-- -----------------------------------------------------------------------------
-- 6. CONVERSATIONS + MESSAGES — anonym 1:1 chat mellem to brugere om et spot.
-- -----------------------------------------------------------------------------
create table if not exists public.conversations (
  id          uuid primary key default gen_random_uuid(),
  spot_id     uuid not null references public.spots(id) on delete cascade,
  user_a      uuid not null references public.profiles(id) on delete cascade,
  user_b      uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint user_order check (user_a < user_b),
  unique (spot_id, user_a, user_b)
);

alter table public.conversations enable row level security;

drop policy if exists "conversations_select_own" on public.conversations;
create policy "conversations_select_own" on public.conversations
  for select using (auth.uid() = user_a or auth.uid() = user_b);

-- Indsættelse sker via en "security definer" funktion (start_conversation),
-- se nedenfor, så vi kan validere at begge parter faktisk er checket ind
-- på samme spot, og at ingen af dem har blokeret den anden.

create table if not exists public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.profiles(id) on delete cascade,
  content          text not null check (char_length(content) between 1 and 1000),
  created_at       timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "messages_select_own_conversation" on public.messages;
create policy "messages_select_own_conversation" on public.messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  );

drop policy if exists "messages_insert_own_conversation" on public.messages;
create policy "messages_insert_own_conversation" on public.messages
  for insert with check (
    sender_id = auth.uid()
    and (select is_live from public.app_settings where id = 1) = true
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = sender_id and b.blocked_id in (
              select case when c.user_a = sender_id then c.user_b else c.user_a end
              from public.conversations c where c.id = conversation_id))
         or (b.blocked_id = sender_id and b.blocker_id in (
              select case when c.user_a = sender_id then c.user_b else c.user_a end
              from public.conversations c where c.id = conversation_id))
    )
  );


-- -----------------------------------------------------------------------------
-- 7. start_conversation() — sikker funktion til at oprette/hente en samtale.
--    Validerer at BEGGE brugere aktivt er checket ind på samme spot lige nu,
--    og at ingen har blokeret den anden, FØR en samtale kan oprettes.
-- -----------------------------------------------------------------------------
create or replace function public.start_conversation(target_spot_id uuid, target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  a uuid;
  b uuid;
  conv_id uuid;
begin
  if me is null then
    raise exception 'not authenticated';
  end if;
  if me = target_user_id then
    raise exception 'cannot start conversation with yourself';
  end if;

  -- begge skal have et aktivt check-in på det spot
  if not exists (
    select 1 from public.check_ins
    where spot_id = target_spot_id and user_id = me and expires_at > now()
  ) or not exists (
    select 1 from public.check_ins
    where spot_id = target_spot_id and user_id = target_user_id and expires_at > now()
  ) then
    raise exception 'both users must be checked in at this spot';
  end if;

  -- ingen blokering ml. parterne
  if exists (
    select 1 from public.blocks
    where (blocker_id = me and blocked_id = target_user_id)
       or (blocker_id = target_user_id and blocked_id = me)
  ) then
    raise exception 'blocked';
  end if;

  a := least(me, target_user_id);
  b := greatest(me, target_user_id);

  insert into public.conversations (spot_id, user_a, user_b)
  values (target_spot_id, a, b)
  on conflict (spot_id, user_a, user_b) do update set spot_id = excluded.spot_id
  returning id into conv_id;

  return conv_id;
end;
$$;


-- -----------------------------------------------------------------------------
-- 8. REPORTS — anmeld en bruger/spot/besked. Kun læsbar for admin (service role).
-- -----------------------------------------------------------------------------
create table if not exists public.reports (
  id            uuid primary key default gen_random_uuid(),
  reporter_id   uuid not null references public.profiles(id) on delete cascade,
  target_type   text not null check (target_type in ('user','spot','message')),
  target_id     uuid not null,
  reason        text not null check (char_length(reason) between 1 and 500),
  created_at    timestamptz not null default now()
);

alter table public.reports enable row level security;

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert with check (reporter_id = auth.uid());
-- Ingen select-policy for almindelige brugere -> kun synlig for service_role (dig, som admin).


-- -----------------------------------------------------------------------------
-- 9. Automatisk oprydning — sletter udløbne check-ins og gamle beskeder,
--    så der ikke opbygges en permanent historik over hvem der har været hvor.
--    Kræver Supabase's pg_cron extension (aktivér under Database -> Extensions).
-- -----------------------------------------------------------------------------
create extension if not exists pg_cron;

create or replace function public.cleanup_old_data()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.check_ins where expires_at < now() - interval '1 day';
  delete from public.messages where created_at < now() - interval '30 days';
  delete from public.conversations
    where id not in (select distinct conversation_id from public.messages);
$$;

select cron.schedule(
  'spots-cleanup-daily',
  '0 3 * * *',              -- hver nat kl 03:00 UTC
  $$select public.cleanup_old_data();$$
) where not exists (
  select 1 from cron.job where jobname = 'spots-cleanup-daily'
);

-- -----------------------------------------------------------------------------
-- 10. RATE LIMITING — forhindrer spam/misbrug ved at begrænse hvor mange rækker
--     én bruger kan indsætte inden for et tidsvindue. Kører direkte i databasen,
--     så det gælder uanset hvordan et kald bliver lavet (kan ikke omgås fra appen).
-- -----------------------------------------------------------------------------
create or replace function public.enforce_rate_limit(
  p_table text, p_user_col text, p_user_id uuid, p_max_count int, p_window interval
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count int;
begin
  execute format(
    'select count(*) from public.%I where %I = $1 and created_at > now() - $2',
    p_table, p_user_col
  ) into recent_count using p_user_id, p_window;

  if recent_count >= p_max_count then
    raise exception 'rate limit exceeded for %', p_table;
  end if;
end;
$$;

create or replace function public.trg_rate_limit_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.enforce_rate_limit('messages', 'sender_id', new.sender_id, 20, interval '60 seconds');
  return new;
end;
$$;
drop trigger if exists rate_limit_messages on public.messages;
create trigger rate_limit_messages before insert on public.messages
  for each row execute function public.trg_rate_limit_messages();

create or replace function public.trg_rate_limit_check_ins() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.enforce_rate_limit('check_ins', 'user_id', new.user_id, 10, interval '1 hour');
  return new;
end;
$$;
drop trigger if exists rate_limit_check_ins on public.check_ins;
create trigger rate_limit_check_ins before insert on public.check_ins
  for each row execute function public.trg_rate_limit_check_ins();

create or replace function public.trg_rate_limit_spots() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.enforce_rate_limit('spots', 'created_by', new.created_by, 5, interval '1 hour');
  return new;
end;
$$;
drop trigger if exists rate_limit_spots on public.spots;
create trigger rate_limit_spots before insert on public.spots
  for each row execute function public.trg_rate_limit_spots();


-- =============================================================================
-- FÆRDIG. Gå videre til README.md i /supabase for næste skridt.
-- =============================================================================
