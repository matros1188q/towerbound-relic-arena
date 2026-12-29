do $migration$
declare
 src text:=pg_get_functiondef('public.tb_hearth_social(uuid,text,uuid,jsonb,integer)'::regprocedure);
 pattern text:='[0-9]{1,3}\]$';
begin
 if position(pattern in src)=0 then raise exception 'Unexpected room validation format'; end if;
 execute replace(src,pattern,'[0-9]{1,3}(, 1)?\]$');
end $migration$;