-- Rankings have their own rating and receipts, unaffected by saved game wallets.
-- Existing runs are kept (NULL ranked_season); they cannot pair with new league runs.
alter table public.arena_tournament_runs_v1 add column if not exists ranked_season date;
create index if not exists arena_ranked_queue_idx on public.arena_tournament_runs_v1(ranked_season,bp,queue_since) where status='queue';
create table if not exists public.arena_ranked_ratings_v1 (
 season date not null, owner uuid not null references auth.users(id) on delete cascade,
 rating integer not null default 1000 check(rating>=100),
 display_name text not null default 'Герой' check(char_length(display_name)<=24),
 wins integer not null default 0 check(wins>=0),
 losses integer not null default 0 check(losses>=0),
 draws integer not null default 0 check(draws>=0),
 primary key(season,owner)
);
create index if not exists arena_ranked_leaderboard_idx on public.arena_ranked_ratings_v1(season,rating desc,wins desc,owner);
create table if not exists public.arena_ranked_receipts_v1 (
 match_id uuid primary key references public.arena_tournament_matches_v1(id) on delete cascade,
 season date not null, rating_a integer not null, rating_b integer not null,
 delta_a integer not null, delta_b integer not null, created_at timestamptz not null default now()
);
alter table public.arena_ranked_ratings_v1 enable row level security;
alter table public.arena_ranked_receipts_v1 enable row level security;
revoke all on public.arena_ranked_ratings_v1,public.arena_ranked_receipts_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.arena_ranked_ratings_v1,public.arena_ranked_receipts_v1 to service_role;
-- Both queue rows CAS locked. Match mode and season are verified against durable rows.
create or replace function public.arena_tournament_pair_v1(p_a uuid,p_b uuid,p_a_rev bigint,p_b_rev bigint,p_id uuid,p_payload jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare ra public.arena_tournament_runs_v1%rowtype; rb public.arena_tournament_runs_v1%rowtype;
begin
  if p_a is null or p_a=p_b or p_id is null or p_payload is null then return false; end if;
  perform 1 from public.arena_tournament_runs_v1 r where r.owner=p_a or r.owner=p_b order by r.owner for update;
  select * into ra from public.arena_tournament_runs_v1 where owner=p_a;
  if not found or ra.status<>'queue' or ra.revision<>p_a_rev then return false; end if;
  if ra.ranked_season is not null and (p_payload->>'mode' is distinct from 'ranked' or p_payload->>'season' is distinct from to_char(ra.ranked_season,'YYYY-MM-DD')) then return false; end if;
  if ra.ranked_season is null and p_payload->>'mode' = 'ranked' then return false; end if;
  if p_b is not null then
    select * into rb from public.arena_tournament_runs_v1 where owner=p_b;
    if not found or rb.status<>'queue' or rb.revision<>p_b_rev or rb.ranked_season is distinct from ra.ranked_season or rb.bp<ceil(ra.bp*0.85) or rb.bp>floor(ra.bp*1.15) or ra.bp<ceil(rb.bp*0.85) or ra.bp>floor(rb.bp*1.15) then return false; end if;
  end if;
  insert into public.arena_tournament_matches_v1(id,owner_a,owner_b,payload) values(p_id,p_a,p_b,p_payload);
  update public.arena_tournament_runs_v1 set status='match',match_id=p_id,revision=revision+1,updated_at=now() where owner=p_a or owner=p_b;
  return true;
end $$;
revoke all on function public.arena_tournament_pair_v1(uuid,uuid,bigint,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.arena_tournament_pair_v1(uuid,uuid,bigint,bigint,uuid,jsonb) to service_role;

-- The only rating input is a finished durable match. Never accept a winner,
-- points, opponent or season supplied by a client. Lock the match first to
-- serialize retries and both participants polling the same result.
create or replace function public.arena_ranked_settle_v1(p_id uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare m public.arena_tournament_matches_v1%rowtype;
 rec public.arena_ranked_receipts_v1%rowtype;
 a public.arena_ranked_ratings_v1%rowtype; b public.arena_ranked_ratings_v1%rowtype;
 s date; winner text; v_score numeric; v_expected numeric; v_delta integer; da integer; db integer;
begin
 select * into m from public.arena_tournament_matches_v1 where id=p_id for update;
 if not found or m.owner_b is null or m.payload->>'mode' is distinct from 'ranked'
   or m.payload->>'bot' is distinct from 'false' or m.payload->'battle'->>'finished' is distinct from 'true'
   then return null; end if;
 select * into rec from public.arena_ranked_receipts_v1 where match_id=p_id;
 if found then
   return jsonb_build_object('a',jsonb_build_object('rating',rec.rating_a,'delta',rec.delta_a),
                             'b',jsonb_build_object('rating',rec.rating_b,'delta',rec.delta_b),'season',rec.season);
 end if;
 s=(m.payload->>'season')::date;
 if s is null or extract(isodow from s)<>1 then raise exception 'invalid ranked season'; end if;
 winner=m.payload->'battle'->>'winner';
 if winner is not null and winner not in ('0','1') then raise exception 'invalid ranked winner'; end if;
 v_score=case winner when '0' then 1 when '1' then 0 else 0.5 end;
 insert into public.arena_ranked_ratings_v1(season,owner) values(s,m.owner_a),(s,m.owner_b) on conflict do nothing;
 perform 1 from public.arena_ranked_ratings_v1 r where season=s and (owner=m.owner_a or owner=m.owner_b) order by owner for update;
 select * into a from public.arena_ranked_ratings_v1 where season=s and owner=m.owner_a;
 select * into b from public.arena_ranked_ratings_v1 where season=s and owner=m.owner_b;
 v_expected=1.0/(1.0+power(10.0::numeric, (b.rating-a.rating)::numeric/400.0));
 v_delta=round(24*(v_score-v_expected));
 da=greatest(100,a.rating+v_delta)-a.rating; db=greatest(100,b.rating-v_delta)-b.rating;
 update public.arena_ranked_ratings_v1 set rating=rating+da,
  display_name=left(coalesce(m.payload->'battle'->'sides'->0->'profile'->>'name','Герой'),24),
  wins=wins+coalesce((winner='0')::int,0), losses=losses+coalesce((winner='1')::int,0), draws=draws+(winner is null)::int
  where season=s and owner=m.owner_a;
 update public.arena_ranked_ratings_v1 set rating=rating+db,
  display_name=left(coalesce(m.payload->'battle'->'sides'->1->'profile'->>'name','Герой'),24),
  wins=wins+coalesce((winner='1')::int,0), losses=losses+coalesce((winner='0')::int,0), draws=draws+(winner is null)::int
  where season=s and owner=m.owner_b;
 insert into public.arena_ranked_receipts_v1(match_id,season,rating_a,rating_b,delta_a,delta_b)
 values(p_id,s,a.rating+da,b.rating+db,da,db);
 return jsonb_build_object('a',jsonb_build_object('rating',a.rating+da,'delta',da),
                           'b',jsonb_build_object('rating',b.rating+db,'delta',db),'season',s);
end $$;
revoke all on function public.arena_ranked_settle_v1(uuid) from public,anon,authenticated;
grant execute on function public.arena_ranked_settle_v1(uuid) to service_role;
