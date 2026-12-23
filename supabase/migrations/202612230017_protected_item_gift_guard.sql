-- Roadmap 17: reject explicitly locked or bound gifts; all other live RPC semantics unchanged.
CREATE OR REPLACE FUNCTION public.tb_friend_send_gift(p_friend_id uuid, p_item_id text, p_quantity integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_sender_save jsonb; v_receiver_save jsonb;
  v_sender_game jsonb; v_receiver_game jsonb;
  v_sender_chars jsonb; v_receiver_chars jsonb;
  v_sender_idx integer; v_receiver_idx integer;
  v_sender_char jsonb; v_receiver_char jsonb;
  v_item jsonb; v_new_item jsonb; v_sender_bag jsonb;
  v_available integer; v_type text; v_name text;
  v_sender_revision bigint; v_receiver_revision bigint;
  v_gift_id uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
  if p_friend_id is null or p_friend_id=v_uid then raise exception 'INVALID_TARGET' using errcode='22023'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 99 then raise exception 'INVALID_QUANTITY' using errcode='22023'; end if;
  if not exists(select 1 from public.tb_friendships where user_low=least(v_uid,p_friend_id) and user_high=greatest(v_uid,p_friend_id)) then
    raise exception 'NOT_FRIENDS' using errcode='42501';
  end if;

  perform 1 from public.player_saves where user_id in (v_uid,p_friend_id) order by user_id for update;
  select save_data,revision into v_sender_save,v_sender_revision from public.player_saves where user_id=v_uid;
  select save_data,revision into v_receiver_save,v_receiver_revision from public.player_saves where user_id=p_friend_id;
  if v_sender_save is null then raise exception 'SENDER_SAVE_NOT_FOUND' using errcode='P0002'; end if;
  if v_receiver_save is null then raise exception 'RECEIVER_SAVE_NOT_FOUND' using errcode='P0002'; end if;

  v_sender_game := (v_sender_save->'keys'->>'tb-rpg-v2')::jsonb;
  v_receiver_game := (v_receiver_save->'keys'->>'tb-rpg-v2')::jsonb;
  if jsonb_typeof(v_sender_game->'characters') <> 'array' or jsonb_typeof(v_receiver_game->'characters') <> 'array' then
    raise exception 'CHARACTER_SAVE_INVALID' using errcode='22023';
  end if;

  select (ordinality-1)::integer into v_sender_idx
  from jsonb_array_elements(v_sender_game->'characters') with ordinality as c(value,ordinality)
  where c.value->>'id'=v_sender_game->>'activeCharacterId' limit 1;
  if v_sender_idx is null then v_sender_idx:=0; end if;
  select (ordinality-1)::integer into v_receiver_idx
  from jsonb_array_elements(v_receiver_game->'characters') with ordinality as c(value,ordinality)
  where c.value->>'id'=v_receiver_game->>'activeCharacterId' limit 1;
  if v_receiver_idx is null then v_receiver_idx:=0; end if;
  v_sender_char := v_sender_game->'characters'->v_sender_idx;
  v_receiver_char := v_receiver_game->'characters'->v_receiver_idx;
  if v_sender_char is null or v_receiver_char is null then raise exception 'ACTIVE_CHARACTER_NOT_FOUND' using errcode='P0002'; end if;

  select item into v_item from jsonb_array_elements(coalesce(v_sender_char->'bag','[]'::jsonb)) as item
    where item->>'id'=p_item_id limit 1;
  if v_item is null then raise exception 'ITEM_NOT_FOUND_IN_BAG' using errcode='P0002'; end if;
  if coalesce((v_item->>'soulbound')::boolean,false)
     or coalesce((v_item->>'locked')::boolean,false)
     or coalesce((v_item->>'bound')::boolean,false)
     or coalesce(v_item->>'tradeable','true')='false'
     or coalesce(v_item->>'type','') in ('auto_salvage','currency','silver','diamonds') then
    raise exception 'ITEM_NOT_TRADEABLE' using errcode='42501';
  end if;
  v_available := greatest(1,coalesce((v_item->>'quantity')::integer,1));
  if p_quantity > v_available then raise exception 'NOT_ENOUGH_ITEMS' using errcode='22023'; end if;
  v_type := coalesce(v_item->>'type','item');
  v_name := coalesce(v_item->>'name',v_type);

  select coalesce(jsonb_agg(
    case when item->>'id'=p_item_id and v_available>p_quantity
      then jsonb_set(item,'{quantity}',to_jsonb(v_available-p_quantity),true)
      else item end
    order by ordinality
  ) filter (where not (item->>'id'=p_item_id and v_available<=p_quantity)), '[]'::jsonb)
  into v_sender_bag
  from jsonb_array_elements(coalesce(v_sender_char->'bag','[]'::jsonb)) with ordinality as x(item,ordinality);

  v_sender_game := jsonb_set(v_sender_game,
    array['characters',v_sender_idx::text,'bag'],v_sender_bag,true);
  v_new_item := (v_item - 'id' - 'quantity') || jsonb_build_object(
    'id','gift-'||replace(gen_random_uuid()::text,'-',''),
    'quantity',p_quantity
  );
  v_receiver_game := jsonb_set(v_receiver_game,
    array['characters',v_receiver_idx::text,'bag'],
    coalesce(v_receiver_char->'bag','[]'::jsonb) || jsonb_build_array(v_new_item),true);

  v_sender_save := jsonb_set(v_sender_save,'{keys,tb-rpg-v2}',to_jsonb(v_sender_game::text),true);
  v_receiver_save := jsonb_set(v_receiver_save,'{keys,tb-rpg-v2}',to_jsonb(v_receiver_game::text),true);

  update public.player_saves set save_data=v_sender_save,revision=revision+1,updated_at=now()
    where user_id=v_uid returning revision into v_sender_revision;
  update public.player_saves set save_data=v_receiver_save,revision=revision+1,updated_at=now()
    where user_id=p_friend_id returning revision into v_receiver_revision;

  insert into public.tb_friend_gifts(sender_id,receiver_id,item_type,item_name,quantity)
    values(v_uid,p_friend_id,v_type,v_name,p_quantity) returning id into v_gift_id;

  return jsonb_build_object('gift_id',v_gift_id,'item_name',v_name,'quantity',p_quantity,
    'sender_revision',v_sender_revision,'receiver_revision',v_receiver_revision);
end;
$function$;
