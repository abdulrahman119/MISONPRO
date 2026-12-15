-- Test as a privileged role on a disposable/test database; every change is rolled back.
begin;
do $$
declare owner_id uuid := gen_random_uuid(); other_id uuid := gen_random_uuid(); admin_id uuid := gen_random_uuid(); prop_id uuid; n integer;
begin
 insert into auth.users(id,email) values(owner_id,owner_id::text || '@example.invalid'),(other_id,other_id::text || '@example.invalid'),(admin_id,admin_id::text || '@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id);
 perform set_config('request.jwt.claim.sub',owner_id::text,true); perform set_config('role','authenticated',true);
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values ('Property test','Description long enough to be accepted','apartment','rent',100000,'Djibouti','Test','+25377123456') returning id into prop_id;
 update public.properties set title='Updated pending title' where id=prop_id; get diagnostics n = row_count; if n<>1 then raise exception 'owner update failed'; end if;
 perform set_config('request.jwt.claim.sub',other_id::text,true);
 update public.properties set title='Unauthorized update' where id=prop_id; get diagnostics n = row_count; if n<>0 then raise exception 'non-owner updated pending'; end if;
 delete from public.properties where id=prop_id; get diagnostics n = row_count; if n<>0 then raise exception 'non-owner deleted pending'; end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true); perform public.moderate_property(prop_id,'published');
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 update public.properties set title='Published edit' where id=prop_id; get diagnostics n = row_count; if n<>0 then raise exception 'owner modified published listing'; end if;
 delete from public.properties where id=prop_id; get diagnostics n = row_count; if n<>1 then raise exception 'owner delete failed'; end if;
 perform set_config('role','postgres',true);
end $$;
rollback;
