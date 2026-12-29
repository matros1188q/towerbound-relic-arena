create schema tb_hearth;
revoke all on schema tb_hearth from public, anon, authenticated;
create table tb_hearth.homes(
 owner uuid primary key references auth.users(id) on delete cascade,
 layout jsonb not null);
create table tb_hearth.visits(
 host uuid references tb_hearth.homes(owner) on delete cascade,
 visitor uuid not null,
 lo uuid generated always as (least(host,visitor)) stored,
 hi uuid generated always as (greatest(host,visitor)) stored,
 liked timestamptz, note integer check(note between 1 and 6), written timestamptz,
 primary key(host,visitor),
 foreign key(lo,hi) references public.tb_friendships(user_low,user_high) on delete cascade);
create index visits_pair on tb_hearth.visits(lo,hi);
alter table tb_hearth.homes enable row level security;
alter table tb_hearth.visits enable row level security;
revoke all on all tables in schema tb_hearth from public,anon,authenticated;

create function public.tb_hearth_social(p_user uuid,p_action text,p_host uuid default null,p_layout jsonb default null,p_note integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 start_at timestamptz:=date_trunc('week',now() at time zone 'UTC') at time zone 'UTC';
 a jsonb; seen int[]:='{}'; result jsonb;
begin
 if me is null or me is distinct from p_user then raise exception 'AUTH_REQUIRED'; end if;
 if p_action='publish' then
  if p_layout is null or octet_length(p_layout::text)>4000 or jsonb_typeof(p_layout)<>'object'
   or p_layout- 'items'- 'rank'<>'{}'::jsonb or not(p_layout ?& array['rank','items'])
   or jsonb_typeof(p_layout->'rank')<>'number' or (p_layout->>'rank') !~ '^[0-4]$'
   or jsonb_typeof(p_layout->'items')<>'array' or jsonb_array_length(p_layout->'items')>45
   then raise exception 'BAD_LAYOUT'; end if;
  for a in select value from jsonb_array_elements(p_layout->'items') loop
   if a::text !~ '^\[[0-9]{1,3}, [0-4], [0-9]{1,3}, [0-9]{1,3}\]$'
    or (a->>0)::int>=160 or (a->>0)::int=any(seen) or (a->>1)::int>(p_layout->>'rank')::int
    or (a->>2)::int>100 or (a->>3)::int>100 then raise exception 'BAD_LAYOUT'; end if;
   seen:=array_append(seen,(a->>0)::int);
  end loop;
  insert into tb_hearth.homes values(me,p_layout) on conflict(owner) do update set layout=excluded.layout;
 elsif p_action='hide' then
  delete from tb_hearth.homes where owner=me;
 elsif p_action in ('open','like','unlike','note','erase') then
  perform 1 from public.tb_friendships where user_low=least(me,p_host) and user_high=greatest(me,p_host) for key share;
  if not found or p_host is null or me=p_host then raise exception 'FRIENDS_ONLY'; end if;
  perform 1 from tb_hearth.homes where owner=p_host for key share;
  if not found then raise exception 'CLOSED'; end if;
  if p_action='like' then
   insert into tb_hearth.visits(host,visitor,liked) values(p_host,me,now())
    on conflict(host,visitor) do update set liked=excluded.liked where visits.liked is null or visits.liked<start_at;
  elsif p_action='unlike' then
   update tb_hearth.visits set liked=null where host=p_host and visitor=me;
  elsif p_action='note' then
   if p_note is null or p_note not between 1 and 6 then raise exception 'BAD_NOTE'; end if;
   insert into tb_hearth.visits(host,visitor,note,written) values(p_host,me,p_note,now())
    on conflict(host,visitor) do update set note=excluded.note,written=excluded.written;
  elsif p_action='erase' then
   update tb_hearth.visits set note=null,written=null where host=p_host and visitor=me;
  end if;
  return (select jsonb_build_object('layout',h.layout,'liked',coalesce(v.liked>=start_at,false),'note',v.note)
    from tb_hearth.homes h left join tb_hearth.visits v on v.host=h.owner and v.visitor=me where h.owner=p_host);
 elsif p_action is distinct from 'list' then raise exception 'BAD_ACTION';
 end if;
 with circle as (
  select me id union all select case when user_low=me then user_high else user_low end from public.tb_friendships where me in(user_low,user_high)
 ), scores as (
  select c.id,coalesce(l.nickname,'Игрок') nickname,(select count(*) from tb_hearth.visits where host=c.id and liked>=start_at) likes
  from circle c join tb_hearth.homes h on h.owner=c.id left join public.leaderboard l on l.user_id=c.id
 )
 select jsonb_build_object('board',coalesce((select jsonb_agg(s order by likes desc,id) from scores s),'[]'::jsonb),
 'book',coalesce((select jsonb_agg(jsonb_build_object('nickname',coalesce(l.nickname,'Игрок'),'note',v.note) order by v.written desc)
 from tb_hearth.visits v left join public.leaderboard l on l.user_id=v.visitor where v.host=me and v.note is not null),'[]'::jsonb)) into result;
 return result;
end $$;
revoke all on function public.tb_hearth_social(uuid,text,uuid,jsonb,integer) from public,anon;
grant execute on function public.tb_hearth_social(uuid,text,uuid,jsonb,integer) to authenticated;