-- Reference copy: applied as migration 20261219144521. Do not run again on that project.
-- This is a per-session quota, not an IP limit. CAPTCHA and provider rate limits are also required.
-- No public access to the ledger; deleting a property must not reset the quota.
create table mison_private.guest_property_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  submitted_at timestamptz not null default now()
);
create index guest_property_submissions_quota_idx
  on mison_private.guest_property_submissions (user_id, submitted_at);
revoke all on mison_private.guest_property_submissions from public, anon, authenticated;
revoke all on sequence mison_private.guest_property_submissions_id_seq from public, anon, authenticated;

create function mison_private.limit_guest_property_submissions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    if caller is null or new.owner_id is distinct from caller then
      raise exception 'guest owner mismatch' using errcode = '42501';
    end if;
    -- Serializes concurrent submissions for a single anonymous identity.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(caller::text, 0));
    if (select count(*) from mison_private.guest_property_submissions
        where user_id=caller and submitted_at > now() - interval '24 hours') >= 3 then
      raise exception 'guest submission limit reached' using errcode = 'P0001';
    end if;
    insert into mison_private.guest_property_submissions(user_id) values (caller);
  end if;
  return new;
end $$;
revoke all on function mison_private.limit_guest_property_submissions() from public, anon, authenticated;
create trigger limit_guest_property_submissions before insert on public.properties
for each row execute function mison_private.limit_guest_property_submissions();
