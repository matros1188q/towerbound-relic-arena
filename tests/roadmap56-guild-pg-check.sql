-- disposable fixture only, after candidate migration
\set ON_ERROR_STOP on
begin;
do $$ begin
 if to_regclass('public.tb_guild_class_tasks') is null then raise exception 'RED mission table missing'; end if;
 if not exists(select 1 from pg_class where oid='public.tb_guild_class_tasks'::regclass and relrowsecurity) then raise exception 'missing RLS'; end if;
 if has_table_privilege('authenticated','public.tb_guild_class_tasks','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') or has_table_privilege('anon','public.tb_guild_class_tasks','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then raise exception 'unexpected direct grant'; end if;
 if has_function_privilege('authenticated','public.tb_guild_class_task_hero(uuid)','EXECUTE') or has_function_privilege('anon','public.tb_guild_class_task_hero(uuid)','EXECUTE') then raise exception 'internal helper exposed'; end if;
 if has_function_privilege('anon','public.tb_guild_class_task_action(uuid,uuid,timestamptz,date,text,text)','EXECUTE') or has_function_privilege('anon','public.tb_guild_class_task_status(uuid,uuid)','EXECUTE') then raise exception 'anonymous RPC exposed'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','56000000-0000-0000-0000-000000000001',true);
do $$ declare j jsonb; blocked boolean; begin
 j:=public.tb_guild_class_task_status(auth.uid(),'56000000-0000-0000-0000-000000000010');
 if j->'mine'<>'null'::jsonb or j->'classes'<>'{}'::jsonb then raise exception 'unexpected retroactive enrollment %',j; end if;
 blocked:=false;begin perform public.tb_guild_class_task_action('56000000-0000-0000-0000-000000000002','56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','enroll');exception when sqlstate '28000' then blocked:=true;end;if not blocked then raise exception 'wrong auth subject accepted';end if;
 blocked:=false;begin perform public.tb_guild_class_task_status(auth.uid(),'56000000-0000-0000-0000-000000000020');exception when sqlstate '42501' then blocked:=true;end;if not blocked then raise exception 'wrong guild visible';end if;
 blocked:=false;begin perform public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2025-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','enroll');exception when sqlstate '42501' then blocked:=true;end;if not blocked then raise exception 'stale membership accepted';end if;
 blocked:=false;begin perform public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-alt','enroll');exception when sqlstate '22023' then blocked:=true;end;if not blocked then raise exception 'nonactive hero enrolled';end if;
 j:=public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','enroll');
 if j->'mine'->>'class_id'<>'assassin' or (j->'mine'->>'progress')::integer<>0 or (j->'mine'->>'target')::integer<>12 then raise exception 'old progress counted %',j;end if;
 if j::text like '%private-item%' or j::text like '%hero-a%' or j::text like '%baseline%' then raise exception 'private save fields exposed';end if;
 blocked:=false;begin perform public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','claim');exception when sqlstate '22023' then blocked:=true;end;if not blocked then raise exception 'unearned claim accepted';end if;
end $$;
reset role;
-- Simulate only new counters in synthetic server-received save snapshots.
update public.player_saves set save_data=jsonb_set(save_data,'{keys,tb-rpg-v2}',to_jsonb('{"activeCharacterId":"hero-a","characters":[{"id":"hero-a","classId":"assassin","guildTaskV1":112}]}'::text)),revision=12 where user_id='56000000-0000-0000-0000-000000000001';
set local role authenticated;
do $$ declare j jsonb; begin
 j:=public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','enroll');
 if (j->'mine'->>'progress')::integer<>12 then raise exception 'repeat enrollment changed baseline';end if;
 j:=public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','claim');
 if j->'mine'->>'completed'<>'true' or (j->'classes'->>'assassin')::integer<>1 then raise exception 'claim missing %',j;end if;
 if public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','claim')<>j then raise exception 'duplicate claim changed contribution';end if;
end $$;
select set_config('request.jwt.claim.sub','56000000-0000-0000-0000-000000000002',true);
do $$ declare j jsonb;begin
 j:=public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-b','enroll');
 if (j->'classes'->>'assassin')::integer<>1 or j->'mine'->>'class_id'<>'dragonkin' or (j->'mine'->>'target')::integer<>1 then raise exception 'guild aggregate or role wrong %',j;end if;
end $$;
reset role;
update public.player_saves set save_data=jsonb_set(save_data,'{keys,tb-rpg-v2}',to_jsonb('{"activeCharacterId":"hero-b","characters":[{"id":"hero-b","classId":"dragonkin","guildTaskV1":1}]}'::text)) where user_id='56000000-0000-0000-0000-000000000002';
set local role authenticated;
do $$ declare blocked boolean:=false;begin
 begin perform public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-b','claim');exception when sqlstate '22023' then blocked:=true;end;if not blocked then raise exception 'stale cloud revision counted';end if;
end $$;
reset role;
update public.player_saves set revision=22 where user_id='56000000-0000-0000-0000-000000000002';
set local role authenticated;
do $$ declare j jsonb;begin j:=public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000010','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-b','claim');if (j->'classes'->>'dragonkin')::int<>1 then raise exception 'new class not counted';end if;end $$;
select set_config('request.jwt.claim.sub','56000000-0000-0000-0000-000000000003',true);
do $$ declare j jsonb;blocked boolean:=false;begin
 j:=public.tb_guild_class_task_status(auth.uid(),'56000000-0000-0000-0000-000000000020');
 if j->'classes'<>'{}'::jsonb then raise exception 'other guild leaked';end if;
 begin perform public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000020','2026-01-01 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-c','enroll');exception when sqlstate '22023' then blocked:=true;end;if not blocked then raise exception 'nonnumeric counter accepted';end if;
end $$;
reset role;
update public.tb_guild_members set left_at=now() where user_id='56000000-0000-0000-0000-000000000001';
insert into public.tb_guild_members(guild_id,user_id,joined_at) values('56000000-0000-0000-0000-000000000020','56000000-0000-0000-0000-000000000001','2026-01-02 00:00:00+00');
set local role authenticated;
select set_config('request.jwt.claim.sub','56000000-0000-0000-0000-000000000001',true);
do $$ declare j jsonb;blocked boolean:=false;begin
 j:=public.tb_guild_class_task_status(auth.uid(),'56000000-0000-0000-0000-000000000020');
 if j->'mine'<>'{"locked":true}'::jsonb then raise exception 'guild switch reopened task';end if;
 begin perform public.tb_guild_class_task_action(auth.uid(),'56000000-0000-0000-0000-000000000020','2026-01-02 00:00:00+00',date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date,'hero-a','enroll');exception when sqlstate '22023' then blocked:=true;end;if not blocked then raise exception 'guild switching allows double enrollment';end if;
end $$;
reset role;
do $$ begin if (select count(*) from public.tb_guild_class_tasks where completed_at is not null)<>2 then raise exception 'duplicate receipt';end if;end $$;
rollback;
