-- Read-only weekly public guild leaderboard. No changes to guild raids,
-- rewards, membership, player saves, or existing policies/grants.
-- Guild discovery currently exposes open guilds only; this list preserves
-- that boundary. Inactive guilds with no active member are excluded.
create schema if not exists tb_guild_rank_private;
revoke all on schema tb_guild_rank_private from public, anon, authenticated;
grant usage on schema tb_guild_rank_private to authenticated;

create or replace function tb_guild_rank_private.weekly_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  week date := public.tb_guild_week_start(now());
  result jsonb;
begin
  if viewer is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;
  -- Only aggregate public guild data; never return member UUIDs, names,
  -- personal class-task rows, private saves, wallet data or chat.
  with active_members as (
    select m.guild_id, count(*)::integer as members,
           bool_or(m.user_id = viewer) as is_mine
    from public.tb_guild_members m
    where m.left_at is null
    group by m.guild_id
  ),
  completed as (
    select t.guild_id, count(*)::integer as task_count
    from public.tb_guild_class_tasks t
    where t.week_start = week and t.completed_at is not null
    group by t.guild_id
  ),
  scored as (
    select g.id, g.name, g.tag, g.created_at, m.members, m.is_mine,
           coalesce(c.task_count, 0) as completed_tasks,
           case
             when b.max_hp > 0 then greatest(0, least(10000,
               floor((b.max_hp::numeric - coalesce(b.hp,b.max_hp)::numeric) * 10000 / b.max_hp)))::integer
             else 0
           end as progress_bps
    from public.tb_guilds g
    join active_members m on m.guild_id = g.id
    left join public.tb_guild_boss_weeks b
      on b.guild_id = g.id and b.week_start = week
    left join completed c on c.guild_id = g.id
    where g.is_open
  ),
  ranked as (
    select s.*, row_number() over (
      order by s.progress_bps desc, s.completed_tasks desc,
               s.created_at asc, s.id asc
    ) as rank
    from scored s
  ),
  public_rows as (
    select rank, is_mine, jsonb_build_object(
      'rank', rank, 'name', name, 'tag', tag, 'members', members,
      'progressBps', progress_bps, 'completedTasks', completed_tasks,
      'isMine', is_mine
    ) as entry
    from ranked
  )
  select jsonb_build_object(
    'verification', 'guild_week_receipts_not_anticheat',
    'weekStart', to_char(week, 'YYYY-MM-DD'),
    'total', (select count(*) from public_rows),
    'rows', coalesce((select jsonb_agg(entry order by rank)
                      from public_rows where rank <= 100), '[]'::jsonb),
    'mine', (select entry from public_rows where is_mine limit 1)
  ) into result;
  return result;
end;
$$;
revoke all on function tb_guild_rank_private.weekly_status() from public, anon, authenticated;
grant execute on function tb_guild_rank_private.weekly_status() to authenticated;

-- Public PostgREST RPC is invoker-only. The narrowly scoped aggregate helper
-- lives in its dedicated non-API schema and authorizes auth.uid() itself.
create or replace function public.tb_guild_rank_status()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select tb_guild_rank_private.weekly_status();
$$;
revoke all on function public.tb_guild_rank_status() from public, anon, authenticated;
grant execute on function public.tb_guild_rank_status() to authenticated;
