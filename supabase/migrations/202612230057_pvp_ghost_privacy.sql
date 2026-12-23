-- Roadmap 57: deployment DRAFT, not executed.
-- On the dedicated Towerbound database, create a migration via Supabase CLI and review
-- this transaction. No saves, ratings, existing ghost rows, or public leaderboard deleted.
-- Old raw ghost rows become owner-only; old clients cannot publish new raw builds.
begin;
create or replace function public.tb_pvp_ghost_build_valid(payload jsonb)
returns boolean language sql immutable security invoker
set search_path = ''
as $$
 select case
  when pg_catalog.jsonb_typeof(payload)='object'
   and pg_catalog.octet_length(payload::text)<=512
   and payload ?& array['version','visibility','branch','deckScore','skillScore']::text[]
   and (payload-array['version','visibility','branch','deckScore','skillScore']::text[])='{}'::jsonb
   and payload->'version'='1'::jsonb
   and pg_catalog.jsonb_typeof(payload->'visibility')='string'
   and payload->>'visibility' in ('public','hidden')
   and (payload->'branch'='null'::jsonb or (
     pg_catalog.jsonb_typeof(payload->'branch')='string' and payload->>'branch' in (
       'bleed','poison','execution','exorcism','healing','buffs','fire_dragon','ice_dragon','black_dragon',
       'fists','greatsword','wand_shield','darkness','water','earth','dual_swords','sword_shield','rapier',
       'spirits','dark_gods','nature'
     )
   ))
   and pg_catalog.jsonb_typeof(payload->'deckScore')='number'
   and pg_catalog.jsonb_typeof(payload->'skillScore')='number'
  then (payload->>'deckScore')::numeric between 0 and 10000
   and (payload->>'skillScore')::numeric between 0 and 1000
  else false
 end
$$;
revoke all on function public.tb_pvp_ghost_build_valid(jsonb) from public, anon, authenticated;
grant execute on function public.tb_pvp_ghost_build_valid(jsonb) to authenticated;

alter table public.pvp_ghosts enable row level security;
drop policy if exists "Authenticated players can discover active ghosts" on public.pvp_ghosts;
drop policy if exists "Owners or consenting canonical ghost rows" on public.pvp_ghosts;
create policy "Owners or consenting canonical ghost rows"
 on public.pvp_ghosts for select to authenticated using (
  (select auth.uid())=user_id
  or (
   expires_at > pg_catalog.now()
   and expires_at <= pg_catalog.now()+interval '7 days 5 minutes'
   and public.tb_pvp_ghost_build_valid(build)
   and build->>'visibility'='public'
   and class in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')
  )
 );

drop policy if exists "Players can publish their own ghost" on public.pvp_ghosts;
create policy "Players can publish their own ghost" on public.pvp_ghosts
 for insert to authenticated with check (
  (select auth.uid())=user_id
  and public.tb_pvp_ghost_build_valid(build)
  and (
   (build->>'visibility'='public' and class in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')
    and expires_at > pg_catalog.now() and expires_at <= pg_catalog.now()+interval '7 days 5 minutes')
   or (build->>'visibility'='hidden' and expires_at <= pg_catalog.now()+interval '5 minutes')
  )
 );

drop policy if exists "Players can update their own ghost" on public.pvp_ghosts;
create policy "Players can update their own ghost" on public.pvp_ghosts
 for update to authenticated using ((select auth.uid())=user_id)
 with check (
  (select auth.uid())=user_id
  and public.tb_pvp_ghost_build_valid(build)
  and (
   (build->>'visibility'='public' and class in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')
    and expires_at > pg_catalog.now() and expires_at <= pg_catalog.now()+interval '7 days 5 minutes')
   or (build->>'visibility'='hidden' and expires_at <= pg_catalog.now()+interval '5 minutes')
  )
 );
-- Keep existing explicit authenticated select/insert/update; no anon/new grants to rows.
revoke all on public.pvp_ghosts from anon;
comment on table public.pvp_ghosts is
 'Owner-private legacy rows or explicit seven-day public bounded aggregate builds; only canonical opted-in rows are discoverable by other authenticated users. Client-reported snapshots are not anti-cheat verified.';
commit;
