-- Run as a privileged database role on a test database after the migration.
-- All records and role changes are rolled back, including on success.
begin;
do $$
declare owner_id uuid := gen_random_uuid(); other_id uuid := gen_random_uuid(); admin_id uuid := gen_random_uuid(); prop_id uuid; n integer; denied boolean;
begin
  insert into auth.users(id, email) values (owner_id, owner_id::text || '@example.invalid'), (other_id, other_id::text || '@example.invalid'), (admin_id, admin_id::text || '@example.invalid');
  insert into mison_private.administrators(user_id) values (admin_id);
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  perform set_config('role', 'authenticated', true);
  insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values ('A test property','A long enough description for testing','apartment','rent',100000,'Djibouti','Test','+25377123456') returning id into prop_id;
  select count(*) into n from public.properties where id = prop_id and status = 'pending'; if n <> 1 then raise exception 'owner cannot see pending'; end if;
  denied := false; begin update public.properties set status='published' where id=prop_id; exception when insufficient_privilege then denied := true; end; if not denied then raise exception 'owner could change status'; end if;
  denied := false; begin perform public.moderate_property(prop_id,'published'); exception when insufficient_privilege then denied := true; end; if not denied then raise exception 'non-admin could moderate'; end if;
  perform set_config('request.jwt.claim.sub', other_id::text, true);
  select count(*) into n from public.properties where id = prop_id; if n <> 0 then raise exception 'other user can see pending'; end if;
  denied := false; begin insert into public.property_favorites(property_id) values (prop_id); exception when insufficient_privilege then denied := true; end; if not denied then raise exception 'pending can be favorited'; end if;
  perform set_config('role', 'anon', true);
  select count(*) into n from public.properties where id=prop_id; if n <> 0 then raise exception 'anon can see pending'; end if;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform public.moderate_property(prop_id,'published');
  perform set_config('request.jwt.claim.sub', other_id::text, true);
  select count(*) into n from public.properties where id=prop_id and status='published'; if n <> 1 then raise exception 'published not visible'; end if;
  insert into public.property_favorites(property_id) values (prop_id);
  select count(*) into n from public.property_favorites where property_id=prop_id; if n <> 1 then raise exception 'favorite missing'; end if;
  perform set_config('request.jwt.claim.sub', owner_id::text, true);
  select count(*) into n from public.property_favorites where property_id=prop_id; if n <> 0 then raise exception 'favorite privacy violated'; end if;
  perform set_config('role', 'anon', true);
  select count(*) into n from public.properties where id=prop_id and status='published'; if n <> 1 then raise exception 'anon cannot see published'; end if;
  perform set_config('role', 'postgres', true);
end $$;
rollback;
