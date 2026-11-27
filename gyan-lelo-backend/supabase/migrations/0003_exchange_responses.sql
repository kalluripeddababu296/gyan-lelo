-- Gyan Lelo: let the receiver of an exchange request accept or decline it.
-- Run in Supabase -> SQL Editor -> New query -> Run.

-- Make sure the status column exists and only allows the three values the app uses.
alter table public.exchange_requests add column if not exists status text not null default 'pending';
update public.exchange_requests set status='pending' where status is null;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid='public.exchange_requests'::regclass and contype='c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.exchange_requests drop constraint %I', c.conname);
  end loop;
end $$;
update public.exchange_requests set status='declined' where status in('rejected','cancelled','canceled');
alter table public.exchange_requests add constraint exchange_requests_status_check check (status in('pending','accepted','declined'));

-- Receiver may change ONLY the status column.
grant update(status) on public.exchange_requests to authenticated;
drop policy if exists exchange_receiver_respond on public.exchange_requests;
create policy exchange_receiver_respond on public.exchange_requests for update to authenticated
  using ((select auth.uid())=receiver_id) with check ((select auth.uid())=receiver_id);
