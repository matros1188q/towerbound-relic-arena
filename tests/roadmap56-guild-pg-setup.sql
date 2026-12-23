-- disposable fixture only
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
create table public.tb_guilds(id uuid primary key);
create table public.tb_guild_members(id bigint generated always as identity primary key,guild_id uuid not null references public.tb_guilds(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,joined_at timestamptz not null default now(),left_at timestamptz);
create unique index tb_guild_one_active_membership on public.tb_guild_members(user_id) where left_at is null;
create table public.player_saves(user_id uuid primary key references auth.users(id),save_data jsonb not null,revision bigint not null);
revoke all on public.player_saves,public.tb_guild_members from public,anon,authenticated;
insert into auth.users values ('56000000-0000-0000-0000-000000000001'),('56000000-0000-0000-0000-000000000002'),('56000000-0000-0000-0000-000000000003');
insert into public.tb_guilds values ('56000000-0000-0000-0000-000000000010'),('56000000-0000-0000-0000-000000000020');
insert into public.tb_guild_members(guild_id,user_id,joined_at) values
 ('56000000-0000-0000-0000-000000000010','56000000-0000-0000-0000-000000000001','2026-01-01 00:00:00+00'),
 ('56000000-0000-0000-0000-000000000010','56000000-0000-0000-0000-000000000002','2026-01-01 00:00:00+00'),
 ('56000000-0000-0000-0000-000000000020','56000000-0000-0000-0000-000000000003','2026-01-01 00:00:00+00');
insert into public.player_saves values
 ('56000000-0000-0000-0000-000000000001',jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"activeCharacterId":"hero-a","characters":[{"id":"hero-a","classId":"assassin","guildTaskV1":100,"bag":[{"id":"private-item"}]},{"id":"hero-alt","classId":"bishop","guildTaskV1":200}]}'::text)),11),
 ('56000000-0000-0000-0000-000000000002',jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"activeCharacterId":"hero-b","characters":[{"id":"hero-b","classId":"dragonkin"}]}'::text)),21),
 ('56000000-0000-0000-0000-000000000003',jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"activeCharacterId":"hero-c","characters":[{"id":"hero-c","classId":"shaman","guildTaskV1":"99999"}]}'::text)),1);
