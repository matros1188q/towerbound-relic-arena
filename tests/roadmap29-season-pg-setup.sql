-- Disposable PostgreSQL fixture only. Never run against production.
\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
grant usage on schema auth to authenticated,anon;
grant execute on function auth.uid() to authenticated,anon;
create table public.player_saves(user_id uuid primary key references auth.users(id),save_data jsonb not null,revision bigint not null);
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into public.player_saves(user_id,save_data,revision) values
('00000000-0000-0000-0000-000000000001',jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"characters":[{"id":"a","classId":"assassin","name":"Same","progress":{"highestEver":60}},{"id":"b","classId":"bishop","name":"Same","progress":{"highestEver":100}}]}'::text)),11),
('00000000-0000-0000-0000-000000000002',jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"characters":[{"id":"c","classId":"duelist","name":"Same","progress":{"highestEver":100}}]}'::text)),12),
('00000000-0000-0000-0000-000000000003',jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"characters":[{"id":"d","classId":"shaman","name":"Fake","progress":{"highestEver":999999999}}]}'::text)),13);
revoke all on public.player_saves from public,anon,authenticated;
