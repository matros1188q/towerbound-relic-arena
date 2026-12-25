-- Before the first tournament attempt only: use a numeric UTC week key,
-- independent of the database session's DateStyle. No table data is modified.
-- The guard prevents silently changing an established tournament manifest.
lock table tb_weekly_private.attempts in share row exclusive mode;
do $$
begin
 if exists(select 1 from tb_weekly_private.attempts) then
   raise exception 'RANKED_RULESET_ALREADY_IN_USE' using errcode='22023';
 end if;
end $$;

create or replace function tb_weekly_private.replay(w date, actions jsonb)
returns jsonb language plpgsql immutable set search_path='' as $$
declare
 deck integer[]; hand integer[]:=array[]::integer[]; discarded integer[]:=array[]::integer[]; played integer[]:=array[]::integer[];
 next_card integer; action jsonb; i integer; cost integer; draw_count integer;
 turn_no integer:=1; energy integer:=3; player_hp integer:=45; block integer:=0;
 seed integer:=ascii(substr(md5((w-date '2000-01-03')::text||':tb-ranked-v2'),1,1));
 enemy_max integer:=58+(seed%11); enemy_hp integer:=enemy_max;
 poison integer:=0; bleed integer:=0; weak integer:=0; outcome text:='active';
 damage integer:=0; last_text text:='Бой начался'; score integer:=null; draw_n integer;
 begin
 if extract(isodow from w)<>1 or jsonb_typeof(actions) is distinct from 'array' or jsonb_array_length(actions)>64 then raise exception 'INVALID_TRACE' using errcode='22023'; end if;
 select array_agg(n order by md5((w-date '2000-01-03')::text||':deck-v2:'||n::text),n) into deck from generate_series(1,12) n;
 hand:=deck[1:5]; deck:=deck[6:12];
 for action in select value from jsonb_array_elements(actions) loop
   if outcome<>'active' or jsonb_typeof(action)<>'number' or action::text !~ '^(0|[1-9]|1[012])$' then raise exception 'INVALID_ACTION' using errcode='22023'; end if;
   i:=action::text::integer;
   draw_count:=0;damage:=0;
   if i=0 then
     enemy_hp:=greatest(0,enemy_hp-poison-bleed);
     last_text:='Яд и кровь: '||(poison+bleed)||' урона.';
     poison:=greatest(0,poison-1);bleed:=greatest(0,bleed-1);
     if enemy_hp=0 then outcome:='win';
     else
       damage:=8+turn_no+(seed%3);
       if weak>0 then damage:=floor(damage/2.0)::integer;weak:=weak-1;end if;
       damage:=greatest(0,damage-block);player_hp:=greatest(0,player_hp-damage);
       last_text:=last_text||' Враг нанёс '||damage||' урона.';
       if player_hp=0 then outcome:='loss';
       elsif turn_no>=6 then outcome:='timeout';
       else
         turn_no:=turn_no+1;energy:=3;block:=0;discarded:=discarded||played||hand;played:=array[]::integer[];hand:=array[]::integer[];draw_count:=5;
       end if;
     end if;
   else
     if not (i=any(hand)) then raise exception 'CARD_NOT_IN_HAND' using errcode='22023'; end if;
     cost:=(tb_weekly_private.card(i)->>'cost')::integer;
     if cost>energy then raise exception 'NO_ENERGY' using errcode='22023'; end if;
     energy:=energy-cost;hand:=array_remove(hand,i);if i<>12 then played:=array_append(played,i);end if;
     if i between 1 and 4 then damage:=6;
     elsif i between 5 and 7 then block:=block+5;
     elsif i=8 then block:=block+3;draw_count:=1;
     elsif i=9 then damage:=4;poison:=poison+3;
     elsif i=10 then damage:=5;if poison>0 then bleed:=bleed+2;end if;
     elsif i=11 then weak:=weak+2;draw_count:=1;
     elsif i=12 then damage:=8;
     end if;
     enemy_hp:=greatest(0,enemy_hp-damage);
     last_text:=(tb_weekly_private.card(i)->>'name')||case when damage>0 then ': '||damage||' урона.' else ': эффект применён.' end;
     if enemy_hp=0 then outcome:='win';end if;
   end if;
   if outcome='active' and draw_count>0 then
     for draw_n in 1..draw_count loop
       if cardinality(deck)=0 and cardinality(discarded)>0 then
         select coalesce(array_agg(n order by md5((w-date '2000-01-03')::text||':deck-v2:'||turn_no||':'||n::text),n),array[]::integer[]) into deck from unnest(discarded) n;
         discarded:=array[]::integer[];
       end if;
       if cardinality(deck)=0 then exit;end if;
       next_card:=deck[1];deck:=coalesce(deck[2:cardinality(deck)],array[]::integer[]);
       if cardinality(hand)<10 then hand:=array_append(hand,next_card);else discarded:=array_append(discarded,next_card);end if;
     end loop;
   end if;
 end loop;
 if outcome='win' then score:=1000-100*(turn_no-1)+floor(100.0*player_hp/45)::integer;end if;
 return jsonb_build_object('ruleset',2,'week',w,'revision',jsonb_array_length(actions),'outcome',outcome,
 'round',turn_no,'energy',energy,'playerHp',player_hp,'maxHp',45,'block',block,
 'enemyHp',enemy_hp,'enemyMax',enemy_max,'poison',poison,'bleed',bleed,'weak',weak,
 'intent',case when weak>0 then floor((8+turn_no+(seed%3))/2.0)::integer else 8+turn_no+(seed%3) end,
 'hand',coalesce((select jsonb_agg(tb_weekly_private.card(h.n) order by h.ord) from unnest(hand) with ordinality h(n,ord)),'[]'::jsonb),
 'deckCount',cardinality(deck),'discardCount',cardinality(discarded)+cardinality(played),'score',score,'last',last_text);
end $$;
