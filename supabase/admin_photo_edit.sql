-- Proposed follow-up to admin_dashboard_setup.sql. Do not apply to production
-- until the complete rollout is reviewed and tested against Supabase APIs.
begin;
create table mison_private.admin_photo_edits (
 property_id uuid primary key references public.properties(id) on delete cascade,
 admin_id uuid not null,
 started_at timestamptz not null default now()
);
revoke all on mison_private.admin_photo_edits from public,anon,authenticated;

-- Serialize with the property row, ensuring owners cannot upload during an admin edit.
create or replace function mison_private.can_upload_property_photo(object_name text)
returns boolean language plpgsql volatile security definer set search_path='' as $$
declare property_owner uuid; property_status text; uploading boolean; property_uuid uuid;
begin
 if object_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-8]$' then return false; end if;
 select p.id,p.owner_id,p.status,p.photo_uploading into property_uuid,property_owner,property_status,uploading
  from public.properties p where p.id::text=split_part(object_name,'/',1) for update;
 return coalesce(property_owner=(select auth.uid()) and property_status='pending' and uploading
  and not exists(select 1 from mison_private.admin_photo_edits e where e.property_id=property_uuid),false);
end $$;
create or replace function public.finish_property_photos(property_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 perform 1 from public.properties p where p.id=property_id for update;
 if exists(select 1 from mison_private.admin_photo_edits e where e.property_id=finish_property_photos.property_id) then raise exception 'administrator edit in progress'; end if;
 update public.properties p set photo_uploading=false where p.id=property_id and p.owner_id=(select auth.uid()) and p.status='pending' and p.photo_uploading=true
  and not exists(select 1 from mison_private.admin_photo_edits e where e.property_id=p.id);
 if not found then raise exception 'upload not in progress'; end if;
end $$;
create function public.admin_begin_photo_edit(property_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare uploading boolean; editing_admin uuid;
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 select p.photo_uploading into uploading from public.properties p where p.id=property_id for update;
 if not found then raise exception 'listing not found'; end if;
 select e.admin_id into editing_admin from mison_private.admin_photo_edits e where e.property_id=admin_begin_photo_edit.property_id;
 if uploading and editing_admin is distinct from (select auth.uid()) then raise exception 'upload or another administrator edit in progress'; end if;
 insert into mison_private.admin_photo_edits(property_id,admin_id) values(property_id,(select auth.uid())) on conflict do nothing;
 update public.properties p set photo_uploading=true,status=case when status='published' then 'pending' else status end where p.id=property_id;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'photo_edit_start',property_id);
end $$;
revoke all on function public.admin_begin_photo_edit(uuid) from public,anon;
grant execute on function public.admin_begin_photo_edit(uuid) to authenticated;
create function public.admin_finish_photo_edit(property_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 perform 1 from public.properties p where p.id=property_id for update;
 if not exists(select 1 from mison_private.admin_photo_edits e where e.property_id=admin_finish_photo_edit.property_id and e.admin_id=(select auth.uid())) then raise exception 'not your photo edit'; end if;
 delete from mison_private.admin_photo_edits e where e.property_id=admin_finish_photo_edit.property_id;
 update public.properties p set photo_uploading=false where p.id=property_id;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'photo_edit_finish',property_id);
end $$;
revoke all on function public.admin_finish_photo_edit(uuid) from public,anon;
grant execute on function public.admin_finish_photo_edit(uuid) to authenticated;
create function mison_private.can_admin_upload_photo(object_name text) returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare property_uuid uuid; uploading boolean; listing_status text;
begin
 if not public.admin_access() or object_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-8]$' then return false; end if;
 select p.id,p.photo_uploading,p.status into property_uuid,uploading,listing_status from public.properties p where p.id::text=split_part(object_name,'/',1) for update;
 return coalesce(uploading and listing_status<>'published' and exists(select 1 from mison_private.admin_photo_edits e where e.property_id=property_uuid and e.admin_id=(select auth.uid())),false);
end $$;
revoke all on function mison_private.can_admin_upload_photo(text) from public,anon;
grant execute on function mison_private.can_admin_upload_photo(text) to authenticated;
create policy mison_photos_admin_insert on storage.objects for insert to authenticated
 with check (bucket_id='property-photos' and mison_private.can_admin_upload_photo(name));

-- Owners cannot remove files while an administrator is editing that gallery.
create function mison_private.can_owner_delete_photo(object_name text) returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare property_uuid uuid; property_owner uuid;
begin
 select p.id,p.owner_id into property_uuid,property_owner from public.properties p where p.id::text=split_part(object_name,'/',1) for update;
 return coalesce(property_owner=(select auth.uid()) and not exists(select 1 from mison_private.admin_photo_edits e where e.property_id=property_uuid),false);
end $$;
revoke all on function mison_private.can_owner_delete_photo(text) from public,anon;
grant execute on function mison_private.can_owner_delete_photo(text) to authenticated;
drop policy mison_photos_owner_delete on storage.objects;
create policy mison_photos_owner_delete on storage.objects for delete to authenticated
 using (bucket_id='property-photos' and mison_private.can_owner_delete_photo(name));
-- Even another administrator must not remove objects from an active edit.
-- Take the same row lock used by begin/finish so the policy cannot race either.
create function mison_private.photo_delete_not_other_edit(object_name text) returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare property_uuid uuid;
begin
 select p.id into property_uuid from public.properties p where p.id::text=split_part(object_name,'/',1) for update;
 return not exists(select 1 from mison_private.admin_photo_edits e where e.property_id=property_uuid
  and not (e.admin_id=(select auth.uid()) and public.admin_access()));
end $$;
revoke all on function mison_private.photo_delete_not_other_edit(text) from public,anon;
grant execute on function mison_private.photo_delete_not_other_edit(text) to authenticated;
create policy property_photo_no_delete_during_other_admin_edit on storage.objects as restrictive for delete to authenticated
 using (bucket_id <> 'property-photos' or mison_private.photo_delete_not_other_edit(name));

-- The SECURITY DEFINER deletion RPC bypasses RLS, so protect it separately.
create or replace function public.admin_delete_property(property_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 perform 1 from public.properties p where p.id=property_id for update;
 if exists(select 1 from mison_private.admin_photo_edits e where e.property_id=admin_delete_property.property_id) then
  raise exception 'administrator photo edit in progress';
 end if;
 delete from public.properties p where p.id=property_id;
 if not found then raise exception 'property not found'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'property_delete',property_id);
end $$;

-- Prevent owner deletion from racing an active admin gallery edit.
create function mison_private.property_not_under_admin_photo_edit(property_id uuid) returns boolean
language plpgsql volatile security definer set search_path='' as $$
begin
 perform 1 from public.properties p where p.id=property_id for update;
 return not exists(select 1 from mison_private.admin_photo_edits e where e.property_id=property_not_under_admin_photo_edit.property_id);
end $$;
revoke all on function mison_private.property_not_under_admin_photo_edit(uuid) from public,anon;
grant execute on function mison_private.property_not_under_admin_photo_edit(uuid) to authenticated;
create policy property_owner_no_delete_during_photo_edit on public.properties as restrictive for delete to authenticated
 using (mison_private.property_not_under_admin_photo_edit(id));
commit;
