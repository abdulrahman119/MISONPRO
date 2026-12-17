-- Proposed only, for isolated testing after admin_dashboard_setup.sql.
-- These are drafts only: they do NOT collect money, accept orders, reserve slots,
-- activate promotion, alter public ranking, or assert that payment occurred.
begin;
create table mison_private.featured_drafts (
 id uuid primary key default gen_random_uuid(),
 property_id uuid not null references public.properties(id) on delete cascade,
 planned_start timestamptz not null,
 planned_end timestamptz not null check(planned_end > planned_start),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
revoke all on mison_private.featured_drafts from public,anon,authenticated;
create function public.admin_create_featured_draft(property_id uuid,planned_start timestamptz,planned_end timestamptz) returns uuid
language plpgsql security definer set search_path='' as $$
declare draft_id uuid;
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if planned_start is null or planned_end is null or planned_end<=planned_start then raise exception 'invalid period'; end if;
 if not exists(select 1 from public.properties p where p.id=property_id) then raise exception 'listing not found'; end if;
 insert into mison_private.featured_drafts(property_id,planned_start,planned_end,created_by)
 values(property_id,planned_start,planned_end,(select auth.uid())) returning id into draft_id;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'featured_draft_created',draft_id);
 return draft_id;
end $$;
revoke all on function public.admin_create_featured_draft(uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.admin_create_featured_draft(uuid,timestamptz,timestamptz) to authenticated;
create function public.admin_featured_drafts()
returns table(id uuid,property_id uuid,title text,planned_start timestamptz,planned_end timestamptz,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 return query select d.id,p.id,p.title,d.planned_start,d.planned_end,d.created_at from mison_private.featured_drafts d
 join public.properties p on p.id=d.property_id order by d.created_at desc,d.id limit 100;
end $$;
revoke all on function public.admin_featured_drafts() from public,anon;
grant execute on function public.admin_featured_drafts() to authenticated;
commit;
