-- Run ONLY on an isolated test database AFTER applying admin_dashboard_setup.sql.
-- Synthetic users/listings are rolled back; this does not test Auth or Storage HTTP APIs.
begin;
do $$ declare admin_id uuid:=gen_random_uuid(); owner_id uuid:=gen_random_uuid(); prop_id uuid; denied boolean; n int; begin
 insert into auth.users(id,email) values (admin_id,admin_id::text||'@example.invalid'),(owner_id,owner_id::text||'@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id);
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',owner_id::text,true);
 if public.admin_access() then raise exception 'ordinary user is admin'; end if;
 denied:=false;begin perform public.admin_overview();exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'ordinary user can view statistics';end if;
 denied:=false;begin perform * from public.admin_users('',0);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'ordinary user can list users';end if;
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values('Temporary property','Temporary property description for test','apartment','rent',1000,'Djibouti','Test','+25377123456') returning id into prop_id;
 denied:=false;begin perform public.admin_set_property_status(prop_id,'published',null);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'ordinary user can publish';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);if not public.admin_access() then raise exception 'admin denied';end if;
 perform public.admin_update_property(prop_id,'{"title":"Updated temporary property"}'::jsonb);
 perform public.admin_set_property_status(prop_id,'rejected','reason');
 select count(*) into n from public.properties where id=prop_id and status='rejected' and moderation_reason='reason';if n<>1 then raise exception 'moderation failed';end if;
 denied:=false;begin perform public.admin_set_suspension(admin_id,true,'self');exception when raise_exception then denied:=true;end;if not denied then raise exception 'administrator can be suspended';end if;
 perform public.admin_set_suspension(owner_id,true,'test');
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 select count(*) into n from public.properties where id=prop_id;if n<>0 then raise exception 'suspended user sees restricted data';end if;
 denied:=false;begin insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values('Other property','Temporary property description for test','apartment','rent',1000,'Djibouti','Test','+25377123456');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'suspended user can create listing';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_suspension(owner_id,false,null);perform public.admin_delete_property(prop_id);
 perform set_config('role','postgres',true);
end $$;
rollback;
