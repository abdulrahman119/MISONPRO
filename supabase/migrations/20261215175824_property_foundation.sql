-- MISONPRO: initial property data foundation. No demo records or administrator are seeded.
-- This migration is not a complete application or a production launch.
create schema if not exists mison_private;
revoke all on schema mison_private from public, anon, authenticated;

create table mison_private.administrators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
revoke all on mison_private.administrators from public, anon, authenticated;

create function mison_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from mison_private.administrators where user_id = (select auth.uid())) $$;
revoke all on function mison_private.is_admin() from public;
grant usage on schema mison_private to authenticated;
grant execute on function mison_private.is_admin() to authenticated;

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 5 and 160),
  description text not null check (char_length(trim(description)) between 20 and 10000),
  property_type text not null check (property_type in ('apartment','house','villa','land','building','shop','office','warehouse')),
  transaction_type text not null check (transaction_type in ('sale','rent')),
  price_djf bigint not null check (price_djf > 0),
  city text not null check (char_length(trim(city)) between 1 and 100),
  district text not null check (char_length(trim(district)) between 1 and 100),
  neighbourhood text check (char_length(neighbourhood) <= 100),
  area_sqm numeric(12,2) check (area_sqm > 0),
  bedrooms integer check (bedrooms between 0 and 100),
  bathrooms integer check (bathrooms between 0 and 100),
  latitude numeric(9,6) check (latitude between -90 and 90),
  longitude numeric(9,6) check (longitude between -180 and 180),
  contact_phone text not null check (contact_phone ~ '^[+]?[0-9]{8,15}$'),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index properties_public_search_idx on public.properties (transaction_type, property_type, city, price_djf) where status = 'published';
create index properties_owner_idx on public.properties (owner_id, created_at desc);
alter table public.properties enable row level security;
revoke all on public.properties from public, anon, authenticated;
grant select on public.properties to anon, authenticated;
grant insert (title, description, property_type, transaction_type, price_djf, city, district, neighbourhood, area_sqm, bedrooms, bathrooms, latitude, longitude, contact_phone) on public.properties to authenticated;
grant update (title, description, property_type, transaction_type, price_djf, city, district, neighbourhood, area_sqm, bedrooms, bathrooms, latitude, longitude, contact_phone) on public.properties to authenticated;
grant delete on public.properties to authenticated;
create policy properties_public_read on public.properties for select to anon, authenticated using (status = 'published');
create policy properties_owner_read on public.properties for select to authenticated using (owner_id = (select auth.uid()) or (select mison_private.is_admin()));
create policy properties_owner_insert on public.properties for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'pending');
create policy properties_owner_update on public.properties for update to authenticated using (owner_id = (select auth.uid()) and status = 'pending') with check (owner_id = (select auth.uid()) and status = 'pending');
create policy properties_owner_delete on public.properties for delete to authenticated using (owner_id = (select auth.uid()));

create function mison_private.touch_property() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger properties_touch before update on public.properties for each row execute function mison_private.touch_property();

create table public.property_favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);
alter table public.property_favorites enable row level security;
revoke all on public.property_favorites from public, anon, authenticated;
grant select, delete on public.property_favorites to authenticated;
grant insert (property_id) on public.property_favorites to authenticated;
create policy favorites_read on public.property_favorites for select to authenticated using (user_id = (select auth.uid()));
create policy favorites_insert on public.property_favorites for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.properties where id = property_id and status = 'published'));
create policy favorites_delete on public.property_favorites for delete to authenticated using (user_id = (select auth.uid()));

create function public.moderate_property(property_id uuid, decision text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not mison_private.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;
  if decision not in ('published','rejected') or decision is null then raise exception 'invalid decision'; end if;
  update public.properties set status = decision where id = property_id and status = 'pending';
  if not found then raise exception 'pending property not found'; end if;
end $$;
revoke all on function public.moderate_property(uuid, text) from public, anon;
grant execute on function public.moderate_property(uuid, text) to authenticated;
