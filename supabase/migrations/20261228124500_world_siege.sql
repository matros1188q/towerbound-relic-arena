create table public.tb_world_strikes(
 week_start date not null, player uuid not null references auth.users(id) on delete cascade,
 struck_at timestamptz not null default now(), alias text not null, power integer not null check(power between 1 and 200),
 primary key(week_start,player,struck_at)
);
alter table public.tb_world_strikes enable row level security;
revoke all on public.tb_world_strikes from public,anon,authenticated;
create or replace function public.tb_world_siege(p_hero text,p_week date default null,p_move text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); w date:=public.tb_guild_week_start(); hero jsonb; last_hit timestamptz;
 hp int; phase int; dealt int:=0; mine integer; ranks jsonb; prize boolean; sigil text;
begin
 if u is null then raise exception 'AUTH_REQUIRED';end if;
 hero:=public.tb_current_guild_hero();
 if p_hero is null or p_hero is distinct from (hero->>'id') then raise exception 'GUILD_HERO_SYNC';end if;
 if p_move is not null then
  if p_week is distinct from w or p_move not in ('fire','ice','shadow') then raise exception 'INVALID_MOVE';end if;
  perform pg_advisory_xact_lock(73249,w-date '2026-01-01');
 end if;
 select 3000-coalesce(sum(power),0),max(struck_at) filter(where player=u),coalesce(sum(power) filter(where player=u),0)
 into hp,last_hit,mine from public.tb_world_strikes where week_start=w;
 phase:=case when hp>2000 then 1 when hp>1000 then 2 else 3 end;
 sigil:=(array['ice','shadow','fire'])[phase];
 if p_move is not null and hp>0 and (last_hit is null or last_hit<=now()-interval '1 hour') then
  dealt:=least(hp,case when p_move=sigil then 150 else 90 end);
  insert into public.tb_world_strikes values(w,u,now(),left(coalesce(nullif(hero->>'name',''),'Странник'),32),dealt);
  last_hit:=now();mine:=mine+dealt;hp:=hp-dealt;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',nickname,'damage',points) order by points desc,first_strike),'[]'::jsonb) into ranks
 from (select (array_agg(alias order by struck_at desc))[1] nickname,sum(power) points,min(struck_at) first_strike
 from public.tb_world_strikes where week_start=w group by player order by points desc,first_strike limit 10) r;
 select exists(select 1 from public.tb_world_strikes where player=u group by week_start having sum(power)>=300) into prize;
 return jsonb_build_object('week',w,'hp',hp,'mine',mine,'damage',dealt,'leaders',ranks,'prize',prize,'ready',coalesce(extract(epoch from (last_hit+interval '1 hour'))*1000,0));
end $$;
revoke all on function public.tb_world_siege(text,date,text) from public,anon;
grant execute on function public.tb_world_siege(text,date,text) to authenticated;
