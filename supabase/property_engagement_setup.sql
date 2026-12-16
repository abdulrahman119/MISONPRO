-- Proposed only. Apply to an isolated test project after admin_dashboard_setup.sql.
-- Counts are approximate: only signed-in users; one event per user/listing/day/type.
-- A trusted, scheduled retention job MUST prune rows older than 30 days before enabling.
begin;
create table mison_private.property_engagement (
 property_id uuid not null references public.properties(id) on delete cascade,
 actor_id uuid not null references auth.users(id) on delete cascade,
 event_day date not null,
 event_type text not null check(event_type in ('view','contact')),
 primary key(property_id,actor_id,event_day,event_type)
);
create index property_engagement_actor_day_idx on mison_private.property_engagement(actor_id,event_day);
create index property_engagement_retention_idx on mison_private.property_engagement(event_day);
revoke all on mison_private.property_engagement from public,anon,authenticated;

create function public.record_property_engagement(property_id uuid, event_type text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=(select auth.uid()); today date:=timezone('UTC',now())::date;
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 if event_type is null or event_type not in ('view','contact') then raise exception 'invalid event'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,1));
 if not exists(select 1 from public.properties p where p.id=property_id and p.status='published' and p.owner_id<>actor) then return; end if;
 if (select count(*) from mison_private.property_engagement e where e.actor_id=actor and e.event_day=today)>=200 then return; end if;
 insert into mison_private.property_engagement(property_id,actor_id,event_day,event_type) values(property_id,actor,today,event_type) on conflict do nothing;
end $$;
revoke all on function public.record_property_engagement(uuid,text) from public,anon;
grant execute on function public.record_property_engagement(uuid,text) to authenticated;

create function public.my_property_engagement()
returns table(property_id uuid,views bigint,contacts bigint)
language plpgsql stable security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 return query select p.id,count(e.*) filter(where e.event_type='view'),count(e.*) filter(where e.event_type='contact')
 from public.properties p left join mison_private.property_engagement e on e.property_id=p.id and e.event_day >= timezone('UTC',now())::date-29
 where p.owner_id=(select auth.uid()) group by p.id order by p.created_at desc,p.id limit 100;
end $$;
revoke all on function public.my_property_engagement() from public,anon;
grant execute on function public.my_property_engagement() to authenticated;
commit;
