-- The bucket is managed via the Supabase Storage API / Dashboard, not SQL.
-- This rollout deliberately keeps every image private; no public read policy exists.
do $$ begin
  if not exists (select 1 from storage.buckets where id='property-photos' and public=false and file_size_limit > 0 and file_size_limit <= 5242880 and allowed_mime_types @> array['image/jpeg','image/png','image/webp']::text[] and allowed_mime_types <@ array['image/jpeg','image/png','image/webp']::text[]) then raise exception 'property-photos must be private with the approved MIME types and size limit'; end if;
end $$;
create policy mison_photos_owner_admin_read on storage.objects for select to authenticated using (bucket_id = 'property-photos' and exists (select 1 from public.properties p where p.id::text = split_part(name,'/',1) and (p.owner_id = (select auth.uid()) or (select mison_private.is_admin()))));
create policy mison_photos_owner_insert on storage.objects for insert to authenticated with check (bucket_id = 'property-photos' and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[1-8]$' and exists (select 1 from public.properties p where p.id::text = split_part(name,'/',1) and p.owner_id = (select auth.uid()) and p.status = 'pending'));
create policy mison_photos_owner_delete on storage.objects for delete to authenticated using (bucket_id = 'property-photos' and exists (select 1 from public.properties p where p.id::text = split_part(name,'/',1) and p.owner_id = (select auth.uid())));
