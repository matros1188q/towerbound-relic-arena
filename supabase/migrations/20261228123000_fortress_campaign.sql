create table public.tb_fortress_orders(
 attempt uuid primary key references public.tb_guild_boss_attempts(id) on delete cascade,
 week_start date not null, guild_id uuid not null references public.tb_guilds(id) on delete cascade,
 stronghold int not null check(stronghold between 1 and 3), ordered_at timestamptz not null default now()
);
create index tb_orders_week on public.tb_fortress_orders(week_start,stronghold,guild_id);
create table public.tb_fortress_writs(
 week_start date not null, user_id uuid not null, character_id text not null,
 guild_id uuid not null references public.tb_guilds(id) on delete cascade,
 boon text not null check(boon in ('drop','experience','attack')),
 primary key(week_start,user_id,character_id)
);
alter table public.tb_fortress_orders enable row level security;
alter table public.tb_fortress_writs enable row level security;
revoke all on public.tb_fortress_orders,public.tb_fortress_writs from public,anon,authenticated;

create or replace function public.tb_hero_guild_front(p_character_id text,p_order int default 0,p_boon text default null,p_week date default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); w date:=public.tb_guild_week_start(); g uuid; a uuid; available int; spent int;
 forts jsonb; chosen text;
begin
 if u is null or p_character_id is null or p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC';end if;
 select guild_id into g from public.tb_guild_members where user_id=u and character_id=p_character_id and left_at is null for update;
 if g is null then raise exception 'NOT_IN_GUILD';end if;
 if (p_order<>0 or p_boon is not null) and p_week is distinct from w then raise exception 'WEEK_CHANGED';end if;
 if p_order<>0 then
  select b.id into a from public.tb_guild_boss_attempts b where b.guild_id=g and b.user_id=u and b.character_id=p_character_id and b.week_start=w and b.status='finished' and b.damage>0
   and not exists(select 1 from public.tb_fortress_orders o where o.attempt=b.id) order by b.finished_at,b.id limit 1;
  if a is null then raise exception 'NO_BANNER';end if;
  insert into public.tb_fortress_orders(attempt,week_start,guild_id,stronghold) values(a,w,g,p_order);
 end if;
 select count(*) filter(where o.attempt is null),count(o.attempt) into available,spent from public.tb_guild_boss_attempts b left join public.tb_fortress_orders o on o.attempt=b.id
 where b.guild_id=g and b.user_id=u and b.character_id=p_character_id and b.week_start=w and b.status='finished' and b.damage>0;
 if p_boon is not null then
  if spent<2 then raise exception 'MORE_BANNERS_REQUIRED';end if;
  insert into public.tb_fortress_writs values(w,u,p_character_id,g,p_boon) on conflict do nothing;
 end if;
 select boon into chosen from public.tb_fortress_writs where week_start=w and user_id=u and character_id=p_character_id and guild_id=g;
 with scores as (select stronghold,guild_id,count(*) points,min(ordered_at) first_flag from public.tb_fortress_orders where week_start=w group by 1,2)
 select jsonb_agg(jsonb_build_object('id',i,'mine',coalesce(ours.points,0),'leading',coalesce(topscore.points,0),'held',coalesce(topscore.guild_id=g,false),'owner',guild.name) order by i)
 into forts from generate_series(1,3) i left join scores ours on ours.stronghold=i and ours.guild_id=g
 left join lateral (select * from scores where stronghold=i order by points desc,first_flag,guild_id limit 1) topscore on true
 left join public.tb_guilds guild on guild.id=topscore.guild_id;
 return jsonb_build_object('guild',g,'week',w,'until',extract(epoch from ((w+7)::timestamp at time zone 'Europe/Berlin'))*1000,'free',available,'spent',spent,'boon',chosen,'forts',forts);
end $$;
revoke all on function public.tb_hero_guild_front(text,int,text,date) from public,anon;
grant execute on function public.tb_hero_guild_front(text,int,text,date) to authenticated;
