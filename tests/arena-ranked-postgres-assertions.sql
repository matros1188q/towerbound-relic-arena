insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into public.arena_tournament_runs_v1(owner,run_id,character_id,status,bp,payload,ranked_season) values
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','alpha','queue',1000,'{}','2026-12-21'),
 ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000012','beta','queue',1000,'{}','2026-12-21'),
 ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000013','legacy','queue',1000,'{}',null);
do $$
declare a constant uuid='00000000-0000-0000-0000-000000000001'; b constant uuid='00000000-0000-0000-0000-000000000002'; c constant uuid='00000000-0000-0000-0000-000000000003'; mid constant uuid='00000000-0000-0000-0000-000000000021'; bot constant uuid='00000000-0000-0000-0000-000000000022'; drawmid constant uuid='00000000-0000-0000-0000-000000000023'; result jsonb; retry jsonb;
begin
 if public.arena_tournament_pair_v1(a,c,0,0,mid,'{"mode":"ranked","season":"2026-12-21"}') then raise exception 'ranked/legacy mixed pairing'; end if;
 if public.arena_tournament_pair_v1(a,b,0,0,mid,'{"mode":"ranked","season":"2026-12-28"}') then raise exception 'wrong season pairing'; end if;
 if not public.arena_tournament_pair_v1(a,b,0,0,mid,'{"mode":"ranked","season":"2026-12-21","bot":false,"battle":{"finished":false}}') then raise exception 'ranked pairing unsuccessful'; end if;
 if public.arena_tournament_pair_v1(a,b,0,0,mid,'{"mode":"ranked","season":"2026-12-21"}') then raise exception 'duplicate pairing'; end if;
 if public.arena_ranked_settle_v1(mid) is not null then raise exception 'unfinished match rated'; end if;
 update public.arena_tournament_matches_v1 set payload='{"mode":"ranked","season":"2026-12-21","bot":false,"battle":{"finished":true,"winner":0,"sides":[{"profile":{"name":"Первый"}},{"profile":{"name":"Второй"}}]}}' where id=mid;
 result=public.arena_ranked_settle_v1(mid);
 if result->'a'->>'rating'<>'1012' or result->'b'->>'rating'<>'988' then raise exception 'wrong rating result %',result; end if;
 retry=public.arena_ranked_settle_v1(mid);
 if retry<>result or (select count(*) from public.arena_ranked_receipts_v1)<>1 then raise exception 'settlement not idempotent'; end if;
 if (select wins from public.arena_ranked_ratings_v1 where season='2026-12-21' and owner=a)<>1 then raise exception 'duplicated win'; end if;
 insert into public.arena_tournament_matches_v1(id,owner_a,owner_b,payload) values(bot,c,null,'{"mode":"ranked","season":"2026-12-21","bot":true,"battle":{"finished":true,"winner":0}}');
 if public.arena_ranked_settle_v1(bot) is not null then raise exception 'bot rated'; end if;
 insert into public.arena_tournament_matches_v1(id,owner_a,owner_b,payload) values(drawmid,a,b,'{"mode":"ranked","season":"2026-12-28","bot":false,"battle":{"finished":true,"winner":null,"sides":[{"profile":{"name":"Первый"}},{"profile":{"name":"Второй"}}]}}');
 result=public.arena_ranked_settle_v1(drawmid);
 if result->'a'->>'rating'<>'1000' or result->'a'->>'delta'<>'0' then raise exception 'new season not reset'; end if;
 if (select draws from public.arena_ranked_ratings_v1 where season='2026-12-28' and owner=a)<>1 then raise exception 'draw not recorded'; end if;
 if has_table_privilege('authenticated','public.arena_ranked_ratings_v1','SELECT') or has_table_privilege('anon','public.arena_ranked_receipts_v1','INSERT') then raise exception 'public table access'; end if;
 if has_function_privilege('authenticated','public.arena_ranked_settle_v1(uuid)','EXECUTE') then raise exception 'public settlement execution'; end if;
end $$;
