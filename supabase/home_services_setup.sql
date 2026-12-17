-- DRAFT: test on a separate Supabase project, not production. Requires property foundation,
-- admin_dashboard_setup.sql, and a private service-photos bucket created via Storage API.
begin;
do $$ begin
 if not exists(select 1 from storage.buckets where id='service-photos' and public=false and file_size_limit>0 and file_size_limit<=5242880 and allowed_mime_types @> array['image/jpeg','image/png','image/webp']::text[] and allowed_mime_types <@ array['image/jpeg','image/png','image/webp']::text[]) then raise exception 'service-photos must be private with approved MIME types and <=5 MiB'; end if;
end $$;
create table public.home_services (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
 title text not null check(char_length(trim(title)) between 5 and 120),
 description text not null check(char_length(trim(description)) between 20 and 5000),
 category text not null check(category in ('plumbing','electrical','cleaning','painting','carpentry','air_conditioning','moving','other')),
 area text not null check(char_length(trim(area)) between 2 and 100),
 price_djf bigint not null check(price_djf between 0 and 9000000000000000),
 provider_name text not null check(char_length(trim(provider_name)) between 2 and 100),
 experience_years integer not null check(experience_years between 0 and 80),
 contact_phone text not null check(contact_phone ~ '^[+]?[0-9]{8,15}$'),
 status text not null default 'pending' check(status in ('pending','published','rejected','blocked','deleting')),
 moderation_reason text check(char_length(moderation_reason)<=1000),
 photo_uploading boolean not null default true,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index home_services_public_idx on public.home_services(created_at desc) where status='published';
create index home_services_owner_idx on public.home_services(owner_id,created_at desc);
alter table public.home_services enable row level security;
revoke all on public.home_services from public,anon,authenticated;
grant select on public.home_services to anon,authenticated;
create policy service_public_read on public.home_services for select to anon,authenticated using(status='published');
create policy service_private_read on public.home_services for select to authenticated using((owner_id=(select auth.uid()) and mison_private.active_user()) or (select public.admin_access()));
create trigger home_services_touch before update on public.home_services for each row execute function mison_private.touch_property();

create function public.submit_home_service(service jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 if jsonb_typeof(service)<>'object' or service - array['title','description','category','area','price_djf','provider_name','experience_years','contact_phone'] <> '{}'::jsonb then raise exception 'invalid fields'; end if;
 insert into public.home_services(title,description,category,area,price_djf,provider_name,experience_years,contact_phone)
 values(service->>'title',service->>'description',service->>'category',service->>'area',(service->>'price_djf')::bigint,service->>'provider_name',(service->>'experience_years')::int,service->>'contact_phone') returning id into result;
 return result;
end $$;
revoke all on function public.submit_home_service(jsonb) from public,anon;grant execute on function public.submit_home_service(jsonb) to authenticated;
create function public.finish_home_service_photos(service_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 update public.home_services s set photo_uploading=false where s.id=service_id and s.owner_id=(select auth.uid()) and s.status='pending' and s.photo_uploading;
 if not found then raise exception 'submission unavailable'; end if;
end $$;
revoke all on function public.finish_home_service_photos(uuid) from public,anon;grant execute on function public.finish_home_service_photos(uuid) to authenticated;

create function mison_private.can_upload_service_photo(object_name text) returns boolean language plpgsql volatile security definer set search_path='' as $$
declare service_owner uuid; state text; uploading boolean;
begin
 if not mison_private.active_user() or object_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-6]$' then return false; end if;
 select owner_id,status,photo_uploading into service_owner,state,uploading from public.home_services where id::text=split_part(object_name,'/',1) for update;
 return coalesce(service_owner=(select auth.uid()) and state='pending' and uploading,false);
end $$;
revoke all on function mison_private.can_upload_service_photo(text) from public,anon;grant execute on function mison_private.can_upload_service_photo(text) to authenticated;
create policy service_photos_public_read on storage.objects for select to anon,authenticated using(bucket_id='service-photos' and exists(select 1 from public.home_services s where s.id::text=split_part(name,'/',1) and s.status='published'));
create policy service_photos_private_read on storage.objects for select to authenticated using(bucket_id='service-photos' and exists(select 1 from public.home_services s where s.id::text=split_part(name,'/',1) and ((s.owner_id=(select auth.uid()) and mison_private.active_user()) or (select public.admin_access()))));
create policy service_photos_insert on storage.objects for insert to authenticated with check(bucket_id='service-photos' and mison_private.can_upload_service_photo(name));
create policy service_photos_owner_delete on storage.objects for delete to authenticated using(bucket_id='service-photos' and mison_private.can_upload_service_photo(name));
create function mison_private.can_admin_delete_service_photo(object_name text) returns boolean language plpgsql volatile security definer set search_path='' as $$
declare state text;
begin
 if not public.admin_access() then return false;end if;
 select status into state from public.home_services where id::text=split_part(object_name,'/',1) for update;
 return coalesce(state='deleting',false);
end $$;
revoke all on function mison_private.can_admin_delete_service_photo(text) from public,anon;grant execute on function mison_private.can_admin_delete_service_photo(text) to authenticated;
create policy service_photos_admin_delete on storage.objects for delete to authenticated using(bucket_id='service-photos' and mison_private.can_admin_delete_service_photo(name));
create function mison_private.prevent_orphaned_service_photos() returns trigger language plpgsql security definer set search_path='' as $$ begin if exists(select 1 from storage.objects where bucket_id='service-photos' and split_part(name,'/',1)=old.id::text) then raise exception 'remove photos through Storage API first'; end if;return old;end $$;
create trigger home_services_no_orphan before delete on public.home_services for each row execute function mison_private.prevent_orphaned_service_photos();
create function public.home_service_photo_paths(service_ids uuid[]) returns table(service_id uuid,path text) language sql stable security definer set search_path='' as $$
 select s.id,o.name from public.home_services s join storage.objects o on o.bucket_id='service-photos' and split_part(o.name,'/',1)=s.id::text
 where cardinality(service_ids)<=100 and s.id=any(service_ids) and (s.status='published' or (s.owner_id=(select auth.uid()) and mison_private.active_user()) or public.admin_access()) order by s.id,o.name
$$;
revoke all on function public.home_service_photo_paths(uuid[]) from public;grant execute on function public.home_service_photo_paths(uuid[]) to anon,authenticated;
create function public.discard_home_service(service_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 delete from public.home_services s where s.id=service_id and s.owner_id=(select auth.uid()) and s.status='pending' and s.photo_uploading;
 if not found then raise exception 'submission unavailable'; end if;
end $$;
revoke all on function public.discard_home_service(uuid) from public,anon;grant execute on function public.discard_home_service(uuid) to authenticated;
create function public.admin_moderate_service(service_id uuid,decision text,reason text default null) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if decision is null or decision not in ('pending','published','rejected','blocked') or char_length(coalesce(reason,''))>1000 or (decision in ('rejected','blocked') and nullif(trim(reason),'') is null) then raise exception 'invalid decision'; end if;
 update public.home_services s set status=decision,moderation_reason=nullif(trim(reason),''),photo_uploading=case when decision='blocked' then false else s.photo_uploading end where s.id=service_id and s.status<>'deleting' and (decision not in ('published','rejected') or not s.photo_uploading);
 if not found then raise exception 'service unavailable or upload incomplete'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id,reason) values((select auth.uid()),'service_'||decision,service_id,nullif(trim(reason),''));
end $$;
revoke all on function public.admin_moderate_service(uuid,text,text) from public,anon;grant execute on function public.admin_moderate_service(uuid,text,text) to authenticated;
create function public.admin_update_service(service_id uuid,changes jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if jsonb_typeof(changes)<>'object' or changes - array['title','description','category','area','price_djf','provider_name','experience_years','contact_phone'] <> '{}'::jsonb then raise exception 'invalid fields';end if;
 update public.home_services s set title=case when changes?'title' then changes->>'title' else s.title end,description=case when changes?'description' then changes->>'description' else s.description end,category=case when changes?'category' then changes->>'category' else s.category end,area=case when changes?'area' then changes->>'area' else s.area end,price_djf=case when changes?'price_djf' then (changes->>'price_djf')::bigint else s.price_djf end,provider_name=case when changes?'provider_name' then changes->>'provider_name' else s.provider_name end,experience_years=case when changes?'experience_years' then (changes->>'experience_years')::int else s.experience_years end,contact_phone=case when changes?'contact_phone' then changes->>'contact_phone' else s.contact_phone end where s.id=service_id and s.status<>'deleting';
 if not found then raise exception 'service not found';end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'service_edit',service_id);
end $$;
revoke all on function public.admin_update_service(uuid,jsonb) from public,anon;grant execute on function public.admin_update_service(uuid,jsonb) to authenticated;
-- Two-phase deletion: once marked deleting, no moderation can republish it while
-- Storage removal is in flight. Failed removals can be retried in the same state.
create function public.admin_prepare_service_delete(service_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501';end if;
 update public.home_services s set status='deleting',photo_uploading=false where s.id=service_id;
 if not found then raise exception 'service not found';end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'service_delete_prepare',service_id);
end $$;
revoke all on function public.admin_prepare_service_delete(uuid) from public,anon;grant execute on function public.admin_prepare_service_delete(uuid) to authenticated;
create function public.admin_delete_service(service_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 delete from public.home_services s where s.id=service_id and s.status='deleting' and not s.photo_uploading;
 if not found then raise exception 'prepare service before deletion'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'service_delete',service_id);
end $$;
revoke all on function public.admin_delete_service(uuid) from public,anon;grant execute on function public.admin_delete_service(uuid) to authenticated;
commit;
