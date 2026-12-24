-- Checks the access rules, then rolls everything back by raising at the end.
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); n int; r text := '';
begin
  delete from private.owner_claim;
  insert into private.owner_claim values ('owner@test.invalid');
  insert into auth.users (id, email, raw_user_meta_data) values (a, 'Owner@test.invalid', '{}');
  select r || ' owner_before_confirm=' || role || '/' || status into r from public.profiles where id = a;
  update auth.users set email_confirmed_at = now() where id = a;
  select r || ' owner_after=' || role || '/' || status into r from public.profiles where id = a;
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values (b, 'b@test.invalid', now(), '{"role":"admin","status":"active","invite":"wrong"}');
  select r || ' stranger=' || role || '/' || status into r from public.profiles where id = b;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  insert into public.invites (token_hash, can_photos) values (encode(sha256('tok'::bytea), 'hex'), false);
  select count(*) into n from public.profiles where email like '%test.invalid'; r := r || ' admin_sees=' || n;
  begin update public.profiles set role = 'member' where id = a; r := r || ' LAST_ADMIN_REMOVED'; exception when raise_exception then r := r || ' last_admin=guarded'; end;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.profiles; r := r || ' member_sees=' || n;
  update public.profiles set role = 'admin', status = 'active' where id = b; get diagnostics n = row_count; r := r || ' self_promote_rows=' || n;
  begin insert into public.invites (token_hash, role) values (repeat('a', 64), 'admin'); r := r || ' MEMBER_MADE_INVITE'; exception when insufficient_privilege then r := r || ' member_invite=denied'; end;
  select count(*) into n from public.audit_log; r := r || ' member_log=' || n;
  begin delete from public.profiles where id = a; r := r || ' MEMBER_DELETED'; exception when insufficient_privilege then r := r || ' member_delete=denied'; end;

  perform set_config('role', 'anon', true); perform set_config('request.jwt.claims', '{}', true);
  begin select count(*) into n from public.profiles; r := r || ' ANON_READ'; exception when insufficient_privilege then r := r || ' anon=denied'; end;

  perform set_config('role', 'postgres', true);
  insert into auth.users (id, email, raw_user_meta_data) values (c, 'c@test.invalid', '{"invite":"tok"}');
  select r || ' invited=' || role || '/' || status || '/photos ' || can_photos into r from public.profiles where id = c;
  insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'd@test.invalid', '{"invite":"tok"}');
  select r || ' reused_invite=' || status into r from public.profiles where email = 'd@test.invalid';
  select count(*) into n from public.audit_log; r := r || ' log_rows=' || n;
  raise exception 'RESULTS:%', r;
end $$;
