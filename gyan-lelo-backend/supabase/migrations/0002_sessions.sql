-- Gyan Lelo: scheduled video sessions between two users.
-- Run this in Supabase -> SQL Editor -> New query -> Run.

create table public.sessions(
 id uuid primary key default gen_random_uuid(),
 organizer_id uuid not null references public.profiles(id) on delete cascade,
 partner_id uuid not null references public.profiles(id) on delete cascade,
 skill text not null check(char_length(skill) between 1 and 50),
 topic text check(char_length(topic)<=200),
 scheduled_at timestamptz not null,
 duration_min smallint not null default 30 check(duration_min between 15 and 180),
 room text not null unique default replace(gen_random_uuid()::text,'-',''),
 status text not null default 'scheduled' check(status in('scheduled','cancelled')),
 created_at timestamptz not null default now(),
 check(organizer_id<>partner_id));
create index sessions_organizer_idx on public.sessions(organizer_id,scheduled_at);
create index sessions_partner_idx on public.sessions(partner_id,scheduled_at);

-- Users can read their own sessions, create them (not choose the room name), and cancel them.
revoke all on public.sessions from anon,authenticated;
grant select on public.sessions to authenticated;
grant insert(organizer_id,partner_id,skill,topic,scheduled_at,duration_min) on public.sessions to authenticated;
grant update(status) on public.sessions to authenticated;
alter table public.sessions enable row level security;
create policy sessions_select_party on public.sessions for select to authenticated using((select auth.uid()) in(organizer_id,partner_id));
create policy sessions_insert_organizer on public.sessions for insert to authenticated with check((select auth.uid())=organizer_id);
create policy sessions_update_party on public.sessions for update to authenticated using((select auth.uid()) in(organizer_id,partner_id)) with check((select auth.uid()) in(organizer_id,partner_id));

-- Let a user see the name of people they have an exchange request or a session with.
create policy profiles_select_partner on public.profiles for select to authenticated using(
 exists(select 1 from public.sessions s where (s.organizer_id=(select auth.uid()) and s.partner_id=profiles.id) or (s.partner_id=(select auth.uid()) and s.organizer_id=profiles.id))
 or exists(select 1 from public.exchange_requests e where (e.sender_id=(select auth.uid()) and e.receiver_id=profiles.id) or (e.receiver_id=(select auth.uid()) and e.sender_id=profiles.id)));
