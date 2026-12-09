-- LittleBloom cloud accounts, children, classrooms and progress.
-- Apply once in the dedicated LittleBloom Supabase project's SQL Editor.
-- The browser receives only a publishable key. Never expose service_role/secret keys.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'parent' check (role in ('parent','teacher')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  age_band text not null check (age_band in ('3-4','5-6','7-8')),
  avatar text not null default '🦊' check (char_length(avatar) between 1 and 16 and avatar !~ '[<>]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  join_code text not null unique check (
    char_length(join_code) = 10
    and translate(join_code, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', '') = ''
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.class_enrolments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  parent_id uuid not null references public.profiles(id) on delete cascade,
  class_name text not null default '',
  consent_status text not null default 'approved' check (consent_status in ('approved','revoked')),
  consented_at timestamptz not null default now(),
  unique(class_id, child_id)
);

create table if not exists public.activity_completions (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  activity_id text not null check (char_length(activity_id) between 1 and 60),
  subject text not null default 'World',
  stars integer not null default 0 check (stars between 0 and 10),
  score integer not null default 0 check (score between 0 and 100),
  duration_minutes integer not null default 0 check (duration_minutes between 0 and 60),
  completed_at timestamptz not null default now()
);

DO $avatar_guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'children_avatar_safe' AND conrelid = 'public.children'::regclass) THEN
    ALTER TABLE public.children ADD CONSTRAINT children_avatar_safe CHECK (char_length(avatar) BETWEEN 1 AND 16 AND avatar !~ '[<>]');
  END IF;
END
$avatar_guard$;

create index if not exists children_parent_id_idx on public.children(parent_id);
create index if not exists classes_teacher_id_idx on public.classes(teacher_id);
create index if not exists class_enrolments_class_id_idx on public.class_enrolments(class_id);
create index if not exists class_enrolments_child_id_idx on public.class_enrolments(child_id);
create index if not exists class_enrolments_parent_id_idx on public.class_enrolments(parent_id);
create index if not exists activity_completions_child_id_idx on public.activity_completions(child_id);
create index if not exists activity_completions_completed_at_idx on public.activity_completions(completed_at desc);

alter table public.profiles enable row level security;
alter table public.children enable row level security;
alter table public.classes enable row level security;
alter table public.class_enrolments enable row level security;
alter table public.activity_completions enable row level security;

-- Profiles: users can only view and edit their own account profile.
drop policy if exists "profile_select_self" on public.profiles;
create policy "profile_select_self" on public.profiles
for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profile_insert_self" on public.profiles;
create policy "profile_insert_self" on public.profiles
for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profile_update_self" on public.profiles;
create policy "profile_update_self" on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- Parent can view/manage own children. A teacher can view a child only while the
-- parent has an approved enrolment in one of that teacher's active classes.
drop policy if exists "children_select_parent_or_consented_teacher" on public.children;
create policy "children_select_parent_or_consented_teacher" on public.children
for select to authenticated
using (
  (
    parent_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'parent'
    )
  )
  or exists (
    select 1
    from public.class_enrolments e
    join public.classes c on c.id = e.class_id
    join public.profiles tp on tp.id = c.teacher_id
    where e.child_id = children.id
      and e.consent_status = 'approved'
      and c.teacher_id = (select auth.uid())
      and c.is_active = true
      and tp.role = 'teacher'
  )
);

drop policy if exists "children_insert_parent" on public.children;
create policy "children_insert_parent" on public.children
for insert to authenticated
with check (
  parent_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'parent'
  )
);

drop policy if exists "children_update_parent" on public.children;
create policy "children_update_parent" on public.children
for update to authenticated
using (
  parent_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'parent'
  )
)
with check (
  parent_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'parent'
  )
);

drop policy if exists "children_delete_parent" on public.children;
create policy "children_delete_parent" on public.children
for delete to authenticated
using (
  parent_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'parent'
  )
);

-- A teacher manages only their own classrooms. Parents resolve private join codes
-- through the bounded RPC below and cannot browse the classes table.
drop policy if exists "classes_select_teacher" on public.classes;
create policy "classes_select_teacher" on public.classes
for select to authenticated
using (
  teacher_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'teacher'
  )
);

drop policy if exists "classes_insert_teacher" on public.classes;
create policy "classes_insert_teacher" on public.classes
for insert to authenticated
with check (
  teacher_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'teacher'
  )
);

drop policy if exists "classes_update_teacher" on public.classes;
create policy "classes_update_teacher" on public.classes
for update to authenticated
using (
  teacher_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'teacher'
  )
)
with check (
  teacher_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'teacher'
  )
);

drop policy if exists "classes_delete_teacher" on public.classes;
create policy "classes_delete_teacher" on public.classes
for delete to authenticated
using (
  teacher_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'teacher'
  )
);

-- Enrolments are visible to their parent or to the teacher who owns the class.
-- Client-side insert is deliberately not granted; the verified RPC performs it.
drop policy if exists "enrolments_select_parent_or_teacher" on public.class_enrolments;
create policy "enrolments_select_parent_or_teacher" on public.class_enrolments
for select to authenticated
using (
  parent_id = (select auth.uid())
  or exists (
    select 1 from public.classes c
    join public.profiles p on p.id = c.teacher_id
    where c.id = class_enrolments.class_id
      and c.teacher_id = (select auth.uid())
      and p.role = 'teacher'
  )
);

drop policy if exists "enrolments_delete_parent_or_teacher" on public.class_enrolments;
create policy "enrolments_delete_parent_or_teacher" on public.class_enrolments
for delete to authenticated
using (
  parent_id = (select auth.uid())
  or exists (
    select 1 from public.classes c
    join public.profiles p on p.id = c.teacher_id
    where c.id = class_enrolments.class_id
      and c.teacher_id = (select auth.uid())
      and p.role = 'teacher'
  )
);

-- Parent can read/write their child's progress. A teacher can read progress only
-- for children with an active, parent-approved classroom enrolment.
drop policy if exists "progress_select_parent_or_consented_teacher" on public.activity_completions;
create policy "progress_select_parent_or_consented_teacher" on public.activity_completions
for select to authenticated
using (
  exists (
    select 1 from public.children ch
    join public.profiles pp on pp.id = ch.parent_id
    where ch.id = activity_completions.child_id
      and ch.parent_id = (select auth.uid())
      and pp.role = 'parent'
  )
  or exists (
    select 1
    from public.class_enrolments e
    join public.classes c on c.id = e.class_id
    join public.profiles tp on tp.id = c.teacher_id
    where e.child_id = activity_completions.child_id
      and e.consent_status = 'approved'
      and c.teacher_id = (select auth.uid())
      and c.is_active = true
      and tp.role = 'teacher'
  )
);

drop policy if exists "progress_insert_parent" on public.activity_completions;
create policy "progress_insert_parent" on public.activity_completions
for insert to authenticated
with check (
  exists (
    select 1 from public.children ch
    join public.profiles p on p.id = ch.parent_id
    where ch.id = activity_completions.child_id
      and ch.parent_id = (select auth.uid())
      and p.role = 'parent'
  )
);

drop policy if exists "progress_delete_parent" on public.activity_completions;
create policy "progress_delete_parent" on public.activity_completions
for delete to authenticated
using (
  exists (
    select 1 from public.children ch
    join public.profiles p on p.id = ch.parent_id
    where ch.id = activity_completions.child_id
      and ch.parent_id = (select auth.uid())
      and p.role = 'parent'
  )
);

-- Supabase's newer Data API defaults may not expose new tables automatically.
-- Explicit grants are paired with RLS; anonymous access is explicitly denied.
revoke all on public.profiles, public.children, public.classes,
  public.class_enrolments, public.activity_completions from anon;

-- Remove inherited/default grants first, then grant only the required operations.
revoke all on public.profiles, public.children, public.classes,
  public.class_enrolments, public.activity_completions from anon, authenticated;

grant usage on schema public to authenticated;
grant select, insert on public.profiles to authenticated;
grant update(display_name, updated_at) on public.profiles to authenticated;
grant select, insert, update, delete on public.children to authenticated;
grant select, insert, update, delete on public.classes to authenticated;
grant select, delete on public.class_enrolments to authenticated;
grant select, insert, delete on public.activity_completions to authenticated;

-- Secure join operation: the only way a parent can resolve a private classroom code.
-- SECURITY DEFINER is narrowly required to insert into class_enrolments, which has no
-- client INSERT grant. It verifies the signed-in parent owns the selected child.
create or replace function public.join_class_with_child(p_join_code text, p_child_id uuid, p_parent_consent boolean)
returns table(class_id uuid, class_name text, teacher_id uuid)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_parent_id uuid := auth.uid();
  v_class public.classes%rowtype;
begin
  if v_parent_id is null then
    raise exception 'Sign in is required';
  end if;

  if p_parent_consent is distinct from true then
    raise exception 'Parent consent is required to share child progress';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = v_parent_id and p.role = 'parent'
  ) then
    raise exception 'A parent account is required to share a child profile';
  end if;

  if not exists (
    select 1 from public.children ch
    where ch.id = p_child_id and ch.parent_id = v_parent_id
  ) then
    raise exception 'This child profile does not belong to your account';
  end if;

  select c.* into v_class
  from public.classes c
  join public.profiles p on p.id = c.teacher_id and p.role = 'teacher'
  where c.join_code = upper(trim(p_join_code))
    and c.is_active = true
  limit 1;

  if not found then
    raise exception 'Class code not found or inactive';
  end if;

  insert into public.class_enrolments(
    class_id, child_id, parent_id, class_name, consent_status, consented_at
  )
  values(v_class.id, p_child_id, v_parent_id, v_class.name, 'approved', now())
  on conflict (class_id, child_id)
  do update set
    parent_id = excluded.parent_id,
    class_name = excluded.class_name,
    consent_status = 'approved',
    consented_at = now();

  return query select v_class.id, v_class.name, v_class.teacher_id;
end;
$fn$;

revoke all on function public.join_class_with_child(text, uuid, boolean) from public;
revoke all on function public.join_class_with_child(text, uuid, boolean) from anon;
grant execute on function public.join_class_with_child(text, uuid, boolean) to authenticated;

-- Auth trigger creates a minimal profile. The requested role is only a UI preference;
-- no RLS policy or authorization decision trusts user_metadata.
create or replace function public.handle_new_littlebloom_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  insert into public.profiles(id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name',''),
    case when new.raw_user_meta_data ->> 'preferred_role' = 'teacher' then 'teacher' else 'parent' end
  )
  on conflict (id) do nothing;
  return new;
end;
$fn$;

revoke all on function public.handle_new_littlebloom_user() from public;
revoke all on function public.handle_new_littlebloom_user() from anon;
revoke all on function public.handle_new_littlebloom_user() from authenticated;

drop trigger if exists on_littlebloom_auth_user_created on auth.users;
create trigger on_littlebloom_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_littlebloom_user();
