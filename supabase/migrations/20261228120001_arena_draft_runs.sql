-- Drafting is an authoritative, resumable phase of the existing ordinary arena.
-- Only service_role can see or mutate the run payload (including its seed).
-- Retain all preexisting statuses and rows; do not rewrite player or ranked data.
alter table public.arena_tournament_runs_v1
  drop constraint if exists arena_tournament_runs_v1_status_check;
alter table public.arena_tournament_runs_v1
  add constraint arena_tournament_runs_v1_status_check
  check (status in ('draft','queue','match','between','done','abandoned'));
