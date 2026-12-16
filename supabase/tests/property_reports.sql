-- Isolated model only, not a real Supabase HTTP integration test.
begin;
do $$ declare reporter uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); owner_id uuid:=gen_random_uuid(); admin_id uuid:=gen_random_uuid(); p uuid; report_id uuid; n int; denied boolean; begin
 insert into auth.users(id,email) values(reporter,'reporter@example.invalid'),(outsider,'outsider@example.invalid'),(owner_id,'owner@example.invalid'),(admin_id,'admin@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id);
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',owner_id::text,true);
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone) values('Test listing','Test description long enough for the listing','house','rent',100,'Djibouti','Test','77123456') returning id into p;
 perform set_config('request.jwt.claim.sub',reporter::text,true);
 denied:=false;begin perform public.report_property(p,'fraud');exception when raise_exception then denied:=true;end;if not denied then raise exception 'pending listing reported';end if;
 denied:=false;begin perform * from public.admin_property_reports(0);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'nonadmin can list reports';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_property_status(p,'published',null);
 perform set_config('role','anon',true);perform set_config('request.jwt.claim.sub','',true);denied:=false;begin perform public.report_property(p,'fraud');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'anonymous can report';end if;
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',reporter::text,true);perform public.report_property(p,'fraud');
 denied:=false;begin perform public.report_property(p,'fraud');exception when unique_violation then denied:=true;end;if not denied then raise exception 'duplicate report allowed';end if;
 denied:=false;begin perform public.report_property(p,'invalid');exception when raise_exception then denied:=true;end;if not denied then raise exception 'invalid reason allowed';end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);denied:=false;begin perform public.report_property(p,'fraud');exception when raise_exception then denied:=true;end;if not denied then raise exception 'owner can report own property';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);select count(*),min(id::text)::uuid into n,report_id from public.admin_property_reports(0);if n<>1 then raise exception 'admin report missing';end if;
 perform public.admin_set_suspension(reporter,true,'test');
 perform set_config('request.jwt.claim.sub',reporter::text,true);denied:=false;begin perform public.report_property(p,'fraud');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'suspended account can report';end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);denied:=false;begin perform public.admin_resolve_property_report(report_id);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'nonadmin resolves reports';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_resolve_property_report(report_id);select count(*) into n from public.admin_property_reports(0) where resolved_at is not null;if n<>1 then raise exception 'not resolved';end if;
 perform set_config('role','postgres',true);
end $$;
rollback;
