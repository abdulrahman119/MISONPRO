begin;
do $$ declare owner_id uuid:=gen_random_uuid(); admin_id uuid:=gen_random_uuid(); p uuid; n int; denied boolean; begin
 insert into auth.users(id,email) values(owner_id,'feature-owner@example.invalid'),(admin_id,'feature-admin@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id);
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',owner_id::text,true);
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values('Draft listing','A sufficiently long listing description','house','rent',100,'Djibouti','Test','77123456') returning id into p;
 denied:=false;begin perform public.admin_create_featured_draft(p,now(),now()+interval '1 day');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'non-admin created featured draft';end if;
 denied:=false;begin perform * from public.admin_featured_drafts();exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'non-admin read featured drafts';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_create_featured_draft(p,now(),now()+interval '1 day');select count(*) into n from public.admin_featured_drafts();if n<>1 then raise exception 'draft missing';end if;
 denied:=false;begin perform public.admin_create_featured_draft(p,now(),now()-interval '1 day');exception when raise_exception then denied:=true;end;if not denied then raise exception 'invalid dates allowed';end if;
 select count(*) into n from public.properties where id=p and status='pending';if n<>1 then raise exception 'draft changed property status';end if;
 perform set_config('role','postgres',true);
end $$;
rollback;
