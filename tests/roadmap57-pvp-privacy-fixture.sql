\set ON_ERROR_STOP on
-- Run ONLY against a newly created disposable database named tb57_fixture...
-- Example:
-- createdb tb57_fixture_ci
-- psql -X -v ON_ERROR_STOP=1 -d tb57_fixture_ci \
--   -v legacy_migration='supabase/migrations/202611090002_online_leaderboard_ghosts.sql' \
--   -v privacy_migration='path/to/pvp_ghost_privacy_migration.sql' \
--   -f pvp_ghost_privacy_fixture.sql
-- No DROP TABLE/DELETE/UPDATE to existing data: the guard rejects all preexisting tables.
do $$
begin
 if current_database() !~ '^tb57_fixture([_a-z0-9]*)$' then
  raise exception 'REFUSING non-disposable database: %',current_database();
 end if;
 if to_regclass('public.pvp_ghosts') is not null or to_regclass('public.player_saves') is not null or to_regclass('auth.users') is not null then
  raise exception 'REFUSING database with existing application/auth tables';
 end if;
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;

create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable security invoker
as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth,public to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
insert into auth.users values
 ('00000000-0000-0000-0000-000000000057'),
 ('00000000-0000-0000-0000-000000000058'),
 ('00000000-0000-0000-0000-000000000059');

-- The exact shipped initial schema, not a simplified replacement.
\i :legacy_migration
insert into public.pvp_ghosts(user_id,nickname,class,level,battle_power,max_stage,max_hp,attack,defense,build,updated_at,expires_at)
values
 ('00000000-0000-0000-0000-000000000057','A','assassin',20,1000,30,999,41,20,'{"gear":[{"id":"private-item-a"}],"talents":{"private-talent-a":2}}',now(),now()+interval '6 days'),
 ('00000000-0000-0000-0000-000000000058','B','bishop',20,1000,30,999,41,20,'{"gear":[{"id":"private-item-b"}],"talents":{"private-talent-b":2}}',now(),now()+interval '6 days');
insert into public.pvp_ratings(user_id,rating,points,wins,losses)
 values ('00000000-0000-0000-0000-000000000057',1234,123,7,3);

-- RED: prove the historical policy exposed raw opponent data.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000058',false);
do $$
begin
 if not exists(select 1 from public.pvp_ghosts where user_id='00000000-0000-0000-0000-000000000057' and build ? 'gear') then
  raise exception 'baseline fixture did not reproduce raw opponent access';
 end if;
end $$;
reset role;
\echo 'RED reproduced: legacy raw opponent accessible before privacy policy'

-- Apply exact draft in this disposable database only.
\i :privacy_migration

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000058',false);
do $$
begin
 if exists(select 1 from public.pvp_ghosts where user_id='00000000-0000-0000-0000-000000000057') then raise exception 'legacy raw peer row leaked'; end if;
 if not exists(select 1 from public.pvp_ghosts where user_id='00000000-0000-0000-0000-000000000058' and build->'gear'->0->>'id'='private-item-b') then raise exception 'owner legacy row must remain readable/unchanged'; end if;
 begin
  update public.pvp_ghosts set build='{"gear":[{"id":"new-leak"}]}' where user_id='00000000-0000-0000-0000-000000000058';
  raise exception 'old client raw republish should be refused';
 exception when insufficient_privilege or check_violation then null;
 end;
end $$;
reset role;

-- Owner opts in with the exact canonical client shape through actual upsert.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000057',false);
insert into public.pvp_ghosts(user_id,nickname,class,level,battle_power,max_stage,max_hp,attack,defense,build,updated_at,expires_at)
values ('00000000-0000-0000-0000-000000000057','A','assassin',20,1000,30,999,41,20,'{"version":1,"visibility":"public","branch":"poison","deckScore":34.5,"skillScore":20}',now(),now()+interval '7 days')
on conflict(user_id) do update set
 nickname=excluded.nickname,class=excluded.class,level=excluded.level,battle_power=excluded.battle_power,max_stage=excluded.max_stage,max_hp=excluded.max_hp,attack=excluded.attack,defense=excluded.defense,build=excluded.build,updated_at=excluded.updated_at,expires_at=excluded.expires_at;
do $$
declare bad jsonb; n integer;
begin
 if not exists(select 1 from public.pvp_ghosts where user_id=auth.uid() and build->>'visibility'='public' and expires_at>now() and not(build ? 'gear')) then raise exception 'owner canonical publish failed'; end if;
 if exists(select 1 from public.pvp_ghosts where user_id='00000000-0000-0000-0000-000000000058') then raise exception 'legacy B still exposed to A'; end if;
 for bad in select payload from (values
  ('{"version":1,"visibility":"public","branch":null,"deckScore":10,"skillScore":2,"gear":[]}'::jsonb),
  ('{"version":1,"visibility":"public","branch":null,"deckScore":10001,"skillScore":2}'::jsonb),
  ('{"version":1,"visibility":"public","branch":null,"deckScore":1,"skillScore":1001}'::jsonb),
  ('{"version":1,"visibility":"public","branch":"not-a-branch","deckScore":1,"skillScore":2}'::jsonb),
  ('{"version":1,"visibility":"public","branch":null,"deckScore":"10","skillScore":2}'::jsonb),
  ('{"version":2,"visibility":"public","branch":null,"deckScore":1,"skillScore":2}'::jsonb),
  ('{"version":1,"visibility":"friends","branch":null,"deckScore":1,"skillScore":2}'::jsonb),
  ('{"version":1,"visibility":"public","branch":null,"deckScore":1}'::jsonb)
 ) as x(payload) loop
  begin
   update public.pvp_ghosts set build=bad where user_id=auth.uid();
   raise exception 'invalid canonical payload accepted: %',bad;
  exception when insufficient_privilege or check_violation then null;
  end;
 end loop;
 begin
  update public.pvp_ghosts set expires_at=now()+interval '8 days' where user_id=auth.uid();
  raise exception 'overlong public expiry accepted';
 exception when insufficient_privilege or check_violation then null;
 end;
 begin
  update public.pvp_ghosts set expires_at=now()-interval '1 second' where user_id=auth.uid();
  raise exception 'expired public write accepted';
 exception when insufficient_privilege or check_violation then null;
 end;
 begin
  insert into public.pvp_ghosts(user_id,nickname,class,build,expires_at)
   values ('00000000-0000-0000-0000-000000000059','spoof','assassin','{"version":1,"visibility":"public","branch":null,"deckScore":1,"skillScore":2}',now()+interval '1 day');
  raise exception 'spoofed insertion accepted';
 exception when insufficient_privilege or check_violation then null;
 end;
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000058',false);
do $$
declare n integer;
begin
 if not exists(select 1 from public.pvp_ghosts where user_id='00000000-0000-0000-0000-000000000057' and build->>'visibility'='public' and (build->>'deckScore')::numeric=34.5) then raise exception 'consenting canonical peer not discoverable'; end if;
 update public.pvp_ghosts set nickname='spoofed' where user_id='00000000-0000-0000-0000-000000000057';
 get diagnostics n = row_count;
 if n<>0 then raise exception 'spoofed peer update accepted'; end if;
 begin
  update public.pvp_ratings set points=9999 where user_id='00000000-0000-0000-0000-000000000057';
  raise exception 'authenticated trusted rating write accepted';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;

-- Owner explicitly withdraws. User's other fields and old trusted rating stay intact.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000057',false);
update public.pvp_ghosts set build='{"version":1,"visibility":"hidden","branch":null,"deckScore":0,"skillScore":0}',updated_at=now(),expires_at=now() where user_id=auth.uid();
do $$
begin
 if not exists(select 1 from public.pvp_ghosts where user_id=auth.uid() and build->>'visibility'='hidden' and expires_at<=now() and nickname='A' and level=20) then raise exception 'owner withdrawal not verified'; end if;
end $$;
reset role;

-- Historical expired canonical row inserted by fixture admin to prove read expiry;
-- no application/user row is touched outside the disposable fixture.
insert into public.pvp_ghosts(user_id,nickname,class,build,updated_at,expires_at)
 values ('00000000-0000-0000-0000-000000000059','C','shaman','{"version":1,"visibility":"public","branch":"nature","deckScore":5,"skillScore":2}',now()-interval '8 days',now()-interval '1 day');

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000058',false);
do $$
begin
 if exists(select 1 from public.pvp_ghosts where user_id in ('00000000-0000-0000-0000-000000000057','00000000-0000-0000-0000-000000000059')) then raise exception 'hidden/expired peer exposed'; end if;
 if not exists(select 1 from public.pvp_ghosts where user_id=auth.uid() and build->'gear'->0->>'id'='private-item-b') then raise exception 'legacy row mutated'; end if;
end $$;
reset role;
set role anon;
do $$
begin
 begin
  perform count(*) from public.pvp_ghosts;
  raise exception 'anon reads ghost rows';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;

do $$
begin
 if not exists(select 1 from public.pvp_ratings where user_id='00000000-0000-0000-0000-000000000057' and rating=1234 and points=123 and wins=7 and losses=3) then raise exception 'existing trusted rating changed'; end if;
 if (select count(*) from public.pvp_ghosts)<>3 then raise exception 'existing ghost rows deleted'; end if;
end $$;
\echo 'GREEN: canonical opt-in, legacy isolation, owner publish/withdraw, expiry/payload validation, anti-spoof, anonymous deny, ratings preserved'
