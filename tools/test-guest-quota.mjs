// Isolated PostgreSQL-compatible model, not a Supabase integration test.
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
try {
 await db.exec(`create role anon; create role authenticated; create schema auth; create schema mison_private;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 create table public.properties(id uuid primary key default gen_random_uuid(),owner_id uuid not null default auth.uid(),status text default 'pending');
 alter table public.properties enable row level security;
 grant usage on schema auth to authenticated;grant execute on function auth.uid(),auth.jwt() to authenticated;
 grant select,insert,delete on public.properties to authenticated;
 create policy owner_insert on public.properties for insert to authenticated with check(owner_id=auth.uid() and status='pending');
 create policy owner_read on public.properties for select to authenticated using(owner_id=auth.uid());
 create policy owner_delete on public.properties for delete to authenticated using(owner_id=auth.uid());`);
 await db.exec(await fs.readFile('supabase/guest_posting_safeguards.sql','utf8'));
 await db.exec(`select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);select set_config('request.jwt.claims','{"is_anonymous":true}',false);set role authenticated;
 insert into public.properties default values;insert into public.properties default values;insert into public.properties default values;
 delete from public.properties;`);
 await assert.rejects(db.exec('insert into public.properties default values'),/guest submission limit reached/,'deleting an ad does not reset the quota');
 await assert.rejects(db.exec("insert into public.properties(owner_id) values ('22222222-2222-4222-8222-222222222222')"),/guest owner mismatch/);
 await assert.rejects(db.exec('select * from mison_private.guest_property_submissions'),/permission denied/);
 await db.exec(`select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);insert into public.properties default values;
 select set_config('request.jwt.claims','{"is_anonymous":false}',false);
 insert into public.properties default values;insert into public.properties default values;insert into public.properties default values;insert into public.properties default values;`);
 console.log('Guest quota tests passed (isolated database model; not Supabase integration).');
} finally {await db.close();}
