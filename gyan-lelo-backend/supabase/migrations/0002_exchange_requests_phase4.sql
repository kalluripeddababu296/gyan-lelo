-- Phase 4: exchange request management. Safe to run on your existing database (idempotent, keeps all rows).
-- 1) Table (no-op if it already exists)
create table if not exists public.exchange_requests(
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references public.profiles(id) on delete cascade,
 receiver_id uuid not null references public.profiles(id) on delete cascade,
 offered_skill text not null,
 requested_skill text not null,
 message text,
 status text not null default 'pending' check(status in('pending','accepted','rejected','cancelled')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(sender_id<>receiver_id));
create index if not exists exchange_requests_receiver_idx on public.exchange_requests(receiver_id,status);
create index if not exists exchange_requests_sender_idx on public.exchange_requests(sender_id,status);
-- No duplicate pending request from the same sender to the same receiver
create unique index if not exists exchange_requests_one_pending_pair on public.exchange_requests(sender_id,receiver_id) where status='pending';

-- 2) Database-level rules for every UPDATE (cannot be bypassed by the API or a modified frontend)
create or replace function public.exchange_requests_guard() returns trigger language plpgsql as $$
declare uid uuid:=auth.uid();
begin
 if new.id<>old.id or new.sender_id<>old.sender_id or new.receiver_id<>old.receiver_id or new.offered_skill<>old.offered_skill
    or new.requested_skill<>old.requested_skill or new.message is distinct from old.message or new.created_at<>old.created_at then
  raise exception 'Only the status of a request can be changed.' using errcode='42501';
 end if;
 if new.status::text<>old.status::text and uid is not null then
  if old.status::text<>'pending' then raise exception 'This request is already %.',old.status using errcode='42501'; end if;
  if new.status::text='cancelled' and uid<>old.sender_id then raise exception 'Only the sender can cancel a request.' using errcode='42501'; end if;
  if new.status::text in('accepted','rejected') and uid<>old.receiver_id then raise exception 'Only the receiver can accept or reject a request.' using errcode='42501'; end if;
  if new.status::text not in('accepted','rejected','cancelled') then raise exception 'Invalid status change.' using errcode='42501'; end if;
 end if;
 new.updated_at:=now();
 return new;
end $$;
drop trigger if exists exchange_requests_guard_trg on public.exchange_requests;
create trigger exchange_requests_guard_trg before update on public.exchange_requests for each row execute function public.exchange_requests_guard();

-- 3) Row Level Security: remove every older policy on this table, then add the strict ones
alter table public.exchange_requests enable row level security;
do $$ declare p record; begin
 for p in select policyname from pg_policies where schemaname='public' and tablename='exchange_requests' loop
  execute format('drop policy %I on public.exchange_requests',p.policyname); end loop; end $$;
revoke all on public.exchange_requests from anon,authenticated;
grant select,insert on public.exchange_requests to authenticated;
grant update(status) on public.exchange_requests to authenticated; -- status is the ONLY updatable column
create policy exr_select on public.exchange_requests for select to authenticated using((select auth.uid()) in(sender_id,receiver_id));
create policy exr_insert on public.exchange_requests for insert to authenticated with check((select auth.uid())=sender_id and sender_id<>receiver_id and status='pending');
create policy exr_update on public.exchange_requests for update to authenticated using((select auth.uid()) in(sender_id,receiver_id)) with check((select auth.uid()) in(sender_id,receiver_id));
-- no DELETE policy: requests are never deleted by users

-- 4) Directory access that Discover and request pages need (completed profiles only). Additive, safe to re-run.
drop policy if exists profiles_select_directory on public.profiles;
create policy profiles_select_directory on public.profiles for select to authenticated using(onboarding_completed);
drop policy if exists user_skills_select_directory on public.user_skills;
create policy user_skills_select_directory on public.user_skills for select to authenticated using(true);
drop policy if exists availability_select_directory on public.availability;
create policy availability_select_directory on public.availability for select to authenticated using(true);
