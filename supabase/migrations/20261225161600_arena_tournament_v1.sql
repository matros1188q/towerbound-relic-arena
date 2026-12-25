-- Private tournament records. The edge coordinator authenticates each caller and owns all writes.
create table if not exists public.arena_tournament_runs_v1 (
 owner uuid primary key references auth.users(id) on delete cascade,
 run_id uuid not null unique, character_id text not null,
 status text not null check(status in ('queue','match','between','done','abandoned')),
 bp bigint not null check(bp>0), revision bigint not null default 0,
 payload jsonb not null, match_id uuid, queue_since timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.arena_tournament_matches_v1 (
 id uuid primary key, owner_a uuid not null references auth.users(id) on delete cascade,
 owner_b uuid references auth.users(id) on delete cascade, revision bigint not null default 0,
 payload jsonb not null, updated_at timestamptz not null default now(), check(owner_b is null or owner_a<>owner_b)
);
alter table public.arena_tournament_runs_v1 enable row level security;
alter table public.arena_tournament_matches_v1 enable row level security;
revoke all on public.arena_tournament_runs_v1,public.arena_tournament_matches_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.arena_tournament_runs_v1,public.arena_tournament_matches_v1 to service_role;
create index if not exists arena_tournament_queue_v1_idx on public.arena_tournament_runs_v1(status,bp,queue_since) where status='queue';
create index if not exists arena_tournament_matches_owner_a_v1_idx on public.arena_tournament_matches_v1(owner_a);
create index if not exists arena_tournament_matches_owner_b_v1_idx on public.arena_tournament_matches_v1(owner_b);
-- CAS pairing is atomic, including the two queue rows; only the trusted edge role can call this.
create or replace function public.arena_tournament_pair_v1(p_a uuid,p_b uuid,p_a_rev bigint,p_b_rev bigint,p_id uuid,p_payload jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare ra public.arena_tournament_runs_v1%rowtype; rb public.arena_tournament_runs_v1%rowtype;
begin
  if p_a is null or p_a=p_b or p_id is null or p_payload is null then return false; end if;
  perform 1 from public.arena_tournament_runs_v1 r where r.owner=p_a or r.owner=p_b order by r.owner for update;
  select * into ra from public.arena_tournament_runs_v1 where owner=p_a;
  if not found or ra.status<>'queue' or ra.revision<>p_a_rev then return false; end if;
  if p_b is not null then
    select * into rb from public.arena_tournament_runs_v1 where owner=p_b;
    if not found or rb.status<>'queue' or rb.revision<>p_b_rev or rb.bp<ceil(ra.bp*0.85) or rb.bp>floor(ra.bp*1.15) or ra.bp<ceil(rb.bp*0.85) or ra.bp>floor(rb.bp*1.15) then return false; end if;
  end if;
  insert into public.arena_tournament_matches_v1(id,owner_a,owner_b,payload) values(p_id,p_a,p_b,p_payload);
  update public.arena_tournament_runs_v1 set status='match',match_id=p_id,revision=revision+1,updated_at=now() where owner=p_a or owner=p_b;
  return true;
end $$;
revoke all on function public.arena_tournament_pair_v1(uuid,uuid,bigint,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.arena_tournament_pair_v1(uuid,uuid,bigint,bigint,uuid,jsonb) to service_role;
