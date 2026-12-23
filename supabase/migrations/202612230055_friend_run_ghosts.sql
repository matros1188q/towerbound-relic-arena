-- Explicit, directed, expiring run-event summaries; never accesses player saves or PvP ghosts.
create table public.tb_friend_run_ghosts (
 owner_id uuid not null,
 recipient_id uuid not null,
 friend_low uuid generated always as (least(owner_id,recipient_id)) stored,
 friend_high uuid generated always as (greatest(owner_id,recipient_id)) stored,
 class_id text not null check(class_id in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')),
 level integer not null check(level between 1 and 100),
 event_floor integer not null check(event_floor between 1 and 250),
 outcome text not null check(outcome in ('defeat','victory') and (outcome<>'victory' or event_floor=250)),
 heroic boolean not null,
 published_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days'),
 primary key(owner_id,recipient_id),
 check(owner_id<>recipient_id),
 foreign key(friend_low,friend_high) references public.tb_friendships(user_low,user_high) on delete cascade
);
create index tb_friend_run_ghosts_recipient_idx on public.tb_friend_run_ghosts(recipient_id,expires_at);
alter table public.tb_friend_run_ghosts enable row level security;
revoke all on table public.tb_friend_run_ghosts from public,anon,authenticated;

create or replace function public.tb_friend_run_ghost_publish(p_expected_user uuid,p_friend_id uuid,p_friend_since timestamptz,p_class_id text,p_level integer,p_event_floor integer,p_outcome text,p_heroic boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null or v_uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 if p_friend_id is null or p_friend_id=v_uid or p_friend_since is null then raise exception 'INVALID_TARGET' using errcode='22023'; end if;
 if p_class_id is null or p_class_id not in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')
 or p_level is null or p_level not between 1 and 100 or p_event_floor is null or p_event_floor not between 1 and 250
 or p_outcome is null or p_outcome not in ('defeat','victory') or (p_outcome='victory' and p_event_floor<>250) or p_heroic is null
 then raise exception 'INVALID_RUN_SUMMARY' using errcode='22023'; end if;
 -- Lock the current accepted pair, including its creation time to prevent re-friend races.
 perform 1 from public.tb_friendships where user_low=least(v_uid,p_friend_id) and user_high=greatest(v_uid,p_friend_id) and created_at=p_friend_since for key share;
 if not found then raise exception 'NOT_FRIENDS' using errcode='42501'; end if;
 insert into public.tb_friend_run_ghosts(owner_id,recipient_id,class_id,level,event_floor,outcome,heroic,published_at,expires_at)
 values(v_uid,p_friend_id,p_class_id,p_level,p_event_floor,p_outcome,p_heroic,now(),now()+interval '7 days')
 on conflict(owner_id,recipient_id) do update set class_id=excluded.class_id,level=excluded.level,event_floor=excluded.event_floor,outcome=excluded.outcome,heroic=excluded.heroic,published_at=excluded.published_at,expires_at=excluded.expires_at;
 return true;
end $$;

create or replace function public.tb_friend_run_ghost_list(p_expected_user uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid:=auth.uid(); v_in jsonb; v_out jsonb;
begin
 if v_uid is null or v_uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('user_id',s.owner_id,'class_id',s.class_id,'level',s.level,'event_floor',s.event_floor,'outcome',s.outcome,'heroic',s.heroic,'expires_at',s.expires_at) order by s.expires_at desc,s.owner_id),'[]'::jsonb) into v_in
 from (select g.owner_id,g.class_id,g.level,g.event_floor,g.outcome,g.heroic,g.expires_at from public.tb_friend_run_ghosts g join public.tb_friendships f on f.user_low=g.friend_low and f.user_high=g.friend_high where g.recipient_id=v_uid and g.expires_at>now() order by g.expires_at desc,g.owner_id limit 100) s;
 select coalesce(jsonb_agg(jsonb_build_object('user_id',s.recipient_id,'class_id',s.class_id,'level',s.level,'event_floor',s.event_floor,'outcome',s.outcome,'heroic',s.heroic,'expires_at',s.expires_at) order by s.expires_at desc,s.recipient_id),'[]'::jsonb) into v_out
 from (select g.recipient_id,g.class_id,g.level,g.event_floor,g.outcome,g.heroic,g.expires_at from public.tb_friend_run_ghosts g join public.tb_friendships f on f.user_low=g.friend_low and f.user_high=g.friend_high where g.owner_id=v_uid and g.expires_at>now() order by g.expires_at desc,g.recipient_id limit 100) s;
 return jsonb_build_object('incoming',v_in,'outgoing',v_out);
end $$;

create or replace function public.tb_friend_run_ghost_revoke(p_expected_user uuid,p_friend_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null or v_uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 if p_friend_id is null or p_friend_id=v_uid then raise exception 'INVALID_TARGET' using errcode='22023'; end if;
 delete from public.tb_friend_run_ghosts where owner_id=v_uid and recipient_id=p_friend_id;
 return true;
end $$;
revoke all on function public.tb_friend_run_ghost_publish(uuid,uuid,timestamptz,text,integer,integer,text,boolean) from public,anon,authenticated;
revoke all on function public.tb_friend_run_ghost_list(uuid) from public,anon,authenticated;
revoke all on function public.tb_friend_run_ghost_revoke(uuid,uuid) from public,anon,authenticated;
grant execute on function public.tb_friend_run_ghost_publish(uuid,uuid,timestamptz,text,integer,integer,text,boolean) to authenticated;
grant execute on function public.tb_friend_run_ghost_list(uuid) to authenticated;
grant execute on function public.tb_friend_run_ghost_revoke(uuid,uuid) to authenticated;
