-- Capture every durable player_saves revision, including direct writes from
-- friend gifting and guild wallet/reward RPCs that do not call save_player_game.
-- The trigger runs in the same transaction as the save mutation, so a failed
-- history write also rolls back the originating inventory/currency operation.

create schema if not exists private;

create or replace function private.capture_player_save_history()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $function$
begin
  if tg_op = 'INSERT' then
    if new.user_id is null or new.revision is null or new.revision < 1 then
      raise exception 'INVALID_PLAYER_SAVE_REVISION' using errcode = '22023';
    end if;

    insert into public.player_save_history (user_id, revision, save_data, updated_at)
    values (new.user_id, new.revision, new.save_data, coalesce(new.updated_at, pg_catalog.now()))
    on conflict (user_id, revision) do nothing;

    delete from public.player_save_history h
    where h.user_id = new.user_id
      and h.revision not in (
        select keep.revision
        from public.player_save_history keep
        where keep.user_id = new.user_id
        order by keep.revision desc
        limit 25
      );

    return new;
  end if;

  if new.user_id is distinct from old.user_id then
    raise exception 'PLAYER_SAVE_OWNER_IMMUTABLE' using errcode = '22023';
  end if;

  if new.save_data is not distinct from old.save_data
     and new.revision is not distinct from old.revision then
    return new;
  end if;

  if old.revision is null or new.revision is null
     or new.revision <> old.revision + 1 then
    raise exception 'SAVE_REVISION_REQUIRED' using errcode = '22023';
  end if;

  -- Save the pre-mutation state and the resulting state. Existing explicit
  -- inserts in save_player_game remain safe because the history PK is unique.
  insert into public.player_save_history (user_id, revision, save_data, updated_at)
  values (old.user_id, old.revision, old.save_data, coalesce(old.updated_at, pg_catalog.now()))
  on conflict (user_id, revision) do nothing;

  insert into public.player_save_history (user_id, revision, save_data, updated_at)
  values (new.user_id, new.revision, new.save_data, coalesce(new.updated_at, pg_catalog.now()))
  on conflict (user_id, revision) do nothing;

  delete from public.player_save_history h
  where h.user_id = new.user_id
    and h.revision not in (
      select keep.revision
      from public.player_save_history keep
      where keep.user_id = new.user_id
      order by keep.revision desc
      limit 25
    );

  return new;
end;
$function$;

revoke all on function private.capture_player_save_history() from public, anon, authenticated, service_role;

drop trigger if exists player_saves_capture_history on public.player_saves;
create trigger player_saves_capture_history
after insert or update of user_id, save_data, revision
on public.player_saves
for each row
execute function private.capture_player_save_history();

comment on function private.capture_player_save_history() is
  'Stores current and previous player_saves revisions for all writers; keeps the latest 25 snapshots per player.';

-- Backfill the currently active revision for existing players. Older gaps
-- cannot be reconstructed, but every current save becomes a recoverable point.
insert into public.player_save_history (user_id, revision, save_data, updated_at)
select ps.user_id, ps.revision, ps.save_data, coalesce(ps.updated_at, now())
from public.player_saves ps
on conflict (user_id, revision) do nothing;
