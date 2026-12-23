-- Disposable PostgreSQL fixture only; no production data.
\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create table public.tb_friendships(user_low uuid not null references auth.users(id) on delete cascade,user_high uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now(),primary key(user_low,user_high),check(user_low<user_high));
create table public.tb_friend_requests(id uuid primary key default gen_random_uuid(),sender_id uuid not null references auth.users(id),receiver_id uuid not null references auth.users(id),created_at timestamptz not null default now(),unique(sender_id,receiver_id));
alter table public.tb_friendships enable row level security;
alter table public.tb_friend_requests enable row level security;
create policy friend_participants on public.tb_friendships for select to authenticated using(auth.uid() in (user_low,user_high));
create function public.tb_friend_remove(p_friend_id uuid) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_count integer;
begin
 if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 if p_friend_id is null or p_friend_id=v_uid then raise exception 'INVALID_TARGET' using errcode='22023'; end if;
 delete from public.tb_friendships where user_low=least(v_uid,p_friend_id) and user_high=greatest(v_uid,p_friend_id);
 get diagnostics v_count=row_count; return v_count>0;
end; $$;
revoke all on function public.tb_friend_remove(uuid) from public,anon,authenticated;
grant execute on function public.tb_friend_remove(uuid) to authenticated;
