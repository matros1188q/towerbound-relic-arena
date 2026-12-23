-- Weekly voluntary class missions, verified against the player's received cloud snapshot.
-- No wallet, reward, raid, guild-membership or existing save mutations.
create table public.tb_guild_class_tasks (
 week_start date not null,
 user_id uuid not null references auth.users(id) on delete cascade,
 guild_id uuid not null,
 membership_id bigint not null,
 hero_id text not null check(char_length(hero_id) between 1 and 128),
 class_id text not null check(class_id in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')),
 baseline integer not null check(baseline between 0 and 1000000000),
 target integer not null check(target=case class_id when 'assassin' then 12 when 'bishop' then 3 when 'dragonkin' then 1 when 'destroyer' then 2 when 'elemental' then 10 when 'duelist' then 3 when 'shaman' then 3 end),
 baseline_revision bigint not null check(baseline_revision>0),
 enrolled_at timestamptz not null default now(),
 completed_at timestamptz,
 completed_revision bigint check(completed_revision>baseline_revision),
 check((completed_at is null)=(completed_revision is null)),
 primary key(week_start,user_id)
);
-- Deliberately keep the once/week receipt even if the guild is dissolved:
-- guild deletion must not reopen an account's weekly enrollment.
create index tb_guild_class_tasks_board_idx on public.tb_guild_class_tasks(guild_id,week_start,class_id) where completed_at is not null;
alter table public.tb_guild_class_tasks enable row level security;
revoke all on public.tb_guild_class_tasks from public,anon,authenticated;

-- Internal helper; no direct client permission and no caller-selected user authority.
-- Returns only typed fields to the calling function, never the private save itself.
create or replace function public.tb_guild_class_task_hero(p_owner uuid)
returns table(hero_id text,class_id text,metric integer,revision bigint)
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); saved jsonb; game jsonb; rev bigint; selected_id text; hero jsonb; matches integer;
begin
 if uid is null or uid is distinct from p_owner then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 select p.save_data,p.revision into saved,rev from public.player_saves p where p.user_id=uid;
 if not found or rev is null or rev<1 then raise exception 'SAVE_NOT_FOUND' using errcode='22023'; end if;
 begin game:=nullif(saved#>>'{keys,tb-rpg-v2}','')::jsonb;
 exception when invalid_text_representation then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023'; end;
 if jsonb_typeof(game->'characters') is distinct from 'array' or jsonb_typeof(game->'activeCharacterId') is distinct from 'string' then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023'; end if;
 if jsonb_array_length(game->'characters')>7 then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023'; end if;
 selected_id:=game->>'activeCharacterId';
 if char_length(selected_id) not between 1 and 128 then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023'; end if;
 select count(*) into matches from jsonb_array_elements(game->'characters') x(c) where x.c->>'id'=selected_id;
 if matches<>1 then raise exception 'NO_ELIGIBLE_HERO' using errcode='22023'; end if;
 select x.c into hero from jsonb_array_elements(game->'characters') x(c) where x.c->>'id'=selected_id;
 if jsonb_typeof(hero->'id') is distinct from 'string' or jsonb_typeof(hero->'classId') is distinct from 'string' or hero->>'classId' not in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman') then raise exception 'NO_ELIGIBLE_HERO' using errcode='22023'; end if;
 if not (hero ? 'guildTaskV1') then metric:=0;
 elsif jsonb_typeof(hero->'guildTaskV1')='number' and (hero->>'guildTaskV1')~'^[0-9]{1,10}$' then
  if (hero->>'guildTaskV1')::bigint>1000000000 then raise exception 'INVALID_TASK_COUNTER' using errcode='22023'; end if;
  metric:=(hero->>'guildTaskV1')::integer;
 else raise exception 'INVALID_TASK_COUNTER' using errcode='22023'; end if;
 hero_id:=selected_id;class_id:=hero->>'classId';revision:=rev;return next;
end $$;
revoke all on function public.tb_guild_class_task_hero(uuid) from public,anon,authenticated;

create or replace function public.tb_guild_class_task_status(p_expected_user uuid,p_expected_guild uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); m public.tb_guild_members%rowtype; wk date; task public.tb_guild_class_tasks%rowtype; grouped jsonb; hero record; progress integer:=0; active_match boolean:=false; mine jsonb:=null;
begin
 if uid is null or uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 select * into m from public.tb_guild_members where user_id=uid and guild_id=p_expected_guild and left_at is null for share;
 if not found then raise exception 'NOT_IN_GUILD' using errcode='42501'; end if;
 wk:=date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date;
 select coalesce(jsonb_object_agg(x.class_id,x.n),'{}'::jsonb) into grouped from (select t.class_id,count(*) n from public.tb_guild_class_tasks t where t.guild_id=m.guild_id and t.week_start=wk and t.completed_at is not null group by t.class_id)x;
 select * into task from public.tb_guild_class_tasks t where t.week_start=wk and t.user_id=uid;
 if found then
  if task.guild_id<>m.guild_id or task.membership_id<>m.id then mine:=jsonb_build_object('locked',true);
  else
   if task.completed_at is not null then progress:=task.target;active_match:=true;
   else
    begin
     select * into hero from public.tb_guild_class_task_hero(uid);
     active_match:=hero.hero_id=task.hero_id and hero.class_id=task.class_id and hero.metric>=task.baseline;
     if active_match then progress:=least(task.target,hero.metric-task.baseline);end if;
    exception when sqlstate '22023' then active_match:=false;progress:=0;end;
   end if;
   mine:=jsonb_build_object('locked',false,'class_id',task.class_id,'progress',progress,'target',task.target,'completed',task.completed_at is not null,'active_match',active_match);
  end if;
 end if;
 return jsonb_build_object('week_start',wk,'classes',grouped,'mine',mine,'verification','cloud_snapshot_not_anticheat');
end $$;

create or replace function public.tb_guild_class_task_action(p_expected_user uuid,p_expected_guild uuid,p_expected_joined_at timestamptz,p_expected_week date,p_expected_hero text,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); m public.tb_guild_members%rowtype; wk date; task public.tb_guild_class_tasks%rowtype; hero record; goal integer;
begin
 if uid is null or uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 if p_action is null or p_action not in ('enroll','claim') or p_expected_hero is null or char_length(p_expected_hero) not between 1 and 128 then raise exception 'INVALID_ACTION' using errcode='22023'; end if;
 -- Serialize enrollment/claim per account, including simultaneous guild changes.
 perform pg_advisory_xact_lock(hashtextextended(uid::text,560000));
 select * into m from public.tb_guild_members where user_id=uid and guild_id=p_expected_guild and joined_at=p_expected_joined_at and left_at is null for share;
 if not found then raise exception 'NOT_IN_GUILD' using errcode='42501'; end if;
 wk:=date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date;
 if wk is distinct from p_expected_week then raise exception 'TASK_WEEK_CHANGED' using errcode='22023';end if;
 select * into task from public.tb_guild_class_tasks t where t.week_start=wk and t.user_id=uid for update;
 if found then
  if task.guild_id<>m.guild_id or task.membership_id<>m.id then raise exception 'TASK_ALREADY_ASSIGNED' using errcode='22023'; end if;
  if task.hero_id<>p_expected_hero then raise exception 'TASK_HERO_MISMATCH' using errcode='22023'; end if;
  if p_action='enroll' or task.completed_at is not null then return public.tb_guild_class_task_status(uid,m.guild_id);end if;
 elsif p_action='claim' then raise exception 'TASK_NOT_ENROLLED' using errcode='22023';
 end if;
 select * into hero from public.tb_guild_class_task_hero(uid);
 if wk is distinct from date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date then raise exception 'TASK_WEEK_CHANGED' using errcode='22023';end if;
 if hero.hero_id<>p_expected_hero then raise exception 'TASK_HERO_MISMATCH' using errcode='22023'; end if;
 if p_action='enroll' then
  goal:=case hero.class_id when 'assassin' then 12 when 'bishop' then 3 when 'dragonkin' then 1 when 'destroyer' then 2 when 'elemental' then 10 when 'duelist' then 3 when 'shaman' then 3 end;
  if hero.metric>1000000000-goal then raise exception 'INVALID_TASK_COUNTER' using errcode='22023'; end if;
  insert into public.tb_guild_class_tasks(week_start,user_id,guild_id,membership_id,hero_id,class_id,baseline,target,baseline_revision)
  values(wk,uid,m.guild_id,m.id,hero.hero_id,hero.class_id,hero.metric,goal,hero.revision);
 else
  if hero.class_id<>task.class_id or hero.metric<task.baseline then raise exception 'TASK_HERO_MISMATCH' using errcode='22023'; end if;
  if hero.revision<=task.baseline_revision or hero.metric-task.baseline<task.target then raise exception 'TASK_NOT_COMPLETE' using errcode='22023'; end if;
  update public.tb_guild_class_tasks set completed_at=clock_timestamp(),completed_revision=hero.revision where week_start=wk and user_id=uid and completed_at is null;
 end if;
 return public.tb_guild_class_task_status(uid,m.guild_id);
end $$;
revoke all on function public.tb_guild_class_task_status(uuid,uuid) from public,anon,authenticated;
revoke all on function public.tb_guild_class_task_action(uuid,uuid,timestamptz,date,text,text) from public,anon,authenticated;
grant execute on function public.tb_guild_class_task_status(uuid,uuid) to authenticated;
grant execute on function public.tb_guild_class_task_action(uuid,uuid,timestamptz,date,text,text) to authenticated;
