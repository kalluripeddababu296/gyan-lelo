-- Gyan Lelo Phase 1: profiles, skills, user_skills, availability + RLS
create extension if not exists citext;

create table public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '' check(char_length(full_name)<=80),
 college text check(char_length(college)<=120),
 course text check(char_length(course)<=120),
 bio text check(char_length(bio)<=500),
 preferred_language text not null default 'English' check(preferred_language in('English','Hindi','Tamil','Telugu','Kannada','Malayalam','Marathi','Bengali')),
 learning_goals text check(char_length(learning_goals)<=500),
 role text not null default 'student' check(role in('student','admin')),
 onboarding_completed boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now());

create table public.skills(
 id uuid primary key default gen_random_uuid(),
 name citext not null unique check(char_length(name) between 1 and 50),
 category text,
 created_at timestamptz not null default now());

create table public.user_skills(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 skill_id uuid not null references public.skills(id) on delete cascade,
 kind text not null check(kind in('teach','learn')),
 level text not null check(level in('beginner','intermediate','advanced')),
 created_at timestamptz not null default now(),
 unique(user_id,skill_id,kind));
create index user_skills_user_idx on public.user_skills(user_id);
create index user_skills_skill_idx on public.user_skills(skill_id,kind);

create table public.availability(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 day_of_week smallint not null check(day_of_week between 0 and 6),
 start_time time not null,
 end_time time not null,
 created_at timestamptz not null default now(),
 check(end_time>start_time),
 unique(user_id,day_of_week,start_time));
create index availability_user_idx on public.availability(user_id);

create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- Create a profile automatically for every new auth user
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name) values(new.id,coalesce(left(new.raw_user_meta_data->>'full_name',80),'')) on conflict do nothing;
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles(id) select id from auth.users on conflict do nothing; -- backfill existing users

-- Privileges: clients can never change role or id
revoke all on public.profiles,public.skills,public.user_skills,public.availability from anon,authenticated;
grant select on public.profiles to authenticated;
grant update(full_name,college,course,bio,preferred_language,learning_goals,onboarding_completed) on public.profiles to authenticated;
grant select,insert on public.skills to authenticated;
grant select,insert,delete on public.user_skills,public.availability to authenticated;

alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.availability enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated using((select auth.uid())=id);
create policy profiles_update_own on public.profiles for update to authenticated using((select auth.uid())=id) with check((select auth.uid())=id);
create policy skills_read on public.skills for select to authenticated using(true);
create policy skills_add on public.skills for insert to authenticated with check(true);
create policy user_skills_select_own on public.user_skills for select to authenticated using((select auth.uid())=user_id);
create policy user_skills_insert_own on public.user_skills for insert to authenticated with check((select auth.uid())=user_id);
create policy user_skills_delete_own on public.user_skills for delete to authenticated using((select auth.uid())=user_id);
create policy availability_select_own on public.availability for select to authenticated using((select auth.uid())=user_id);
create policy availability_insert_own on public.availability for insert to authenticated with check((select auth.uid())=user_id);
create policy availability_delete_own on public.availability for delete to authenticated using((select auth.uid())=user_id);

insert into public.skills(name,category) values('Python','Programming'),('JavaScript','Programming'),('Java','Programming'),('C++','Programming'),('React','Web Development'),('HTML & CSS','Web Development'),('Node.js','Web Development'),('Data Science','Data Science'),('SQL','Data Science'),('Machine Learning','Data Science'),('UI/UX Design','Design'),('Figma','Design'),('Graphic Design','Design'),('Video Editing','Creative'),('Public Speaking','Communication'),('English Communication','Languages'),('Hindi','Languages'),('Digital Marketing','Business'),('Excel','Business'),('Interview Preparation','Career') on conflict do nothing;
