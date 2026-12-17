-- Minimal access check for the existing property review interface.
-- No additional administrator is granted by this migration.
create function public.property_review_admin_access() returns boolean
language sql stable security definer set search_path='' as $$
  select mison_private.is_admin();
$$;
revoke all on function public.property_review_admin_access() from public, anon;
grant execute on function public.property_review_admin_access() to authenticated;
