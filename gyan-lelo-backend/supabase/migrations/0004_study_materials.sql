-- Gyan Lelo: private study-material uploads.
-- Run in Supabase -> SQL Editor -> New query -> Run.

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('materials','materials',false,20971520,array[
 'application/pdf','text/plain','text/markdown','image/png','image/jpeg','image/webp',
 'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict(id) do update set file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create table public.materials(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 title text not null check(char_length(title) between 1 and 120),
 skill text check(char_length(skill)<=50),
 file_name text not null check(char_length(file_name)<=200),
 mime_type text not null,
 size_bytes bigint not null check(size_bytes between 1 and 20971520),
 path text not null unique,
 created_at timestamptz not null default now());
create index materials_owner_idx on public.materials(owner_id,created_at desc);

revoke all on public.materials from anon,authenticated;
grant select,delete on public.materials to authenticated;
grant insert(title,skill,file_name,mime_type,size_bytes,path) on public.materials to authenticated;
alter table public.materials enable row level security;
create policy materials_select_own on public.materials for select to authenticated using(owner_id=(select auth.uid()));
create policy materials_insert_own on public.materials for insert to authenticated with check(owner_id=(select auth.uid()) and path like (select auth.uid())::text||'/%');
create policy materials_delete_own on public.materials for delete to authenticated using(owner_id=(select auth.uid()));

-- Files live under <user id>/..., and only that user can touch them.
create policy materials_obj_select on storage.objects for select to authenticated using(bucket_id='materials' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy materials_obj_insert on storage.objects for insert to authenticated with check(bucket_id='materials' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy materials_obj_delete on storage.objects for delete to authenticated using(bucket_id='materials' and (storage.foldername(name))[1]=(select auth.uid())::text);
