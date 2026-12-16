begin;
do $$ declare visitor uuid:=gen_random_uuid(); owner_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); admin_id uuid:=gen_random_uuid(); p uuid; v bigint; c bigint; n int; denied boolean; begin
 insert into auth.users(id,email) values(visitor,'visitor@example.invalid'),(owner_id,'seller@example.invalid'),(other_id,'other@example.invalid'),(admin_id,'admin@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id);
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',owner_id::text,true);
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values('Metric listing','A detailed metric listing description','house','rent',100,'Djibouti','Test','77123456') returning id into p;
 perform set_config('request.jwt.claim.sub',visitor::text,true);perform public.record_property_engagement(p,'view');
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_property_status(p,'published',null);
 perform set_config('request.jwt.claim.sub',visitor::text,true);perform public.record_property_engagement(p,'view');perform public.record_property_engagement(p,'view');perform public.record_property_engagement(p,'contact');
 denied:=false;begin perform public.record_property_engagement(p,'fake');exception when raise_exception then denied:=true;end;if not denied then raise exception 'invalid event accepted';end if;
 perform set_config('request.jwt.claim.sub',other_id::text,true);select count(*) into n from public.my_property_engagement();if n<>0 then raise exception 'other account sees metrics';end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);perform public.record_property_engagement(p,'view');select views,contacts into v,c from public.my_property_engagement() where property_id=p;if v<>1 or c<>1 then raise exception 'wrong dedup or owner counted: %, %',v,c;end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_suspension(visitor,true,'test');
 perform set_config('request.jwt.claim.sub',visitor::text,true);denied:=false;begin perform public.record_property_engagement(p,'view');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'suspended account tracked';end if;
 perform set_config('role','postgres',true);
end $$;
rollback;
