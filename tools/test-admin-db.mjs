// Isolated PostgreSQL-compatible tests; models only the relevant Auth/Storage schema.
// It does not replace integration tests against Supabase HTTP APIs or real accounts.
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs/promises';
const db=new PGlite();
try {
 await db.exec(`
 create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users (id uuid primary key, email text, created_at timestamptz not null default now(), raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth,storage to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
 create table storage.buckets (id text primary key, public boolean not null default false, file_size_limit bigint, allowed_mime_types text[]);
 insert into storage.buckets values ('property-photos',false,5242880,array['image/jpeg','image/png','image/webp']);
 create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text not null references storage.buckets(id), name text not null, unique(bucket_id,name));
 alter table storage.objects enable row level security;
 grant select,insert,delete,update on storage.objects to anon,authenticated;
 `);
 for(const filename of ['20261215175824_property_foundation.sql','20261216215412_private_property_photo_access.sql','20261216215506_protect_property_photo_cleanup.sql','20261216220135_property_photo_submission_and_public_read.sql']) await db.exec(await fs.readFile(`supabase/migrations/${filename}`,'utf8'));
 await db.exec(await fs.readFile('supabase/admin_dashboard_setup.sql','utf8'));
 await db.exec(await fs.readFile('supabase/admin_photo_edit.sql','utf8'));
 await db.exec(await fs.readFile('supabase/property_reports_setup.sql','utf8'));
 await db.exec(await fs.readFile('supabase/saved_search_alerts_setup.sql','utf8'));
 await db.exec(await fs.readFile('supabase/property_engagement_setup.sql','utf8'));
 await db.exec(await fs.readFile('supabase/featured_drafts_setup.sql','utf8'));
 await db.exec("insert into storage.buckets values ('service-photos',false,5242880,array['image/jpeg','image/png','image/webp'])");
 await db.exec(await fs.readFile('supabase/home_services_setup.sql','utf8'));
 await db.exec(await fs.readFile('supabase/tests/home_services.sql','utf8'));
 await db.exec(await fs.readFile('supabase/tests/featured_drafts.sql','utf8'));
 await db.exec(await fs.readFile('supabase/tests/property_engagement.sql','utf8'));
 await db.exec(await fs.readFile('supabase/tests/saved_search_alerts.sql','utf8'));
 await db.exec(await fs.readFile('supabase/tests/property_reports.sql','utf8'));
 for(const filename of ['property_rls.sql','owner_management_rls.sql','property_photo_rls.sql','admin_dashboard_rls.sql']) await db.exec(await fs.readFile(`supabase/tests/${filename}`,'utf8'));
 await db.exec(`do $$ declare owner_id uuid:=gen_random_uuid(); admin_id uuid:=gen_random_uuid(); admin2_id uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); p uuid; denied boolean; n int; begin
 insert into auth.users(id,email) values(owner_id,owner_id::text||'@example.invalid'),(admin_id,admin_id::text||'@example.invalid'),(admin2_id,admin2_id::text||'@example.invalid'),(outsider,outsider::text||'@example.invalid');
 insert into mison_private.administrators(user_id) values(admin_id),(admin2_id);
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',owner_id::text,true);
 insert into public.properties(title,description,property_type,transaction_type,price_djf,city,district,contact_phone,photo_uploading) values('Photo test property','A long enough test description for the listing','apartment','rent',1000,'Djibouti','Test','+25377123456',true) returning id into p;
 insert into storage.objects(bucket_id,name) values('property-photos',p::text||'/1');
 perform set_config('request.jwt.claim.sub',outsider::text,true);select count(*) into n from public.property_photo_paths(array[p]);if n<>0 then raise exception 'outsider sees pending photo paths';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);select count(*) into n from public.admin_users(owner_id::text,0);if n<>1 then raise exception 'admin user listing failed';end if;select count(*) into n from public.admin_users('%',0);if n<>0 then raise exception 'user search wildcard escaping failed';end if;perform public.admin_overview();select count(*) into n from public.property_photo_paths(array[p]);if n<>1 then raise exception 'admin cannot review photo';end if;
 denied:=false;begin perform public.admin_set_property_status(p,'published',null);exception when raise_exception then denied:=true;end;if not denied then raise exception 'admin can publish while upload incomplete';end if;
 perform public.admin_set_suspension(owner_id,true,'test');perform set_config('request.jwt.claim.sub',owner_id::text,true);
 denied:=false;begin perform public.finish_property_photos(p);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'suspended user can finish upload';end if;
 denied:=false;begin insert into storage.objects(bucket_id,name) values('property-photos',p::text||'/2');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'suspended user can upload';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_suspension(owner_id,false,null);
 perform set_config('request.jwt.claim.sub',owner_id::text,true);perform public.finish_property_photos(p);
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_set_property_status(p,'published',null);
 perform set_config('role','anon',true);perform set_config('request.jwt.claim.sub','',true);select count(*) into n from storage.objects where bucket_id='property-photos' and name=p::text||'/1';if n<>1 then raise exception 'published photo missing';end if;
 perform set_config('role','authenticated',true);perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_begin_photo_edit(p);
 select count(*) into n from public.properties where id=p and status='pending' and photo_uploading;if n<>1 then raise exception 'photo edit did not hide listing';end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);denied:=false;begin insert into storage.objects(bucket_id,name) values('property-photos',p::text||'/2');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'owner uploaded during admin edit';end if;
 delete from storage.objects where bucket_id='property-photos' and name=p::text||'/1';get diagnostics n=row_count;if n<>0 then raise exception 'owner deleted during admin edit';end if; delete from public.properties where id=p;get diagnostics n=row_count;if n<>0 then raise exception 'owner deleted listing during admin edit';end if; denied:=false;begin perform public.finish_property_photos(p);exception when raise_exception then denied:=true;end;if not denied then raise exception 'owner finalized admin edit';end if;
 perform set_config('request.jwt.claim.sub',admin2_id::text,true);
 delete from storage.objects where bucket_id='property-photos' and name=p::text||'/1';get diagnostics n=row_count;if n<>0 then raise exception 'other admin deleted during edit';end if;
 denied:=false;begin perform public.admin_begin_photo_edit(p);exception when raise_exception then denied:=true;end;if not denied then raise exception 'other admin began edit';end if;
 denied:=false;begin insert into storage.objects(bucket_id,name) values('property-photos',p::text||'/3');exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'other admin uploaded during edit';end if;
 denied:=false;begin perform public.admin_delete_property(p);exception when raise_exception then denied:=true;end;if not denied then raise exception 'other admin deleted listing during edit';end if;
 denied:=false;begin perform public.admin_finish_photo_edit(p);exception when raise_exception then denied:=true;end;if not denied then raise exception 'other admin finalized edit';end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);denied:=false;begin perform public.admin_begin_photo_edit(p);exception when insufficient_privilege then denied:=true;end;if not denied then raise exception 'non-admin edits photos';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);perform public.admin_begin_photo_edit(p);delete from storage.objects where bucket_id='property-photos' and name=p::text||'/1';get diagnostics n=row_count;if n<>1 then raise exception 'editing admin cannot remove photo';end if;insert into storage.objects(bucket_id,name) values('property-photos',p::text||'/2');
 denied:=false;begin perform public.admin_set_property_status(p,'published',null);exception when raise_exception then denied:=true;end;if not denied then raise exception 'published during photo edit';end if;
 perform public.admin_finish_photo_edit(p);perform public.admin_set_property_status(p,'published',null);
 perform set_config('role','postgres',true);
 end $$;`);
 console.log('Admin SQL tests passed on isolated PostgreSQL-compatible model (not a Supabase integration test).');
} finally { await db.close(); }
