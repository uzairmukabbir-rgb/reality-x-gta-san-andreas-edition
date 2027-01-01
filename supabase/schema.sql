-- Run only in the NEW Supabase project for Reality X GTA Edition.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 2 and 24),
  role text not null default 'player' check (role in ('player','admin','owner')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert on public.profiles to authenticated;
grant update(username) on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "create own player profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id and role = 'player');
create policy "update own username" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.permission_catalog (
  permission_key text primary key check (permission_key ~ '^[a-z0-9_.-]{3,80}$'),
  label text not null,
  description text not null default ''
);
create table if not exists public.admin_permissions (
  admin_user_id uuid not null references public.profiles(user_id) on delete cascade,
  permission_key text not null references public.permission_catalog(permission_key) on delete cascade,
  granted_by uuid not null references public.profiles(user_id),
  primary key (admin_user_id, permission_key)
);
alter table public.permission_catalog enable row level security;
alter table public.admin_permissions enable row level security;
revoke all on public.permission_catalog, public.admin_permissions from anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create or replace function private.is_owner()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles p where p.user_id = (select auth.uid()) and p.role = 'owner'); $$;
revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;
create policy "owner manages permission catalog" on public.permission_catalog for all to authenticated using (private.is_owner()) with check (private.is_owner());
create policy "own permissions or owner view" on public.admin_permissions for select to authenticated using (admin_user_id = (select auth.uid()) or private.is_owner());
create policy "owner manages admin permissions" on public.admin_permissions for all to authenticated using (private.is_owner()) with check (private.is_owner());

-- After creating the intended first account, verify its auth.users UUID in the
-- Supabase dashboard and promote it manually as the trusted project owner:
-- update public.profiles set role = 'owner' where user_id = 'VERIFIED-UUID';
-- Never expose service_role keys or a public owner signup option.
