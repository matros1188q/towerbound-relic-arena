-- Guild league and season poll: independent of raid scores and current modifiers.
-- League counts best trusted weekly ranked puzzle replay after explicit enrollment;
-- never reads browser damage, hero strength, purchases, or client scores.
create schema if not exists tb_league_private;
revoke all on schema tb_league_private from public,anon,authenticated;
grant usage on schema tb_league_private to authenticated;

create table tb_league_private.entries (
 week date not null check(extract(isodow from week)=1),
 user_id uuid not null references auth.users(id) on delete cascade,
 guild_id uuid not null,
 membership_id bigint not null,
 character_id text not null check(char_length(character_id) between 1 and 128),
 guild_name text not null,
 guild_tag text not null,
 enrolled_at timestamptz not null default clock_timestamp(),
 score integer check(score between 500 and 1100),
 scored_at timestamptz,
 check((score is null)=(scored_at is null)),
 primary key(week,user_id)
);
-- Keep enrollment if a hero leaves or a guild is dissolved: no second entry.
create index tb_league_board on tb_league_private.entries(week,guild_id,score desc,scored_at) where score is not null;
alter table tb_league_private.entries enable row level security;
revoke all on tb_league_private.entries from public,anon,authenticated;

create or replace function tb_league_private.snapshot(p_character_id text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); w date:=tb_weekly_private.week(); ts timestamptz:=clock_timestamp();
 selected text; m public.tb_guild_members%rowtype; entry tb_league_private.entries%rowtype;
 result jsonb; board jsonb; previous jsonb;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 -- Private save field is used only for ownership; no save fields leave this function.
 begin select public.tb_current_guild_hero()->>'id' into selected;
 exception when others then selected:=null; end;
 if selected is not null and selected=p_character_id then
   select * into m from public.tb_guild_members where user_id=uid and character_id=selected and left_at is null;
 end if;
 select * into entry from tb_league_private.entries e where e.week=w and e.user_id=uid;
 with scored as (
   select e.*, row_number() over(partition by e.guild_id order by e.score desc,e.scored_at,e.user_id) slot
   from tb_league_private.entries e where e.week=w and e.score is not null
 ), ranked as (
   select guild_id,sum(score)::integer points,count(*)::integer players,(array_agg(guild_name order by enrolled_at,user_id))[1] name,
    (array_agg(guild_tag order by enrolled_at,user_id))[1] tag
   from scored where slot<=10 group by guild_id
 ), positions as (
   select *,rank() over(order by points desc)::integer place from ranked
 )
 select coalesce(jsonb_agg(jsonb_build_object('rank',place,'name',name,'tag',tag,'points',points,'players',players,'isMine',guild_id is not distinct from m.guild_id) order by place,guild_id),'[]'::jsonb) into board
 from (select * from positions order by place,guild_id limit 100) x;
 with scored as (
   select e.*,row_number() over(partition by e.guild_id order by e.score desc,e.scored_at,e.user_id) slot
   from tb_league_private.entries e where e.week=w-7 and e.score is not null
 ), totals as (
   select guild_id,sum(score)::integer points,count(*)::integer players,
     (array_agg(guild_name order by enrolled_at,user_id))[1] name,(array_agg(guild_tag order by enrolled_at,user_id))[1] tag
   from scored where slot<=10 group by guild_id
 ), places as (select *,rank() over(order by points desc)::integer place from totals)
 select coalesce(jsonb_agg(jsonb_build_object('rank',place,'name',name,'tag',tag,'points',points,'players',players) order by place,guild_id),'[]'::jsonb) into previous
 from (select * from places order by place,guild_id limit 10) x;
 result:=jsonb_build_object('weekStart',to_char(w,'YYYY-MM-DD'),'endAt',((w+7)::timestamp at time zone 'UTC'),'serverNow',ts,'rows',board,'previous',previous,
 'canEnroll',(entry.user_id is null and m.id is not null and exists(select from public.tb_guilds g where g.id=m.guild_id)),
 'enrolled',entry.user_id is not null,
 'lockedElsewhere',(entry.user_id is not null and (entry.membership_id is distinct from m.id or entry.character_id is distinct from selected)),
 'myScore',case when entry.membership_id=m.id and entry.character_id=selected then entry.score else null end,
 'verification','server_replayed_weekly_ranked','maxPlayers',10);
 return result;
end $$;

create or replace function tb_league_private.enroll(p_character_id text,p_week date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); w date:=tb_weekly_private.week(); selected text; m public.tb_guild_members%rowtype; g public.tb_guilds%rowtype; entry tb_league_private.entries%rowtype;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if p_character_id is null or char_length(p_character_id) not between 1 and 128 then raise exception 'INVALID_HERO' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,281305));
 if p_week is distinct from w or tb_weekly_private.week() is distinct from w then raise exception 'LEAGUE_WEEK_CHANGED' using errcode='22023';end if;
 perform 1 from public.player_saves where user_id=uid for share;
 select public.tb_current_guild_hero()->>'id' into selected;
 if selected is distinct from p_character_id then raise exception 'GUILD_HERO_SYNC' using errcode='22023';end if;
 select * into m from public.tb_guild_members where user_id=uid and character_id=selected and left_at is null for share;
 if not found then raise exception 'NOT_IN_GUILD' using errcode='42501';end if;
 select * into entry from tb_league_private.entries where week=w and user_id=uid;
 if found then
   if entry.membership_id<>m.id or entry.character_id<>selected then raise exception 'LEAGUE_ALREADY_BOUND' using errcode='22023';end if;
   return tb_league_private.snapshot(selected);
 end if;
 select * into g from public.tb_guilds where id=m.guild_id for share;
 if not found then raise exception 'LEAGUE_GUILD_UNAVAILABLE' using errcode='22023';end if;
 if tb_weekly_private.week() is distinct from w then raise exception 'LEAGUE_WEEK_CHANGED' using errcode='22023';end if;
 insert into tb_league_private.entries(week,user_id,guild_id,membership_id,character_id,guild_name,guild_tag)
 values(w,uid,g.id,m.id,selected,g.name,g.tag);
 return tb_league_private.snapshot(selected);
end $$;

create or replace function tb_league_private.credit()
returns trigger language plpgsql security definer set search_path='' as $$
declare entry tb_league_private.entries%rowtype; v_score integer; result jsonb; ts timestamptz:=clock_timestamp();
begin
 -- This trigger only consumes an authenticated action's accepted trace, not
 -- the old "best_score" (which can come from before league registration).
 if auth.uid() is distinct from new.user_id or new.ruleset<>2 or new.week is distinct from tb_weekly_private.week()
 or jsonb_array_length(new.trace)<>jsonb_array_length(old.trace)+1 or new.attempt<>old.attempt then return new;end if;
 select * into entry from tb_league_private.entries e where e.week=new.week and e.user_id=new.user_id;
 if not found or new.started_at<entry.enrolled_at then return new;end if;
 -- Membership receipt must still be active, even after switching heroes.
 -- Registration binds an account's one contribution; the fixed puzzle itself
 -- does not depend on hero, account gear, stats or paid currency.
 perform 1 from public.tb_guild_members where id=entry.membership_id and guild_id=entry.guild_id
 and user_id=entry.user_id and character_id=entry.character_id and left_at is null for share;
 if not found then return new;end if;
 result:=tb_weekly_private.replay(new.week,new.trace);
 if result->>'outcome' <> 'win' then return new;end if;
 v_score:=(result->>'score')::integer;
 if v_score is not null and tb_weekly_private.week()=new.week then
  update tb_league_private.entries e set score=greatest(e.score,v_score),scored_at=ts
  where e.week=new.week and e.user_id=new.user_id and (e.score is null or e.score<v_score);
 end if;
 return new;
end $$;
create trigger tb_league_ranked_credit after update of trace on tb_weekly_private.attempts
for each row execute function tb_league_private.credit();

-- Season vote uses the same fixed UTC 30-day epoch as season ranking. Votes
-- are immutable per account and target the NEXT season only. Results never
-- mutate current runs, modifier pools, rewards or saves. A closed winner is
-- read by the client when creating a future run of that exact season.
create table tb_league_private.season_votes (
 season_id bigint not null check(season_id>0),
 user_id uuid not null references auth.users(id) on delete cascade,
 choice text not null check(choice in ('swift_enemies','double_elites','boss_no_heal','cursed_levels')),
 voted_at timestamptz not null default clock_timestamp(),
 primary key(season_id,user_id)
);
create index tb_season_vote_tally on tb_league_private.season_votes(season_id,choice);
alter table tb_league_private.season_votes enable row level security;
create table tb_league_private.poll_results (
 season_id bigint primary key, tally jsonb not null, finalized_at timestamptz not null default clock_timestamp()
);
alter table tb_league_private.poll_results enable row level security;
revoke all on tb_league_private.season_votes,tb_league_private.poll_results from public,anon,authenticated;

create or replace function tb_league_private.season_id() returns bigint language sql volatile set search_path='' as $$
 select floor(extract(epoch from clock_timestamp())/2592000)::bigint
$$;
create or replace function tb_league_private.poll_tally(p_id bigint)
returns jsonb language sql stable set search_path='' as $$
 with choices(choice) as (values ('swift_enemies'),('double_elites'),('boss_no_heal'),('cursed_levels')),
 tally as (select c.choice,count(v.choice)::integer votes from choices c left join tb_league_private.season_votes v on v.season_id=p_id and v.choice=c.choice group by c.choice)
 select jsonb_build_object('seasonId',p_id,'total',(select sum(votes) from tally),
 'rows',(select jsonb_agg(jsonb_build_object('choice',choice,'votes',votes) order by choice) from tally),
 'leaders',coalesce((select jsonb_agg(choice order by choice) from tally where votes>0 and votes=(select max(votes) from tally)),'[]'::jsonb))
$$;
-- Freeze aggregate results only, with no voter identifiers, at first read
-- after cutoff; subsequent deletion of an account cannot change a closed tally.
create or replace function tb_league_private.finalize_poll(p_id bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare answer jsonb; winner text;
begin
 perform pg_advisory_xact_lock(281307,p_id::integer);
 if p_id>tb_league_private.season_id() then raise exception 'POLL_OPEN' using errcode='22023';end if;
 select tally into answer from tb_league_private.poll_results where season_id=p_id;
 if found then return answer;end if;
 answer:=tb_league_private.poll_tally(p_id);
 -- Ties are resolved by the public order of the four curated choices.
 -- An empty poll preserves existing season selection.
 select id into winner from jsonb_array_elements_text(answer->'leaders') as leader(id)
 order by case id when 'swift_enemies' then 1 when 'double_elites' then 2 when 'boss_no_heal' then 3 else 4 end limit 1;
 answer:=answer||jsonb_build_object('selectedChoice',winner);
 insert into tb_league_private.poll_results(season_id,tally) values(p_id,answer);
 return answer;
end $$;
create or replace function tb_league_private.vote_eligible(p_uid uuid)
returns boolean language sql stable security definer set search_path='' as $$
 -- Require a real cloud account with at least one saved class hero that has
 -- reached floor 10. Only eligibility depends on the cloud snapshot.
 select auth.uid()=p_uid and exists(
 select from public.player_saves p
 cross join lateral jsonb_array_elements(case when jsonb_typeof((p.save_data#>>'{keys,tb-rpg-v2}')::jsonb->'characters')='array'
 then (p.save_data#>>'{keys,tb-rpg-v2}')::jsonb->'characters' else '[]'::jsonb end) h
 where p.user_id=p_uid and h->>'classId' in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')
 and char_length(h->>'id') between 1 and 128 and case when (h#>>'{progress,highestEver}')~'^[0-9]{1,3}$' then (h#>>'{progress,highestEver}')::integer between 10 and 250 else false end)
$$;
create or replace function tb_league_private.poll_status()
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();sid bigint:=tb_league_private.season_id();vote text;eligible boolean:=false;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 select choice into vote from tb_league_private.season_votes where season_id=sid+1 and user_id=uid;
 begin eligible:=tb_league_private.vote_eligible(uid);exception when others then eligible:=false;end;
 return jsonb_build_object('seasonId',sid+1,'closeAt',to_timestamp((sid+1)*2592000),'serverNow',clock_timestamp(),'myVote',vote,'eligible',coalesce(eligible,false),
 'current',tb_league_private.poll_tally(sid+1),'previous',tb_league_private.finalize_poll(sid),'application','next_season');
end $$;
create or replace function tb_league_private.vote(p_season_id bigint,p_choice text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();sid bigint;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if p_choice is null or p_choice not in ('swift_enemies','double_elites','boss_no_heal','cursed_levels') then raise exception 'INVALID_CHOICE' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,281306));
 sid:=tb_league_private.season_id()+1;
 perform pg_advisory_xact_lock(281307,sid::integer);
 if p_season_id is distinct from sid or tb_league_private.season_id()+1<>sid then raise exception 'POLL_CLOSED' using errcode='22023';end if;
 if exists(select from tb_league_private.season_votes where season_id=sid and user_id=uid) then raise exception 'ALREADY_VOTED' using errcode='22023';end if;
 if not coalesce(tb_league_private.vote_eligible(uid),false) then raise exception 'POLL_NOT_ELIGIBLE' using errcode='42501';end if;
 if tb_league_private.season_id()+1<>sid then raise exception 'POLL_CLOSED' using errcode='22023';end if;
 insert into tb_league_private.season_votes(season_id,user_id,choice) values(sid,uid,p_choice);
 return tb_league_private.poll_status();
end $$;
-- The current season is identified by the server clock. A winner is
-- returned only after the previous poll has closed and only for its target.
create or replace function tb_league_private.modifier_status()
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();sid bigint:=tb_league_private.season_id();result jsonb;
begin
 if uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 result:=tb_league_private.finalize_poll(sid);
 return jsonb_build_object('seasonId',sid,'selectedChoice',result->'selectedChoice','serverNow',clock_timestamp(),'source','closed_season_poll');
end $$;
revoke all on all functions in schema tb_league_private from public,anon,authenticated;
grant execute on function tb_league_private.snapshot(text),tb_league_private.enroll(text,date),tb_league_private.poll_status(),tb_league_private.vote(bigint,text),tb_league_private.modifier_status() to authenticated;
create or replace function public.tb_guild_league_status(p_character_id text default null)
returns jsonb language sql security invoker set search_path='' as $$select tb_league_private.snapshot(p_character_id)$$;
create or replace function public.tb_guild_league_enroll(p_character_id text,p_week date)
returns jsonb language sql security invoker set search_path='' as $$select tb_league_private.enroll(p_character_id,p_week)$$;
create or replace function public.tb_season_vote_status()
returns jsonb language sql security invoker set search_path='' as $$select tb_league_private.poll_status()$$;
create or replace function public.tb_season_vote(p_season_id bigint,p_choice text)
returns jsonb language sql security invoker set search_path='' as $$select tb_league_private.vote(p_season_id,p_choice)$$;
create or replace function public.tb_season_modifier_status()
returns jsonb language sql security invoker set search_path='' as $$select tb_league_private.modifier_status()$$;
revoke all on function public.tb_guild_league_status(text),public.tb_guild_league_enroll(text,date),public.tb_season_vote_status(),public.tb_season_vote(bigint,text),public.tb_season_modifier_status() from public,anon,authenticated;
grant execute on function public.tb_guild_league_status(text),public.tb_guild_league_enroll(text,date),public.tb_season_vote_status(),public.tb_season_vote(bigint,text),public.tb_season_modifier_status() to authenticated;
