\set ON_ERROR_STOP on
-- Server owner fixture verifies grants, RLS, locked search_path; no direct access.
do $$
begin
 if has_table_privilege('authenticated','public.tb_season_rankings','INSERT,UPDATE,DELETE,SELECT') or has_table_privilege('authenticated','public.tb_season_awards','INSERT,UPDATE,DELETE,SELECT') or has_table_privilege('anon','public.tb_season_rankings','SELECT') then raise exception 'raw table access'; end if;
 if not has_function_privilege('authenticated','public.tb_season_rank_publish()','EXECUTE') or has_function_privilege('anon','public.tb_season_rank_publish()','EXECUTE') or has_function_privilege('authenticated','public.tb_season_rank_finalize(bigint)','EXECUTE') then raise exception 'RPC privilege error'; end if;
 if (select count(*) from pg_class where relname in ('tb_season_rankings','tb_season_awards','tb_season_closures') and relrowsecurity)<>3 then raise exception 'RLS missing'; end if;
 if (select count(*) from pg_proc where proname in ('tb_season_rank_publish','tb_season_rank_status','tb_season_rank_claim','tb_season_rank_finalize') and prosecdef and 'search_path=""'=any(proconfig))<>4 then raise exception 'missing definer path'; end if;
end $$;
-- Seed synthetic prior-season standings BEFORE any status RPC can lazily finalize it.
-- These fixtures represent already published scores from the closed period; no production writes.
insert into public.tb_season_rankings(season_id,user_id,nickname,class,stage,achieved_at,cloud_revision)
select p.sid,v.uid,v.nickname,v.class,v.stage,to_timestamp(p.sid*2592000)+interval '1 day',v.revision
from (select floor(extract(epoch from clock_timestamp())/2592000)::bigint-1 as sid) p
cross join (values
 ('00000000-0000-0000-0000-000000000001'::uuid,'Same','bishop',100,11),
 ('00000000-0000-0000-0000-000000000002'::uuid,'Same','duelist',120,12)
) v(uid,nickname,class,stage,revision);
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$
declare a jsonb;b jsonb;
begin
 a:=public.tb_season_rank_publish();b:=public.tb_season_rank_publish();
 if a<>b or (a#>>'{record,stage}')::int<>100 or a#>>'{record,class}'<>'bishop' then raise exception 'publish wrong stage or non-idempotent: % %',a,b; end if;
 if a::text like '%00000000-%' then raise exception 'UUID leaked';end if;
 begin perform public.tb_season_rank_claim((a->>'seasonId')::bigint); raise exception 'current award claim succeeded'; exception when sqlstate '22023' then if sqlerrm<>'SEASON_NOT_CLOSED' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ declare a jsonb;b jsonb;begin
 a:=public.tb_season_rank_publish();b:=public.tb_season_rank_status();
 if (b#>>'{mine,rank}')::int<>2 or jsonb_array_length(b->'rows')<>2 or b#>>'{rows,0,isMe}'<>'false' or b#>>'{rows,1,isMe}'<>'true' then raise exception 'tie and own identity failed: %',b;end if;
 if b::text like '%00000000-%' then raise exception 'raw UUID leaked';end if;
 if (b#>>'{previous,rank}')::int<>1 or b#>>'{previous,eligible}'<>'true' then raise exception 'prior standings not frozen correctly: %',b;end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ begin begin perform public.tb_season_rank_publish();raise exception 'bad score accepted';exception when sqlstate '22023' then if sqlerrm<>'NO_ELIGIBLE_HERO' then raise;end if;end;end $$;
reset role;
-- Changed cloud revision with lower score cannot reduce best. Higher score may advance.
update public.player_saves set save_data=jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"characters":[{"id":"c","classId":"duelist","name":"Same","progress":{"highestEver":50}}]}'::text)),revision=13 where user_id='00000000-0000-0000-0000-000000000002';
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ declare a jsonb;begin a:=public.tb_season_rank_publish();if (a#>>'{record,stage}')::int<>100 then raise exception 'regression';end if;end $$;
reset role;
update public.player_saves set save_data=jsonb_build_object('keys',jsonb_build_object('tb-rpg-v2','{"characters":[{"id":"c","classId":"duelist","name":"Same","progress":{"highestEver":120}}]}'::text)),revision=14 where user_id='00000000-0000-0000-0000-000000000002';
set role authenticated;
do $$ declare a jsonb;b jsonb;begin a:=public.tb_season_rank_publish();b:=public.tb_season_rank_status();if (a#>>'{record,stage}')::int<>120 or (b#>>'{mine,rank}')::int<>1 then raise exception 'higher record not accepted';end if; end $$;
reset role;
-- Prior season has already frozen on the first status() call; claim cannot recompute it.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ declare sid bigint:=floor(extract(epoch from clock_timestamp())/2592000)::bigint-1;a jsonb;b jsonb;begin
 a:=public.tb_season_rank_claim(sid);b:=public.tb_season_rank_claim(sid);
 if a<>b or (a->>'rank')::int<>2 or a->>'awardKey'<>'season_podium' then raise exception 'bad duplicate award % %',a,b;end if;
end $$;
reset role;
-- Cross-season/current publication cannot modify frozen old results.
do $$ begin
 if (select count(*) from public.tb_season_awards)<>1 then raise exception 'duplicate reward';end if;
 if (select count(*) from public.tb_season_rankings where final_rank is not null)<>2 then raise exception 'failed finalization';end if;
end $$;
