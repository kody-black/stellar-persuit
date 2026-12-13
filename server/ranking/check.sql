-- Run before opening the route. Abort on a nonempty board. Roll back all test rows.
begin;
do $check$
declare b jsonb; p text:=repeat('a',64);
begin
 if exists(select from public.stellar_top) then raise exception 'nonempty board'; end if;
 begin
 perform public.stellar_rank('invalid','{}');
 raise exception 'unauthorized call';
 exception when insufficient_privilege then null; end;
 for i in 1..101 loop
 b:=public.stellar_rank('__PROOF__',jsonb_build_object('player',lpad(i::text,64,'0'),'name','test'||i,'score',i,'cs',11000));
 end loop;
 if jsonb_array_length(b->'rows')<>100 or b#>>'{rows,99,name}'<>'test2' then raise exception 'cutoff'; end if;
 b:=public.stellar_rank('__PROOF__',jsonb_build_object('player',p,'name','TEST2','score',101,'cs',10000));
 if b->>'error' is distinct from 'taken' then raise exception 'alias'; end if;
 foreach b in array array[jsonb_build_object('score',200,'cs',10500),jsonb_build_object('score',101,'cs',10000),jsonb_build_object('score',300,'cs',10100)] loop
 perform public.stellar_rank('__PROOF__',b||jsonb_build_object('player',p,'name','myname'));
 end loop;
 b:=public.stellar_rank('__PROOF__',jsonb_build_object('player',p));
 if b#>>'{rows,0,name}' is distinct from 'myname' or b#>>'{rows,0,mine}' is distinct from 'true' or b#>>'{rows,0,cs}' is distinct from '10000' or jsonb_array_length(b->'rows')<>100 then raise exception 'best'; end if;
 b:=public.stellar_rank('__PROOF__',jsonb_build_object('player',repeat('c',64),'name','later','score',101,'cs',10000));
 if b#>>'{rows,0,name}' is distinct from 'myname' or b#>>'{rows,1,name}' is distinct from 'later' or jsonb_array_length(b->'rows')<>100 then raise exception 'arrival'; end if;
 b:=public.stellar_rank('__PROOF__',jsonb_build_object('player',repeat('b',64),'name','test1','score',101,'cs',10001));
 if b->>'error' is not null or (select count(*) from jsonb_array_elements(b->'rows') e where e->>'name'='test1')<>1 or jsonb_array_length(b->'rows')<>100 then raise exception 'released'; end if;
 if exists (select from jsonb_array_elements(b->'rows') e where e->>'frames' is not null or e->>'token' is not null or e->>'player' is not null) then raise exception 'replay'; end if;
 if exists (select from information_schema.columns where table_schema='public' and table_name='stellar_top' and column_name in ('frames','token','replay')) then raise exception 'replay column'; end if;
end $check$;
rollback;
