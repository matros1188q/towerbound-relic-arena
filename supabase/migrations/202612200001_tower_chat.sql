-- Tower chat hub: world and general channels plus private messages.
-- Guild chat keeps its existing tb_guild_snapshot / tb_guild_send_message RPCs.

create table if not exists public.tb_chat_messages (
  id bigserial primary key,
  channel text not null check (channel in ('world','general')),
  user_id uuid not null default auth.uid(),
  nickname text not null default 'Игрок',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists tb_chat_messages_channel_idx on public.tb_chat_messages (channel, id desc);
create index if not exists tb_chat_messages_user_idx on public.tb_chat_messages (user_id, channel, created_at desc);
alter table public.tb_chat_messages enable row level security;
revoke all on table public.tb_chat_messages from public, anon, authenticated;

create table if not exists public.tb_private_messages (
  id bigserial primary key,
  sender_id uuid not null,
  recipient_id uuid not null,
  sender_name text not null default 'Игрок',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists tb_private_messages_sender_idx on public.tb_private_messages (sender_id, recipient_id, id desc);
create index if not exists tb_private_messages_recipient_idx on public.tb_private_messages (recipient_id, sender_id, id desc);
alter table public.tb_private_messages enable row level security;
revoke all on table public.tb_private_messages from public, anon, authenticated;

create or replace function public.tb_chat_nickname(p_uid uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(nullif(trim((select nickname from public.leaderboard where user_id = p_uid)), ''), 'Игрок');
$$;

create or replace function public.tb_chat_send(p_channel text, p_body text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_last timestamptz;
  v_nick text;
  v_id bigint;
  v_at timestamptz;
  v_cooldown integer;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_channel not in ('world', 'general') then raise exception 'CHAT_CHANNEL' using errcode = '22023'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then raise exception 'CHAT_LENGTH' using errcode = '22023'; end if;
  v_cooldown := case when p_channel = 'general' then 10 else 3 end;
  select max(created_at) into v_last from public.tb_chat_messages where channel = p_channel and user_id = v_uid;
  if v_last is not null and now() - v_last < make_interval(secs => v_cooldown) then
    raise exception 'CHAT_COOLDOWN' using errcode = 'P0001';
  end if;
  v_nick := public.tb_chat_nickname(v_uid);
  insert into public.tb_chat_messages (channel, user_id, nickname, body)
  values (p_channel, v_uid, v_nick, v_body)
  returning id, created_at into v_id, v_at;
  return jsonb_build_object('id', v_id, 'channel', p_channel, 'user_id', v_uid, 'nickname', v_nick, 'body', v_body, 'created_at', v_at);
end; $$;

create or replace function public.tb_chat_history(p_channel text, p_limit integer default 60) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_limit integer := greatest(1, least(coalesce(p_limit, 60), 200));
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_channel not in ('world', 'general') then raise exception 'CHAT_CHANNEL' using errcode = '22023'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', t.id, 'channel', t.channel, 'user_id', t.user_id, 'nickname', t.nickname, 'body', t.body, 'created_at', t.created_at) order by t.id)
    from (
      select id, channel, user_id, nickname, body, created_at
      from public.tb_chat_messages
      where channel = p_channel
      order by id desc
      limit v_limit
    ) t
  ), '[]'::jsonb);
end; $$;

create or replace function public.tb_pm_send(p_to uuid, p_body text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_nick text;
  v_id bigint;
  v_at timestamptz;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_to is null or p_to = v_uid then raise exception 'PM_TARGET' using errcode = '22023'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then raise exception 'CHAT_LENGTH' using errcode = '22023'; end if;
  v_nick := public.tb_chat_nickname(v_uid);
  insert into public.tb_private_messages (sender_id, recipient_id, sender_name, body)
  values (v_uid, p_to, v_nick, v_body)
  returning id, created_at into v_id, v_at;
  return jsonb_build_object('id', v_id, 'sender_id', v_uid, 'sender_name', v_nick, 'body', v_body, 'created_at', v_at);
end; $$;

create or replace function public.tb_pm_history(p_other uuid, p_limit integer default 80) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
  v_limit integer := greatest(1, least(coalesce(p_limit, 80), 200));
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  if p_other is null then raise exception 'PM_TARGET' using errcode = '22023'; end if;
  update public.tb_private_messages set read_at = now()
   where recipient_id = v_uid and sender_id = p_other and read_at is null;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', t.id, 'sender_id', t.sender_id, 'sender_name', t.sender_name, 'body', t.body, 'created_at', t.created_at) order by t.id)
    from (
      select id, sender_id, sender_name, body, created_at
      from public.tb_private_messages
      where (sender_id = v_uid and recipient_id = p_other) or (sender_id = p_other and recipient_id = v_uid)
      order by id desc
      limit v_limit
    ) t
  ), '[]'::jsonb);
end; $$;

create or replace function public.tb_pm_threads() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'user_id', x.peer,
      'nickname', coalesce(nullif(trim(l.nickname), ''), nullif(trim(x.peer_name), ''), 'Игрок'),
      'last_body', x.last_body,
      'last_at', x.last_at,
      'unread', x.unread
    ) order by x.last_at desc)
    from (
      select p.peer, lm.body as last_body, lm.created_at as last_at,
        (select m2.sender_name from public.tb_private_messages m2 where m2.sender_id = p.peer order by m2.id desc limit 1) as peer_name,
        (select count(*) from public.tb_private_messages u where u.sender_id = p.peer and u.recipient_id = v_uid and u.read_at is null)::integer as unread
      from (
        select case when sender_id = v_uid then recipient_id else sender_id end as peer, max(id) as last_id
        from public.tb_private_messages
        where sender_id = v_uid or recipient_id = v_uid
        group by 1
      ) p
      join public.tb_private_messages lm on lm.id = p.last_id
    ) x
    left join public.leaderboard l on l.user_id = x.peer
  ), '[]'::jsonb);
end; $$;

revoke all on function public.tb_chat_nickname(uuid) from public, anon;
revoke all on function public.tb_chat_send(text, text) from public, anon;
revoke all on function public.tb_chat_history(text, integer) from public, anon;
revoke all on function public.tb_pm_send(uuid, text) from public, anon;
revoke all on function public.tb_pm_history(uuid, integer) from public, anon;
revoke all on function public.tb_pm_threads() from public, anon;
grant execute on function public.tb_chat_send(text, text) to authenticated;
grant execute on function public.tb_chat_history(text, integer) to authenticated;
grant execute on function public.tb_pm_send(uuid, text) to authenticated;
grant execute on function public.tb_pm_history(uuid, integer) to authenticated;
grant execute on function public.tb_pm_threads() to authenticated;
