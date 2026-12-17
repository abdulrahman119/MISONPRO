-- Run on a test database with privileged role; synthetic metadata is rolled back.
-- No real file is written or deleted; never manipulate actual storage objects with SQL.
begin;
do $$ declare owner_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); admin_id uuid:=gen_random_uuid(); prop_id uuid; n int; denied boolean; begin
  insert into auth.users(id,email) values(owner_id,owner_id::text||'@example.invalid'),(other_id,other_id::text||'@example.invalid'),(admin_id,admin_id::text||'@example.invalid');
  insert into mison_private.administrators(user_id) values(admin_id);
  perform set_config('request.jwt.claim.sub',owner_id::text,true); perform set_config('role','authenticated',true);
  insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone,photo_uploading) values('Temporary property','Temporary property description for test','apartment','rent',1000,'Djibouti','Test','+25377123456',true) returning id into prop_id;
  insert into storage.objects(bucket_id,name) values('property-photos',prop_id::text||'/1');
  select count(*) into n from storage.objects where bucket_id='property-photos' and name=prop_id::text||'/1'; if n<>1 then raise exception 'owner cannot read'; end if;
  denied:=false; begin delete from public.properties where id=prop_id; exception when raise_exception then denied:=true; end; if not denied then raise exception 'property with photo deleted'; end if;
  denied:=false; begin insert into storage.objects(bucket_id,name) values('property-photos',prop_id::text||'/9'); exception when insufficient_privilege then denied:=true; end; if not denied then raise exception 'invalid slot permitted'; end if;
  perform set_config('request.jwt.claim.sub',other_id::text,true); select count(*) into n from storage.objects where bucket_id='property-photos' and name=prop_id::text||'/1'; if n<>0 then raise exception 'other can read pending'; end if;
  denied:=false; begin insert into storage.objects(bucket_id,name) values('property-photos',prop_id::text||'/2'); exception when insufficient_privilege then denied:=true; end; if not denied then raise exception 'other can upload'; end if;
  perform set_config('role','anon',true); select count(*) into n from storage.objects where bucket_id='property-photos' and name=prop_id::text||'/1'; if n<>0 then raise exception 'anon can read'; end if;
  perform set_config('role','authenticated',true); perform set_config('request.jwt.claim.sub',admin_id::text,true); select count(*) into n from storage.objects where bucket_id='property-photos' and name=prop_id::text||'/1'; if n<>1 then raise exception 'admin cannot review'; end if; denied:=false; begin perform public.moderate_property(prop_id,'published'); exception when raise_exception then denied:=true; end; if not denied then raise exception 'published during upload'; end if; perform set_config('request.jwt.claim.sub',owner_id::text,true); perform public.finish_property_photos(prop_id); perform set_config('request.jwt.claim.sub',admin_id::text,true); perform public.moderate_property(prop_id,'published');
  perform set_config('request.jwt.claim.sub',owner_id::text,true); denied:=false; begin insert into storage.objects(bucket_id,name) values('property-photos',prop_id::text||'/2'); exception when insufficient_privilege then denied:=true; end; if not denied then raise exception 'owner can upload after publication'; end if;
  perform set_config('role','anon',true); select count(*) into n from storage.objects where bucket_id='property-photos' and name=prop_id::text||'/1'; if n<>1 then raise exception 'anon cannot read published photo'; end if;
  perform set_config('role','postgres',true);
end $$;
rollback;
