-- Season ranking from authenticated cloud snapshots (not battle anti-cheat).
create table if not exists public.tb_season_rankings (
 season_id bigint not null check(season_id>=0),
 user_id uuid not null references auth.users(id) on delete cascade,
 nickname text not null check(char_length(nickname) between 1 and 24),
 class text not null check(class in ('assassin','bishop','dragonkin','destroyer','duelist','elemental','shaman')),
 stage integer not null check(stage between 1 and 250),
 achieved_at timestamptz not null,
 cloud_revision bigint not null check(cloud_revision>0),
 final_rank bigint check(final_rank>0),
 primary key(season_id,user_id)
);
create index if not exists tb_season_rank_order_idx on public.tb_season_rankings(season_id,stage desc,achieved_at asc,user_id asc);
create table if not exists public.tb_season_closures (
 season_id bigint primary key, finalized_at timestamptz not null
);
create table if not exists public.tb_season_awards (
 season_id bigint not null,
 user_id uuid not null,
 rank bigint not null check(rank between 1 and 10),
 award_key text not null check(award_key in ('season_champion','season_podium','season_top10')),
 claimed_at timestamptz not null,
 primary key(season_id,user_id),
 foreign key(season_id,user_id) references public.tb_season_rankings(season_id,user_id) on delete cascade
);
alter table public.tb_season_rankings enable row level security;
alter table public.tb_season_awards enable row level security;
alter table public.tb_season_closures enable row level security;
revoke all on public.tb_season_rankings,public.tb_season_awards,public.tb_season_closures from public,anon,authenticated;
-- All writes go through narrowly scoped authenticated RPC; direct DML not granted.

create or replace function public.tb_season_rank_publish()
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); sid bigint; check_sid bigint; current_ts timestamptz;
 saved jsonb; game jsonb; rev bigint; hero record; result record;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 -- All publishers and award claimants lock the same season key. Recheck server clock after lock.
 loop
  sid:=floor(extract(epoch from clock_timestamp())/2592000)::bigint;
  perform pg_advisory_xact_lock(2929001,sid::integer);
  current_ts:=clock_timestamp();
  check_sid:=floor(extract(epoch from current_ts)/2592000)::bigint;
  exit when sid=check_sid;
 end loop;
 select p.save_data,p.revision into saved,rev from public.player_saves p where p.user_id=uid;
 if not found or rev is null then raise exception 'SAVE_NOT_FOUND' using errcode='22023'; end if;
 begin game:=nullif(saved#>>'{keys,tb-rpg-v2}','')::jsonb;
 exception when invalid_text_representation then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023'; end;
 if jsonb_typeof(game->'characters') is distinct from 'array' then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023'; end if;
 -- Ranking is one account / best saved hero, not active-client supplied score. Strict parse.
 select trim(x.c->>'name') as nickname,x.c->>'classId' as class,x.stage into hero
 from (
  select c,case when jsonb_typeof(c#>'{progress,highestEver}')='number'
      and (c#>>'{progress,highestEver}')~'^[0-9]{1,3}$'
      then (c#>>'{progress,highestEver}')::integer else null end as stage
  from jsonb_array_elements(game->'characters') c
 ) x where x.stage between 1 and 250
 and x.c->>'classId' in ('assassin','bishop','dragonkin','destroyer','duelist','elemental','shaman')
 and char_length(trim(x.c->>'name')) between 1 and 24
 and char_length(x.c->>'id') between 1 and 128
 order by x.stage desc,x.c->>'id' asc limit 1;
 if not found then raise exception 'NO_ELIGIBLE_HERO' using errcode='22023'; end if;

 insert into public.tb_season_rankings as r(season_id,user_id,nickname,class,stage,achieved_at,cloud_revision)
 values(sid,uid,hero.nickname,hero.class,hero.stage,current_ts,rev)
 on conflict(season_id,user_id) do update
 set nickname=excluded.nickname,class=excluded.class,stage=excluded.stage,
 achieved_at=excluded.achieved_at,cloud_revision=excluded.cloud_revision
 where excluded.stage>r.stage;
 select r.stage,r.nickname,r.class,r.achieved_at,r.cloud_revision into result
 from public.tb_season_rankings r where r.season_id=sid and r.user_id=uid;
 return jsonb_build_object('seasonId',sid,'record',to_jsonb(result),'verification','cloud_snapshot_not_anticheat');
end $$;


-- Freeze rank once for closed period, preserving vacancies even if an account is deleted
-- after finalization. Internal helper has no client execution grant.
create or replace function public.tb_season_rank_finalize(p_id bigint)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_id is null or p_id<0 or p_id>=floor(extract(epoch from clock_timestamp())/2592000)::bigint then
  raise exception 'SEASON_NOT_CLOSED' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(2929001,p_id::integer);
 if exists(select 1 from public.tb_season_closures c where c.season_id=p_id) then return; end if;
 with ranked as (
 select r.user_id,row_number() over(order by stage desc,achieved_at asc,user_id asc) as rank
 from public.tb_season_rankings r where r.season_id=p_id
 ) update public.tb_season_rankings r set final_rank=g.rank
 from ranked g where r.season_id=p_id and r.user_id=g.user_id;
 insert into public.tb_season_closures(season_id,finalized_at) values(p_id,clock_timestamp());
end $$;
revoke all on function public.tb_season_rank_finalize(bigint) from public,anon,authenticated;

create or replace function public.tb_season_rank_status()
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); ts timestamptz:=clock_timestamp(); sid bigint:=floor(extract(epoch from ts)/2592000)::bigint;
 top_rows jsonb; mine jsonb; awards jsonb; previous jsonb;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 -- Exclusive lock for prior season avoids reading partial final standings at cutoff.
 if sid>0 then perform public.tb_season_rank_finalize(sid-1); end if;
 with ranked as (
 select r.*,row_number() over(order by stage desc,achieved_at asc,user_id asc) as rank
 from public.tb_season_rankings r where r.season_id=sid
 ) select
 coalesce(jsonb_agg(jsonb_build_object('rank',rank,'nickname',nickname,'class',class,'stage',stage,'achievedAt',achieved_at,'isMe',user_id=uid) order by rank) filter(where rank<=100),'[]'::jsonb),
 (jsonb_agg(jsonb_build_object('rank',rank,'nickname',nickname,'class',class,'stage',stage,'achievedAt',achieved_at) order by rank) filter(where user_id=uid))->0
 into top_rows,mine from ranked;
 select coalesce(jsonb_agg(jsonb_build_object('seasonId',season_id,'rank',rank,'awardKey',award_key,'claimedAt',claimed_at) order by season_id desc),'[]'::jsonb)
 into awards from public.tb_season_awards where user_id=uid;
 select jsonb_build_object('seasonId',sid-1,'rank',r.final_rank,'eligible',r.final_rank<=10,
 'claimed',exists(select 1 from public.tb_season_awards a where a.season_id=sid-1 and a.user_id=uid))
 into previous from public.tb_season_rankings r where r.season_id=sid-1 and r.user_id=uid;
 return jsonb_build_object('seasonId',sid,'startAt',to_timestamp(sid*2592000),'endAt',to_timestamp((sid+1)*2592000),
 'serverNow',ts,'rows',top_rows,'mine',mine,'awards',awards,'previous',previous,
 'verification','cloud_snapshot_not_anticheat');
end $$;

create or replace function public.tb_season_rank_claim(p_season_id bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); sid bigint; place bigint; reward text; result record;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 sid:=floor(extract(epoch from clock_timestamp())/2592000)::bigint;
 if p_season_id is null or p_season_id<0 or p_season_id>=sid then raise exception 'SEASON_NOT_CLOSED' using errcode='22023'; end if;
 perform public.tb_season_rank_finalize(p_season_id);
 select a.rank,a.award_key,a.claimed_at into result from public.tb_season_awards a where a.season_id=p_season_id and a.user_id=uid;
 if found then return jsonb_build_object('seasonId',p_season_id,'rank',result.rank,'awardKey',result.award_key,'claimedAt',result.claimed_at); end if;
 select r.final_rank into place from public.tb_season_rankings r where r.season_id=p_season_id and r.user_id=uid;
 if place is null or place>10 then raise exception 'NO_ELIGIBLE_AWARD' using errcode='22023'; end if;
 reward:=case when place=1 then 'season_champion' when place<=3 then 'season_podium' else 'season_top10' end;
 insert into public.tb_season_awards(season_id,user_id,rank,award_key,claimed_at)
 values(p_season_id,uid,place,reward,clock_timestamp()) on conflict(season_id,user_id) do nothing;
 select a.rank,a.award_key,a.claimed_at into result from public.tb_season_awards a where a.season_id=p_season_id and a.user_id=uid;
 return jsonb_build_object('seasonId',p_season_id,'rank',result.rank,'awardKey',result.award_key,'claimedAt',result.claimed_at);
end $$;
revoke all on function public.tb_season_rank_publish() from public,anon,authenticated;
revoke all on function public.tb_season_rank_status() from public,anon,authenticated;
revoke all on function public.tb_season_rank_claim(bigint) from public,anon,authenticated;
grant execute on function public.tb_season_rank_publish() to authenticated;
grant execute on function public.tb_season_rank_status() to authenticated;
grant execute on function public.tb_season_rank_claim(bigint) to authenticated;
