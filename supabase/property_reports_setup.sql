-- Proposed only; apply to an isolated Supabase test project after admin_dashboard_setup.sql.
-- Never expose the private table or grant a service-role key to a browser.
begin;
create table mison_private.property_reports (
 id uuid primary key default gen_random_uuid(),
 property_id uuid not null references public.properties(id) on delete cascade,
 reporter_id uuid references auth.users(id) on delete set null,
 reason text not null check(reason in ('misleading','fraud','inappropriate','other')),
 created_at timestamptz not null default now(),
 resolved_at timestamptz,
 resolved_by uuid references auth.users(id) on delete set null,
 unique(property_id,reporter_id)
);
create index property_reports_created_idx on mison_private.property_reports(created_at desc);
create index property_reports_reporter_idx on mison_private.property_reports(reporter_id,created_at desc);
revoke all on mison_private.property_reports from public,anon,authenticated;

create function public.report_property(property_id uuid, reason text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=(select auth.uid());
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 if reason is null or reason not in ('misleading','fraud','inappropriate','other') then raise exception 'invalid reason'; end if;
 -- Serialize a user's requests so concurrent requests cannot bypass the daily limit.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,0));
 if (select count(*) from mison_private.property_reports r where r.reporter_id=actor and r.created_at > now()-interval '1 day') >= 10 then
  raise exception 'daily report limit reached';
 end if;
 if not exists(select 1 from public.properties p where p.id=property_id and p.status='published' and p.owner_id<>actor) then
  raise exception 'listing unavailable';
 end if;
 insert into mison_private.property_reports(property_id,reporter_id,reason) values(property_id,actor,reason);
end $$;
revoke all on function public.report_property(uuid,text) from public,anon;
grant execute on function public.report_property(uuid,text) to authenticated;

create function public.admin_property_reports(page_offset integer default 0)
returns table(id uuid,property_id uuid,title text,reason text,created_at timestamptz,resolved_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 if page_offset is null or page_offset<0 or page_offset>1000000 then raise exception 'invalid offset'; end if;
 return query select r.id,p.id,p.title,r.reason,r.created_at,r.resolved_at
 from mison_private.property_reports r join public.properties p on p.id=r.property_id
 order by r.resolved_at nulls first,r.created_at desc,r.id limit 50 offset page_offset;
end $$;
revoke all on function public.admin_property_reports(integer) from public,anon;
grant execute on function public.admin_property_reports(integer) to authenticated;

create function public.admin_resolve_property_report(report_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.admin_access() then raise exception 'not authorized' using errcode='42501'; end if;
 update mison_private.property_reports r set resolved_at=now(),resolved_by=(select auth.uid()) where r.id=report_id and r.resolved_at is null;
 if not found then raise exception 'report missing or already resolved'; end if;
 insert into mison_private.admin_audit(actor_id,action,target_id) values((select auth.uid()),'report_resolved',report_id);
end $$;
revoke all on function public.admin_resolve_property_report(uuid) from public,anon;
grant execute on function public.admin_resolve_property_report(uuid) to authenticated;
commit;
