-- ScholarSync Initial Database Schema, Triggers, RLS Policies, and Storage Setup
-- Run this migration in your Supabase Project SQL Editor (or via Supabase CLI).

-- Enable UUID generation
create extension if not exists pgcrypto;

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_email on public.profiles (email);

-- Helper function to verify admin status without recursive RLS evaluation
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Automatically create a student profile when a new user signs up via Supabase Auth.
-- Never trust user-supplied metadata for role assignment; always enforce 'student'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_name text;
begin
  safe_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1));

  insert into public.profiles (id, full_name, email, role)
  values (new.id, safe_name, coalesce(new.email, ''), 'student')
  on conflict (id) do update
    set email = excluded.email,
        full_name = case
          when public.profiles.full_name = '' then excluded.full_name
          else public.profiles.full_name
        end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard against privilege escalation: end-user sessions cannot alter profiles.role
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'Permission denied: users cannot modify account roles.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own safe profile fields" on public.profiles;
create policy "Users can update their own safe profile fields"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================================
-- 2. RESOURCES TABLE
-- ============================================================================
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  subject text not null check (char_length(trim(subject)) > 0),
  semester text,
  category text,
  description text,
  file_path text not null check (char_length(trim(file_path)) > 0),
  file_size bigint check (file_size is null or file_size >= 0),
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resources_created_at on public.resources (created_at desc);
create index if not exists idx_resources_subject on public.resources (subject);
create index if not exists idx_resources_semester on public.resources (semester);
create index if not exists idx_resources_category on public.resources (category);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_resources_updated_at on public.resources;
create trigger trg_resources_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

alter table public.resources enable row level security;

drop policy if exists "Authenticated users can read resources" on public.resources;
create policy "Authenticated users can read resources"
  on public.resources
  for select
  to authenticated
  using (true);

drop policy if exists "Only admins can insert resources" on public.resources;
create policy "Only admins can insert resources"
  on public.resources
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins can update resources" on public.resources;
create policy "Only admins can update resources"
  on public.resources
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins can delete resources" on public.resources;
create policy "Only admins can delete resources"
  on public.resources
  for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- 3. BOOKMARKS TABLE
-- ============================================================================
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint uq_bookmarks_user_resource unique (user_id, resource_id)
);

create index if not exists idx_bookmarks_user_id on public.bookmarks (user_id);
create index if not exists idx_bookmarks_resource_id on public.bookmarks (resource_id);

alter table public.bookmarks enable row level security;

drop policy if exists "Users can view their own bookmarks" on public.bookmarks;
create policy "Users can view their own bookmarks"
  on public.bookmarks
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own bookmarks" on public.bookmarks;
create policy "Users can create their own bookmarks"
  on public.bookmarks
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own bookmarks" on public.bookmarks;
create policy "Users can delete their own bookmarks"
  on public.bookmarks
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. PRIVATE STORAGE BUCKET: academic-resources
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'academic-resources',
  'academic-resources',
  false,
  26214400, -- 25 MB in bytes
  array['application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400,
      allowed_mime_types = array['application/pdf'];

drop policy if exists "Authenticated users can read academic PDFs" on storage.objects;
create policy "Authenticated users can read academic PDFs"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'academic-resources');

drop policy if exists "Only admins can upload academic PDFs" on storage.objects;
create policy "Only admins can upload academic PDFs"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'academic-resources'
    and public.is_admin()
  );

drop policy if exists "Only admins can update academic PDFs" on storage.objects;
create policy "Only admins can update academic PDFs"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'academic-resources'
    and public.is_admin()
  )
  with check (
    bucket_id = 'academic-resources'
    and public.is_admin()
  );

drop policy if exists "Only admins can delete academic PDFs" on storage.objects;
create policy "Only admins can delete academic PDFs"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'academic-resources'
    and public.is_admin()
  );
