-- MISONPRO ADMIN DASHBOARD: proposed SQL, NOT applied automatically.
-- Requires the existing property foundation and private photo migrations.
-- Review and test on a separate database before applying. Do not copy administrator
-- identities or credentials into client code. Existing owner features remain intact.
begin;

alter table public.properties drop constraint properties_status_check;
alter table public.properties add constraint properties_status_check
  check (status in ('pending','published','rejected','hidden','blocked'));
alter table public.properties add column moderation_reason text
  check (moderation_reason is null or char_length(moderation_reason) <= 1000);

create table mison_private.suspended_users (
 user_id uuid primary key references auth.users(id) on delete cascade,
 reason text check (reason is null or char_length(reason) <= 1000),
 created_at timestamptz not null default now(),
 created_by uuid references auth.users(id) on delete set null
);
create table mison_private.admin_audit (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null, target_id uuid not null, reason text,
 created_at timestamptz not null default now()
);
revoke all on mison_private.suspended_users, mison_private.admin_audit from public, anon, authenticated;

create function mison_private.active_user() returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and not exists (
   select 1 from mison_private.suspended_users where user_id=(select auth.uid())
 );
$$;
revoke all on function mison_private.active_user() from public, anon;
grant execute on function mison_private.active_user() to authenticated;

-- Restrictive policies combine with, rather than replace, the existing policies.
create policy properties_active_user on public.properties as restrictive for all to authenticated
 using ((select mison_private.active_user())) with check ((select mison_private.active_user()));
create policy favorites_active_user on public.property_favorites as restrictive for all to authenticated
 using ((select mison_private.active_user())) with check ((select mison_private.active_user()));
create policy property_photos_active_user on storage.objects as restrictive for all to authenticated
 using (bucket_id <> 'property-photos' or (select mison_private.active_user()))
 with check (bucket_id <> 'property-photos' or (select mison_private.active_user()));

create function public.admin_access() returns boolean language sql stable security definer set search_path='' as $$
 select mison_private.is_admin() and mison_private.active_user();
$$;
revoke all on function public.admin_access() from public, anon;
grant execute on function public.admin_access() to authenticated;

create function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 return jsonb_build_object('users',(select count(*) from auth.users),
  'active',(select count(*) from public.properties where status='published'),
  'pending',(select count(*) from public.properties where status='pending'),
  'suspended',(select count(*) from mison_private.suspended_users));
end $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

create function public.admin_users(search_text text default '', page_offset integer default 0)
returns table(id uuid, email text, display_name text, joined_at timestamptz, listings bigint, suspended boolean, is_admin boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if page_offset < 0 or char_length(search_text)>100 then raise exception 'invalid request'; end if;
 return query select u.id, u.email::text, coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',''),
  u.created_at, (select count(*) from public.properties p where p.owner_id=u.id),
  exists(select 1 from mison_private.suspended_users s where s.user_id=u.id),
  exists(select 1 from mison_private.administrators a where a.user_id=u.id)
 from auth.users u where coalesce(u.email,'') ilike '%'||replace(replace(replace(search_text,'\','\\'),'%','\%'),'_','\_')||'%' escape '\'
 order by u.created_at desc, u.id limit 50 offset page_offset;
end $$;
revoke all on function public.admin_users(text,integer) from public, anon;
grant execute on function public.admin_users(text,integer) to authenticated;

create function public.admin_set_suspension(target_user uuid, suspend boolean, reason text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if suspend is null or char_length(coalesce(reason,''))>1000 then raise exception 'invalid request'; end if;
 if not exists(select 1 from auth.users where id=target_user) then raise exception 'user not found'; end if;
 if exists(select 1 from mison_private.administrators where user_id=target_user) then raise exception 'cannot suspend an administrator'; end if;
 if suspend then
  insert into mison_private.suspended_users(user_id,reason,created_by) values(target_user,nullif(trim(reason),''),(select auth.uid()))
   on conflict(user_id) do update set reason=excluded.reason,created_by=excluded.created_by,created_at=now();
 else delete from mison_private.suspended_users where user_id=target_user; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id,reason) values((select auth.uid()),case when suspend then 'suspend' else 'unsuspend' end,target_user,nullif(trim(reason),''));
end $$;
revoke all on function public.admin_set_suspension(uuid,boolean,text) from public, anon;
grant execute on function public.admin_set_suspension(uuid,boolean,text) to authenticated;

create function public.admin_set_property_status(property_id uuid, decision text, reason text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if decision not in ('published','rejected','hidden','blocked','pending') or decision is null or char_length(coalesce(reason,''))>1000 then raise exception 'invalid request'; end if;
 update public.properties p set status=decision, moderation_reason=nullif(trim(reason),'')
 where p.id=property_id and (decision<>'published' or not p.photo_uploading);
 if not found then raise exception 'listing not found or upload incomplete'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id,reason) values((select auth.uid()),'property_'||decision,property_id,nullif(trim(reason),''));
end $$;
revoke all on function public.admin_set_property_status(uuid,text,text) from public, anon;
grant execute on function public.admin_set_property_status(uuid,text,text) to authenticated;

-- Existing review screen continues to work but also checks suspension and records audit.
create or replace function public.moderate_property(property_id uuid, decision text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if decision not in ('published','rejected') or decision is null then raise exception 'invalid decision'; end if;
 if not exists(select 1 from public.properties p where p.id=property_id and p.status='pending') then raise exception 'pending property not found'; end if;
 perform public.admin_set_property_status(property_id,decision,null);
end $$;

-- The owner-only finalization function bypasses RLS, so it also checks suspension.
create or replace function public.finish_property_photos(property_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 update public.properties set photo_uploading=false where id=property_id and owner_id=(select auth.uid()) and status='pending' and photo_uploading=true;
 if not found then raise exception 'upload not in progress'; end if;
end $$;

-- Admins can edit listing text through a narrow RPC, not broad UPDATE grants.
create function public.admin_update_property(property_id uuid, changes jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if jsonb_typeof(changes)<>'object' or changes - array['title','description','price_djf','city','district','neighbourhood','contact_phone'] <> '{}'::jsonb then raise exception 'invalid fields'; end if;
 update public.properties p set
  title=case when changes?'title' then changes->>'title' else p.title end,
  description=case when changes?'description' then changes->>'description' else p.description end,
  price_djf=case when changes?'price_djf' then (changes->>'price_djf')::bigint else p.price_djf end,
  city=case when changes?'city' then changes->>'city' else p.city end,
  district=case when changes?'district' then changes->>'district' else p.district end,
  neighbourhood=case when changes?'neighbourhood' then nullif(changes->>'neighbourhood','') else p.neighbourhood end,
  contact_phone=case when changes?'contact_phone' then changes->>'contact_phone' else p.contact_phone end
 where p.id=property_id;
 if not found then raise exception 'property not found'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'property_edit',property_id);
end $$;
revoke all on function public.admin_update_property(uuid,jsonb) from public, anon;
grant execute on function public.admin_update_property(uuid,jsonb) to authenticated;

-- Deletion succeeds only after objects have been removed via the Storage API.
create policy mison_photos_admin_delete on storage.objects for delete to authenticated using
 (bucket_id='property-photos' and (select public.admin_access()));
create function public.admin_delete_property(property_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 delete from public.properties p where p.id=property_id;
 if not found then raise exception 'property not found'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'property_delete',property_id);
end $$;
revoke all on function public.admin_delete_property(uuid) from public, anon;
grant execute on function public.admin_delete_property(uuid) to authenticated;
commit;
