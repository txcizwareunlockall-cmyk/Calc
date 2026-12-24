-- Accounts, permissions, invites and the admin activity log.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text check (char_length(display_name) <= 80),
  role text not null default 'member' check (role in ('admin', 'member')),
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  can_notes boolean not null default true,
  can_secrets boolean not null default true,
  can_photos boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  label text check (char_length(label) <= 80),
  role text not null default 'member' check (role in ('admin', 'member')),
  can_notes boolean not null default true,
  can_secrets boolean not null default true,
  can_photos boolean not null default true,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);
create index invites_created_by_idx on public.invites (created_by);
create index invites_used_by_idx on public.invites (used_by);

create table public.app_settings (
  id boolean primary key default true check (id),
  auto_approve boolean not null default false
);
insert into public.app_settings default values;

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_email text,
  action text not null,
  target_email text,
  details jsonb not null default '{}'
);

-- The one address allowed to become the first admin. The row is added by hand,
-- never in this file, and is deleted as soon as it is used.
create table private.owner_claim (email text primary key);
alter table private.owner_claim enable row level security;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status = 'active');
$$;

-- New sign-up: make a profile, applying a valid invite if one was supplied.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  inv public.invites;
  tok text := new.raw_user_meta_data ->> 'invite';
  auto boolean;
begin
  if tok is not null then
    update public.invites set used_by = new.id, used_at = now()
      where token_hash = encode(sha256(convert_to(tok, 'UTF8')), 'hex')
        and used_at is null and expires_at > now()
      returning * into inv;
  end if;
  select auto_approve into auto from public.app_settings;
  insert into public.profiles (id, email, display_name, role, status, can_notes, can_secrets, can_photos)
  values (new.id, new.email, nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''),
    coalesce(inv.role, 'member'),
    case when inv.id is not null or auto then 'active' else 'pending' end,
    coalesce(inv.can_notes, true), coalesce(inv.can_secrets, true), coalesce(inv.can_photos, true));
  return new;
end $$;

-- First admin: only the claimed address, only once its email is confirmed.
create function private.handle_user_confirmed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id and email is distinct from new.email;
  if new.email_confirmed_at is not null then
    delete from private.owner_claim where email = lower(new.email);
    if found then
      update public.profiles set role = 'admin', status = 'active' where id = new.id;
    end if;
  end if;
  return new;
end $$;

create trigger a_calc_new_user after insert on auth.users
  for each row execute function private.handle_new_user();
create trigger b_calc_user_confirmed after insert or update of email, email_confirmed_at on auth.users
  for each row execute function private.handle_user_confirmed();

-- Never allow the last active admin to be removed.
create function private.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if old.role = 'admin' and old.status = 'active' and (new.role <> 'admin' or new.status <> 'active') then
    perform pg_advisory_xact_lock(hashtext('calc_last_admin'));
    if not exists (select 1 from public.profiles where id <> old.id and role = 'admin' and status = 'active') then
      raise exception 'There must be at least one active admin';
    end if;
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function private.guard_profile();

create function private.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text := (select email from public.profiles where id = auth.uid());
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}' end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}' end;
  diff jsonb;
begin
  select coalesce(jsonb_object_agg(k, coalesce(n -> k, o -> k)), '{}') into diff
    from unnest(array['role','status','can_notes','can_secrets','can_photos','auto_approve','label']) k
    where (o ? k or n ? k) and (o -> k) is distinct from (n -> k);
  if tg_op = 'UPDATE' and diff = '{}' then return null; end if;
  insert into public.audit_log (actor_email, action, target_email, details)
  values (coalesce(who, 'system'), tg_table_name || '.' || lower(tg_op), coalesce(n ->> 'email', o ->> 'email'), diff);
  return null;
end $$;
create trigger log_profiles after insert or update on public.profiles for each row execute function private.log_change();
create trigger log_invites after insert or update or delete on public.invites for each row execute function private.log_change();
create trigger log_settings after update on public.app_settings for each row execute function private.log_change();

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

-- Access rules. Everything is denied unless granted here.
alter table public.profiles enable row level security;
alter table public.invites enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_log enable row level security;
revoke all on public.profiles, public.invites, public.app_settings, public.audit_log from anon, authenticated;

grant select on public.profiles, public.invites, public.app_settings, public.audit_log to authenticated;
grant update (display_name, role, status, can_notes, can_secrets, can_photos) on public.profiles to authenticated;
grant insert (token_hash, label, role, can_notes, can_secrets, can_photos, expires_at) on public.invites to authenticated;
grant delete on public.invites to authenticated;
grant update (auto_approve) on public.app_settings to authenticated;

create policy "read own profile, admins read all" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "admins update profiles" on public.profiles for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins read invites" on public.invites for select to authenticated using ((select private.is_admin()));
create policy "admins create invites" on public.invites for insert to authenticated with check ((select private.is_admin()));
create policy "admins delete invites" on public.invites for delete to authenticated using ((select private.is_admin()));
create policy "admins read settings" on public.app_settings for select to authenticated using ((select private.is_admin()));
create policy "admins change settings" on public.app_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins read log" on public.audit_log for select to authenticated using ((select private.is_admin()));
