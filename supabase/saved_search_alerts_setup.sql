-- Proposed only. Apply to an isolated Supabase project after admin_dashboard_setup.sql.
-- Alerts are generated on demand inside the site; no email or push service is involved.
begin;
create table mison_private.saved_property_searches (
 user_id uuid primary key references auth.users(id) on delete cascade,
 transaction_type text check(transaction_type in ('sale','rent')),
 property_type text check(property_type in ('apartment','house','villa','land','building','shop','office','warehouse')),
 city text check(city is null or char_length(city) between 1 and 100),
 max_price bigint check(max_price is null or max_price between 1 and 9000000000000000),
 saved_at timestamptz not null default now()
);
create table mison_private.property_publications (
 property_id uuid primary key references public.properties(id) on delete cascade,
 published_at timestamptz not null default now()
);
create index property_publications_time_idx on mison_private.property_publications(published_at desc);
revoke all on mison_private.saved_property_searches,mison_private.property_publications from public,anon,authenticated;

create function mison_private.record_property_publication() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and (tg_op='INSERT' or old.status is distinct from new.status) then
  insert into mison_private.property_publications(property_id,published_at) values(new.id,clock_timestamp())
  on conflict(property_id) do update set published_at=excluded.published_at;
 end if;
 return new;
end $$;
revoke all on function mison_private.record_property_publication() from public,anon,authenticated;
create trigger property_publication_alert after insert or update of status on public.properties
 for each row execute function mison_private.record_property_publication();

create function public.save_property_search(deal text,kind text,city_name text,price_limit bigint) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 deal:=nullif(trim(deal),'');kind:=nullif(trim(kind),'');city_name:=nullif(trim(city_name),'');
 if (deal is not null and deal not in ('sale','rent')) or (kind is not null and kind not in ('apartment','house','villa','land','building','shop','office','warehouse')) or char_length(city_name)>100 or (price_limit is not null and (price_limit<1 or price_limit>9000000000000000)) then raise exception 'invalid search'; end if;
 insert into mison_private.saved_property_searches(user_id,transaction_type,property_type,city,max_price,saved_at)
 values((select auth.uid()),deal,kind,city_name,price_limit,clock_timestamp())
 on conflict(user_id) do update set transaction_type=excluded.transaction_type,property_type=excluded.property_type,city=excluded.city,max_price=excluded.max_price,saved_at=excluded.saved_at;
end $$;
revoke all on function public.save_property_search(text,text,text,bigint) from public,anon;
grant execute on function public.save_property_search(text,text,text,bigint) to authenticated;

create function public.remove_property_search() returns void language plpgsql security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 delete from mison_private.saved_property_searches s where s.user_id=(select auth.uid());
end $$;
revoke all on function public.remove_property_search() from public,anon;
grant execute on function public.remove_property_search() to authenticated;

create function public.saved_property_alerts()
returns table(id uuid,title text,property_type text,transaction_type text,price_djf bigint,city text,district text,published_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not mison_private.active_user() then raise exception 'not authorized' using errcode='42501'; end if;
 return query select p.id,p.title,p.property_type,p.transaction_type,p.price_djf,p.city,p.district,pub.published_at
 from mison_private.saved_property_searches s
 join mison_private.property_publications pub on pub.published_at>s.saved_at
 join public.properties p on p.id=pub.property_id and p.status='published' and p.owner_id<>s.user_id
 where s.user_id=(select auth.uid())
 and (s.transaction_type is null or p.transaction_type=s.transaction_type)
 and (s.property_type is null or p.property_type=s.property_type)
 and (s.city is null or lower(p.city)=lower(s.city))
 and (s.max_price is null or p.price_djf<=s.max_price)
 order by pub.published_at desc,p.id limit 50;
end $$;
revoke all on function public.saved_property_alerts() from public,anon;
grant execute on function public.saved_property_alerts() to authenticated;
commit;
