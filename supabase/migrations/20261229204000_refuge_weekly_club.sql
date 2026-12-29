alter table tb_hearth.homes add column competing boolean not null default false;
create table tb_hearth.weeks(
 owner uuid references auth.users(id) on delete cascade,
 week_start date not null, votes int not null check(votes>=0),
 primary key(week_start,owner));
create table tb_hearth.gifts(
 sender uuid references auth.users(id) on delete cascade,
 recipient uuid references auth.users(id) on delete cascade,
 day date not null, kind int not null check(kind between 1 and 3),
 primary key(sender,recipient,day),check(sender<>recipient));
create index gifts_mail on tb_hearth.gifts(recipient,day desc);
alter table tb_hearth.weeks enable row level security;
alter table tb_hearth.gifts enable row level security;
revoke all on tb_hearth.weeks,tb_hearth.gifts from public,anon,authenticated;

create function tb_hearth.score() returns trigger language plpgsql security definer set search_path='' as $$
declare
 h uuid; w date:=date_trunc('week',now() at time zone 'UTC')::date;
begin
 if tg_table_name='homes' then h:=coalesce(new.owner,old.owner);
 else h:=coalesce(new.host,old.host);end if;
 perform 1 from tb_hearth.homes where owner=h and competing for no key update;
 if found then
  insert into tb_hearth.weeks(owner,week_start,votes)
  select h,w,count(*) from tb_hearth.visits where host=h and liked>=(w::timestamp at time zone 'UTC')
  on conflict(week_start,owner) do update set votes=excluded.votes;
 else delete from tb_hearth.weeks where week_start=w and owner=h; end if;
 return null;
end $$;
revoke all on function tb_hearth.score() from public,anon,authenticated;
create trigger score_home after update of competing or delete on tb_hearth.homes for each row execute function tb_hearth.score();
create trigger score_visit after insert or update of liked or delete on tb_hearth.visits for each row execute function tb_hearth.score();

create function public.tb_hearth_club(p_user uuid,p_action text,p_host uuid default null,p_layout jsonb default null,p_note integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); today date:=(now() at time zone 'UTC')::date;
 w date:=date_trunc('week',now() at time zone 'UTC')::date; base jsonb; extra jsonb;
begin
 if me is null or me is distinct from p_user then raise exception 'AUTH_REQUIRED'; end if;
 if p_action in ('join','leave') then
  update tb_hearth.homes set competing=(p_action='join') where owner=me;
  if not found then raise exception 'CLOSED';end if;
  base:=public.tb_hearth_social(me,'list');
 elsif p_action='gift' then
  base:=public.tb_hearth_social(me,'open',p_host);
  if p_note is null or p_note not between 1 and 3 then raise exception 'BAD_GIFT';end if;
  insert into tb_hearth.gifts values(me,p_host,today,p_note) on conflict do nothing;
 else base:=public.tb_hearth_social(me,p_action,p_host,p_layout,p_note);
 end if;
 if p_action in ('gift','open','note','erase','like','unlike') then
  return base||jsonb_build_object('sent',(select kind from tb_hearth.gifts where sender=me and recipient=p_host and day=today));
 end if;
 with entries as (
  select h.owner,coalesce(t.votes,0) votes from tb_hearth.homes h left join tb_hearth.weeks t on t.owner=h.owner and t.week_start=w where h.competing
 ), ranked as (
  select owner,votes,rank() over(order by votes desc) place from entries
 ), past as (
  select owner,week_start,rank() over(partition by week_start order by votes desc) place
  from tb_hearth.weeks where week_start<w and votes>0
 )
 select jsonb_build_object(
 'place',(select place from ranked where owner=me),
 'world',coalesce((select jsonb_agg(x) from (
 select r.place,r.votes,coalesce(l.nickname,'Игрок') nickname,r.owner=me mine from ranked r left join public.leaderboard l on l.user_id=r.owner order by r.place,r.owner limit 50)x),'[]'::jsonb),
 'medals',coalesce((select jsonb_agg(x) from (
 select week_start,place from past where owner=me and place<=10 order by week_start desc)x),'[]'::jsonb),
 'presents',coalesce((select jsonb_agg(x) from (
 select g.kind,g.day,case when f.user_low is null then 'Гость' else coalesce(l.nickname,'Друг') end nickname
 from tb_hearth.gifts g left join public.leaderboard l on l.user_id=g.sender
 left join public.tb_friendships f on f.user_low=least(g.sender,me) and f.user_high=greatest(g.sender,me)
 where g.recipient=me order by g.day desc,g.sender limit 30)x),'[]'::jsonb)
 ) into extra;
 return base||extra;
end $$;
revoke all on function public.tb_hearth_club(uuid,text,uuid,jsonb,integer) from public,anon;
grant execute on function public.tb_hearth_club(uuid,text,uuid,jsonb,integer) to authenticated;