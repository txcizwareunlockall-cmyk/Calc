alter table public.profiles add column can_files boolean not null default true;
alter table public.invites add column can_files boolean not null default true;
grant update (can_files) on public.profiles to authenticated;
grant insert (can_files) on public.invites to authenticated;

create or replace function private.handle_new_user() returns trigger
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
  insert into public.profiles (id, email, display_name, role, status, can_notes, can_secrets, can_photos, can_files)
  values (new.id, new.email, nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''),
    coalesce(inv.role, 'member'),
    case when inv.id is not null or auto then 'active' else 'pending' end,
    coalesce(inv.can_notes, true), coalesce(inv.can_secrets, true), coalesce(inv.can_photos, true), coalesce(inv.can_files, true));
  return new;
end $$;

create or replace function private.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text := (select email from public.profiles where id = auth.uid());
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}' end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}' end;
  diff jsonb;
begin
  select coalesce(jsonb_object_agg(k, coalesce(n -> k, o -> k)), '{}') into diff
    from unnest(array['role','status','can_notes','can_secrets','can_photos','can_files','auto_approve','label']) k
    where (o ? k or n ? k) and (o -> k) is distinct from (n -> k);
  if tg_op = 'UPDATE' and diff = '{}' then return null; end if;
  insert into public.audit_log (actor_email, action, target_email, details)
  values (coalesce(who, 'system'), tg_table_name || '.' || lower(tg_op), coalesce(n ->> 'email', o ->> 'email'), diff);
  return null;
end $$;
