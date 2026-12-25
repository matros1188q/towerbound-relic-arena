-- Weekly tournament ruleset 2: authoritative replay, no trust in browser scores.
-- Separate from character saves and from the existing offline practice ruleset.
create schema if not exists tb_weekly_private;
revoke all on schema tb_weekly_private from public, anon, authenticated;
grant usage on schema tb_weekly_private to authenticated;

create table if not exists tb_weekly_private.attempts (
  week date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  ruleset integer not null check(ruleset=2),
  attempt integer not null check(attempt between 1 and 100),
  trace jsonb not null default '[]'::jsonb check(jsonb_typeof(trace)='array' and jsonb_array_length(trace)<=64),
  started_at timestamptz not null default clock_timestamp(),
  best_score integer check(best_score between 500 and 1100),
  best_turn integer check(best_turn between 1 and 6),
  best_hp integer check(best_hp between 1 and 45),
  best_at timestamptz,
  primary key(week,user_id,ruleset),
  check((best_score is null and best_turn is null and best_hp is null and best_at is null)
      or (best_score is not null and best_turn is not null and best_hp is not null and best_at is not null))
);
alter table tb_weekly_private.attempts enable row level security;
revoke all on table tb_weekly_private.attempts from public, anon, authenticated;
create index if not exists tb_weekly_best_idx on tb_weekly_private.attempts(week,ruleset,best_score desc,best_at,user_id) where best_score is not null;

create or replace function tb_weekly_private.week()
returns date language sql volatile set search_path='' as $$
 select date_trunc('week', clock_timestamp() at time zone 'UTC')::date
$$;

-- Stable, distinct physical card instances. Card values are canonical server rules.
create or replace function tb_weekly_private.card(i integer)
returns jsonb language sql immutable set search_path='' as $$
 select case
 when i in (1,2,3,4) then jsonb_build_object('i',i,'id','strike','cost',1,'name','Удар','text','6 урона')
 when i in (5,6,7) then jsonb_build_object('i',i,'id','defend','cost',1,'name','Защита','text','5 брони')
 when i=8 then jsonb_build_object('i',i,'id','dash','cost',0,'name','Рывок','text','3 брони и добор 1')
 when i=9 then jsonb_build_object('i',i,'id','assassin_poison_blade','cost',1,'name','Отравленный клинок','text','4 урона и 3 яда')
 when i=10 then jsonb_build_object('i',i,'id','assassin_bleed','cost',1,'name','Кровопускание','text','5 урона; если есть яд — 2 кровотечения')
 when i=11 then jsonb_build_object('i',i,'id','assassin_shadow','cost',0,'name','Шаг из тени','text','2 слабости и добор 1')
 when i=12 then jsonb_build_object('i',i,'id','precise_shot','cost',1,'name','Точный выстрел','text','8 урона; истощается')
 else null end
$$;

-- Trusted pure replay. A trace contains only integer instance IDs (1–12), or 0
-- to end a player's turn. No client HP, RNG, score, timestamps or rewards are used.
create or replace function tb_weekly_private.replay(w date, actions jsonb)
returns jsonb language plpgsql immutable set search_path='' as $$
declare
 deck integer[]; hand integer[]:=array[]::integer[]; discarded integer[]:=array[]::integer[]; played integer[]:=array[]::integer[];
 next_card integer; action jsonb; i integer; cost integer; draw_count integer;
 turn_no integer:=1; energy integer:=3; player_hp integer:=45; block integer:=0;
 seed integer:=ascii(substr(md5(w::text||':tb-ranked-v2'),1,1));
 enemy_max integer:=58+(seed%11); enemy_hp integer:=enemy_max;
 poison integer:=0; bleed integer:=0; weak integer:=0; outcome text:='active';
 damage integer:=0; last_text text:='Бой начался'; score integer:=null; draw_n integer;
 begin
 if extract(isodow from w)<>1 or jsonb_typeof(actions) is distinct from 'array' or jsonb_array_length(actions)>64 then raise exception 'INVALID_TRACE' using errcode='22023'; end if;
 select array_agg(n order by md5(w::text||':deck-v2:'||n::text),n) into deck from generate_series(1,12) n;
 hand:=deck[1:5]; deck:=deck[6:12];
 for action in select value from jsonb_array_elements(actions) loop
   if outcome<>'active' or jsonb_typeof(action)<>'number' or action::text !~ '^(0|[1-9]|1[012])$' then raise exception 'INVALID_ACTION' using errcode='22023'; end if;
   i:=action::text::integer;
   draw_count:=0;damage:=0;
   if i=0 then
     enemy_hp:=greatest(0,enemy_hp-poison-bleed);
     last_text:='Яд и кровь: '||(poison+bleed)||' урона.';
     poison:=greatest(0,poison-1);bleed:=greatest(0,bleed-1);
     if enemy_hp=0 then outcome:='win';
     else
       damage:=8+turn_no+(seed%3);
       if weak>0 then damage:=floor(damage/2.0)::integer;weak:=weak-1;end if;
       damage:=greatest(0,damage-block);player_hp:=greatest(0,player_hp-damage);
       last_text:=last_text||' Враг нанёс '||damage||' урона.';
       if player_hp=0 then outcome:='loss';
       elsif turn_no>=6 then outcome:='timeout';
       else
         turn_no:=turn_no+1;energy:=3;block:=0;discarded:=discarded||played||hand;played:=array[]::integer[];hand:=array[]::integer[];draw_count:=5;
       end if;
     end if;
   else
     if not (i=any(hand)) then raise exception 'CARD_NOT_IN_HAND' using errcode='22023'; end if;
     cost:=(tb_weekly_private.card(i)->>'cost')::integer;
     if cost>energy then raise exception 'NO_ENERGY' using errcode='22023'; end if;
     energy:=energy-cost;hand:=array_remove(hand,i);if i<>12 then played:=array_append(played,i);end if;
     if i between 1 and 4 then damage:=6;
     elsif i between 5 and 7 then block:=block+5;
     elsif i=8 then block:=block+3;draw_count:=1;
     elsif i=9 then damage:=4;poison:=poison+3;
     elsif i=10 then damage:=5;if poison>0 then bleed:=bleed+2;end if;
     elsif i=11 then weak:=weak+2;draw_count:=1;
     elsif i=12 then damage:=8;
     end if;
     enemy_hp:=greatest(0,enemy_hp-damage);
     last_text:=(tb_weekly_private.card(i)->>'name')||case when damage>0 then ': '||damage||' урона.' else ': эффект применён.' end;
     if enemy_hp=0 then outcome:='win';end if;
   end if;
   if outcome='active' and draw_count>0 then
     for draw_n in 1..draw_count loop
       if cardinality(deck)=0 and cardinality(discarded)>0 then
         select coalesce(array_agg(n order by md5(w::text||':deck-v2:'||turn_no||':'||n::text),n),array[]::integer[]) into deck from unnest(discarded) n;
         discarded:=array[]::integer[];
       end if;
       if cardinality(deck)=0 then exit;end if;
       next_card:=deck[1];deck:=coalesce(deck[2:cardinality(deck)],array[]::integer[]);
       if cardinality(hand)<10 then hand:=array_append(hand,next_card);else discarded:=array_append(discarded,next_card);end if;
     end loop;
   end if;
 end loop;
 if outcome='win' then score:=1000-100*(turn_no-1)+floor(100.0*player_hp/45)::integer;end if;
 return jsonb_build_object('ruleset',2,'week',w,'revision',jsonb_array_length(actions),'outcome',outcome,
 'round',turn_no,'energy',energy,'playerHp',player_hp,'maxHp',45,'block',block,
 'enemyHp',enemy_hp,'enemyMax',enemy_max,'poison',poison,'bleed',bleed,'weak',weak,
 'intent',case when weak>0 then floor((8+turn_no+(seed%3))/2.0)::integer else 8+turn_no+(seed%3) end,
 'hand',coalesce((select jsonb_agg(tb_weekly_private.card(h.n) order by h.ord) from unnest(hand) with ordinality h(n,ord)),'[]'::jsonb),
 'deckCount',cardinality(deck),'discardCount',cardinality(discarded)+cardinality(played),'score',score,'last',last_text);
end $$;

-- A private internal helper shapes the leaderboard and owner state. No user UUID
-- or private player save is returned. The weekly pseudonym rotates each week.
create or replace function tb_weekly_private.snapshot(uid uuid,w date)
returns jsonb language plpgsql stable set search_path='' as $$
declare a tb_weekly_private.attempts%rowtype; standings jsonb; personal_rank bigint;
begin
 select * into a from tb_weekly_private.attempts where week=w and user_id=uid and ruleset=2;
 with rank_rows as (
   select user_id,best_score,best_turn,best_hp,row_number() over(order by best_score desc,best_at,user_id) as rank
   from tb_weekly_private.attempts where week=w and ruleset=2 and best_score is not null
 )
 select coalesce(jsonb_agg(jsonb_build_object('rank',rank,'alias','Игрок '||upper(substr(md5(user_id::text||':'||w::text),1,8)),
 'own',user_id=uid,'score',best_score,'turn',best_turn,'hp',best_hp) order by rank),'[]'::jsonb)
 into standings from rank_rows where rank<=50;
 if a.best_score is not null then
   select count(*)+1 into personal_rank from tb_weekly_private.attempts
   where week=w and ruleset=2 and best_score is not null and
     (best_score>a.best_score or (best_score=a.best_score and (best_at<a.best_at or (best_at=a.best_at and user_id<uid))));
 end if;
 return jsonb_build_object('ruleset',2,'week',w,'attempt',a.attempt,'best',a.best_score,'rank',personal_rank,
 'board',standings,'state',case when a.attempt is null then null else tb_weekly_private.replay(w,a.trace) end);
end $$;

-- Authenticated wrappers derive identity exclusively from auth.uid(). No direct
-- table grants. Row locking + expected revision makes concurrent requests safe.
create or replace function tb_weekly_private.status()
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); w date:=tb_weekly_private.week();
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 return tb_weekly_private.snapshot(uid,w);
end $$;
create or replace function tb_weekly_private.start_attempt(p_restart boolean default false,p_attempt integer default null,p_revision integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();w date:=tb_weekly_private.week();a tb_weekly_private.attempts%rowtype;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 insert into tb_weekly_private.attempts(week,user_id,ruleset,attempt)
 values(w,uid,2,1) on conflict do nothing;
 select * into a from tb_weekly_private.attempts where week=w and user_id=uid and ruleset=2 for update;
 if tb_weekly_private.week() is distinct from w then raise exception 'WEEK_CHANGED' using errcode='22023';end if;
 if coalesce(p_restart,false) and (jsonb_array_length(a.trace)>0) then
   if p_attempt is distinct from a.attempt or p_revision is distinct from jsonb_array_length(a.trace) then raise exception 'STALE_ACTION' using errcode='22023';end if;
   if a.attempt>=100 then raise exception 'ATTEMPT_LIMIT' using errcode='22023';end if;
   update tb_weekly_private.attempts set attempt=a.attempt+1,trace='[]'::jsonb,started_at=clock_timestamp()
   where week=w and user_id=uid and ruleset=2;
 end if;
 return tb_weekly_private.snapshot(uid,w);
end $$;
create or replace function tb_weekly_private.act(p_week date,p_attempt integer,p_revision integer,p_action integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();w date:=tb_weekly_private.week();a tb_weekly_private.attempts%rowtype; trace_new jsonb; verified jsonb; score integer;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if p_week is distinct from w then raise exception 'WEEK_CHANGED' using errcode='22023';end if;
 select * into a from tb_weekly_private.attempts where week=w and user_id=uid and ruleset=2 for update;
 if tb_weekly_private.week() is distinct from w then raise exception 'WEEK_CHANGED' using errcode='22023';end if;
 if not found or p_attempt is distinct from a.attempt or p_revision is distinct from jsonb_array_length(a.trace) then raise exception 'STALE_ACTION' using errcode='22023';end if;
 if p_action is null or p_action not between 0 and 12 then raise exception 'INVALID_ACTION' using errcode='22023';end if;
 if jsonb_array_length(a.trace)>=64 then raise exception 'TRACE_LIMIT' using errcode='22023';end if;
 trace_new:=a.trace||jsonb_build_array(p_action);
 verified:=tb_weekly_private.replay(w,trace_new);score:=(verified->>'score')::integer;
 update tb_weekly_private.attempts set trace=trace_new,
 best_score=case when score is not null and (a.best_score is null or score>a.best_score) then score else a.best_score end,
 best_turn=case when score is not null and (a.best_score is null or score>a.best_score) then (verified->>'round')::integer else a.best_turn end,
 best_hp=case when score is not null and (a.best_score is null or score>a.best_score) then (verified->>'playerHp')::integer else a.best_hp end,
 best_at=case when score is not null and (a.best_score is null or score>a.best_score) then clock_timestamp() else a.best_at end
 where week=w and user_id=uid and ruleset=2;
 return tb_weekly_private.snapshot(uid,w);
end $$;

revoke all on all functions in schema tb_weekly_private from public,anon,authenticated;
grant execute on function tb_weekly_private.status(),tb_weekly_private.start_attempt(boolean,integer,integer),tb_weekly_private.act(date,integer,integer,integer) to authenticated;
-- Public endpoints are SECURITY INVOKER; their private, authenticated helpers
-- perform the narrowly scoped access. The private schema is not exposed by API.
create or replace function public.tb_weekly_ranked_status()
returns jsonb language sql set search_path='' as $$select tb_weekly_private.status()$$;
create or replace function public.tb_weekly_ranked_start(p_restart boolean default false,p_attempt integer default null,p_revision integer default null)
returns jsonb language sql set search_path='' as $$select tb_weekly_private.start_attempt(p_restart,p_attempt,p_revision)$$;
create or replace function public.tb_weekly_ranked_act(p_week date,p_attempt integer,p_revision integer,p_action integer)
returns jsonb language sql set search_path='' as $$select tb_weekly_private.act(p_week,p_attempt,p_revision,p_action)$$;
revoke all on function public.tb_weekly_ranked_status(),public.tb_weekly_ranked_start(boolean,integer,integer),public.tb_weekly_ranked_act(date,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.tb_weekly_ranked_status(),public.tb_weekly_ranked_start(boolean,integer,integer),public.tb_weekly_ranked_act(date,integer,integer,integer) to authenticated;
