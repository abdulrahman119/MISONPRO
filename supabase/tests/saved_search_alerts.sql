begin;
do $$ declare seeker uuid:=gen_random_uuid(); owner_id uuid:=gen_random_uuid(); admin_id uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); p uuid; n int; denied boolean; begin
 insert into auth.users(id,email) values(seeker,'searcher@example.invalid'),(owner_id,'seller@example.invalid'),(admin_id,'moderator@example.invalid'),(outsider,'else@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id);
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',owner_id::text,true);
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values('Alert listing','Detailed listing description for test case','house','rent',100,'Djibouti','Test','77123456') returning id into p;
 perform set_config('request.jwt.claim.sub',seeker::text,true);perform public.save_property_search('rent','house','djibouti',150);
 select count(*) into n from public.saved_property_alerts();if n<>0 then raise exception 'pending listing alerted';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_property_status(p,'published',null);
 perform set_config('request.jwt.claim.sub',seeker::text,true);select count(*) into n from public.saved_property_alerts();if n<>1 then raise exception 'matching alert missing';end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);select count(*) into n from public.saved_property_alerts();if n<>0 then raise exception 'other user can see search';end if;
 perform set_config('request.jwt.claim.sub',seeker::text,true);perform public.save_property_search('sale','house','djibouti',150);select count(*) into n from public.saved_property_alerts();if n<>0 then raise exception 'search reset failed';end if;
 denied:=false;begin perform public.save_property_search('bad',null,null,null);exception when raise_exception then denied:=true;end;if not denied then raise exception 'invalid filter allowed';end if;
 perform public.remove_property_search();select count(*) into n from public.saved_property_alerts();if n<>0 then raise exception 'search not removed';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_suspension(seeker,true,'test');
 perform set_config('request.jwt.claim.sub',seeker::text,true);denied:=false;begin perform * from public.saved_property_alerts();exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'suspended user can view alerts';end if;
 perform set_config('role','postgres',true);
end $$;
rollback;
