-- disposable local PostgreSQL only. Never production. Run after fixture schema + candidate migration.
\set ON_ERROR_STOP on
begin;
-- Ensure role grants, no direct data access incl TRUNCATE. Do not query user data.
do $$
begin
 if to_regclass('public.tb_friend_run_ghosts') is null then raise exception 'RED: dedicated consent table missing'; end if;
 if not exists(select 1 from pg_class where oid='public.tb_friend_run_ghosts'::regclass and relrowsecurity) then raise exception 'missing RLS'; end if;
 if has_table_privilege('authenticated','public.tb_friend_run_ghosts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') or has_table_privilege('anon','public.tb_friend_run_ghosts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then raise exception 'unexpected direct grant'; end if;
 if has_function_privilege('anon','public.tb_friend_run_ghost_publish(uuid,uuid,timestamptz,text,integer,integer,text,boolean)','EXECUTE') then raise exception 'anonymous publish'; end if;
 if has_function_privilege('anon','public.tb_friend_run_ghost_list(uuid)','EXECUTE') then raise exception 'anonymous list'; end if;
 if has_function_privilege('anon','public.tb_friend_run_ghost_revoke(uuid,uuid)','EXECUTE') then raise exception 'anonymous revoke'; end if;
end $$;
-- Synthetic users: A=published owner, B=recipient, C=accepted other, D=pending only.
insert into auth.users(id) values ('55000000-0000-0000-0000-000000000001'),('55000000-0000-0000-0000-000000000002'),('55000000-0000-0000-0000-000000000003'),('55000000-0000-0000-0000-000000000004');
insert into public.tb_friendships(user_low,user_high,created_at) values ('55000000-0000-0000-0000-000000000001','55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00'),('55000000-0000-0000-0000-000000000001','55000000-0000-0000-0000-000000000003','2026-12-23 00:00:00+00');
insert into public.tb_friend_requests(sender_id,receiver_id) values ('55000000-0000-0000-0000-000000000004','55000000-0000-0000-0000-000000000001');
set local role authenticated;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000001',true);
do $$ declare j jsonb; blocked boolean:=false; begin
 j:=public.tb_friend_run_ghost_list(auth.uid()); if j<>'{"incoming":[],"outgoing":[]}'::jsonb then raise exception 'NOT default private %',j; end if;
 begin perform public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000004','2026-12-23 00:00:00+00','assassin',12,34,'defeat',false); exception when others then blocked:=true; end;
 if not blocked then raise exception 'pending friendship shared'; end if;
 blocked:=false;
 begin perform public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00','assassin',12,300,'defeat',false); exception when others then blocked:=true; end;
 if not blocked then raise exception 'unbounded invalid floor'; end if;
 blocked:=false;
 begin perform public.tb_friend_run_ghost_publish('55000000-0000-0000-0000-000000000003','55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00','assassin',12,34,'defeat',false); exception when others then blocked:=true; end;
 if not blocked then raise exception 'wrong auth identity accepted'; end if;
 blocked:=false;
 begin perform public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000002','2026-12-22 00:00:00+00','assassin',12,34,'defeat',false); exception when others then blocked:=true; end;
 if not blocked then raise exception 'stale friendship generation accepted'; end if;
 perform public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00','assassin',12,34,'defeat',false);
 perform public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00','bishop',13,45,'defeat',false);
 j:=public.tb_friend_run_ghost_list(auth.uid()); if jsonb_array_length(j->'outgoing')<>1 or jsonb_array_length(j->'incoming')<>0 then raise exception 'not bounded directed sender summary %',j; end if;
end $$;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000002',true);
do $$ declare j jsonb; keys text[]; begin
 j:=public.tb_friend_run_ghost_list(auth.uid()); if jsonb_array_length(j->'incoming')<>1 or jsonb_array_length(j->'outgoing')<>0 then raise exception 'recipient missing / unsolicited reverse %',j; end if;
 select array_agg(k order by k) into keys from jsonb_object_keys(j->'incoming'->0) k;
 if keys<>array['class_id','event_floor','expires_at','heroic','level','outcome','user_id']::text[] then raise exception 'nonallowlisted payload %',keys; end if;
 if j->'incoming'->0->>'class_id'<>'bishop' or (j->'incoming'->0->>'event_floor')::int<>45 then raise exception 'not latest explicit snapshot %',j; end if;
 perform public.tb_friend_run_ghost_revoke(auth.uid(),'55000000-0000-0000-0000-000000000001');
 if jsonb_array_length(public.tb_friend_run_ghost_list(auth.uid())->'incoming')<>1 then raise exception 'recipient revoked owner without consent'; end if;
end $$;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000003',true);
do $$ begin if public.tb_friend_run_ghost_list(auth.uid())<>'{"incoming":[],"outgoing":[]}'::jsonb then raise exception 'accepted friend without consent sees snapshot'; end if; end $$;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000004',true);
do $$ begin if public.tb_friend_run_ghost_list(auth.uid())<>'{"incoming":[],"outgoing":[]}'::jsonb then raise exception 'pending sees snapshot'; end if; end $$;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000001',true);
select public.tb_friend_run_ghost_revoke(auth.uid(),'55000000-0000-0000-0000-000000000002');
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000002',true);
do $$ begin if jsonb_array_length(public.tb_friend_run_ghost_list(auth.uid())->'incoming')<>0 then raise exception 'revoke not effective'; end if; end $$;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000001',true);
select public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00','assassin',12,34,'defeat',false);
reset role;
update public.tb_friend_run_ghosts set published_at=now()-interval '8 days',expires_at=now()-interval '1 day' where owner_id='55000000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000002',true);
do $$ begin if jsonb_array_length(public.tb_friend_run_ghost_list(auth.uid())->'incoming')<>0 then raise exception 'expired ghost disclosed'; end if; end $$;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000001',true);
select public.tb_friend_run_ghost_publish(auth.uid(),'55000000-0000-0000-0000-000000000002','2026-12-23 00:00:00+00','assassin',12,34,'defeat',false);
select public.tb_friend_remove('55000000-0000-0000-0000-000000000002');
reset role;
insert into public.tb_friendships(user_low,user_high) values ('55000000-0000-0000-0000-000000000001','55000000-0000-0000-0000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','55000000-0000-0000-0000-000000000002',true);
do $$ begin if jsonb_array_length(public.tb_friend_run_ghost_list(auth.uid())->'incoming')<>0 then raise exception 'refriending resurrected consent'; end if; end $$;
rollback;
