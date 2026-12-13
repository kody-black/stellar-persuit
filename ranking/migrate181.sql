-- Keep the V1 wire format: verified raw points and centiseconds.
do $migration$
declare
  src text := pg_get_functiondef('public.stellar_rank(text,jsonb)'::regprocedure);
begin
  if strpos(src,'old.score<s or (old.score=s and old.cs>t)')=0 or
     array_length(string_to_array(src,'order by score desc,cs,achieved'),1)<>3
  then raise exception 'Unexpected ranking revision'; end if;
  lock table public.stellar_top in access exclusive mode;
  create table public.stellar_backup_v18 as select * from public.stellar_top;
  revoke all on public.stellar_backup_v18 from public,anon,authenticated;
  alter table public.stellar_backup_v18 enable row level security;
  alter table public.stellar_top add column total integer
    generated always as (score+6*greatest(0,15000-cs)) stored;
  execute replace(replace(src,'order by score desc,cs,achieved','order by total desc,cs,achieved'),
    'old.score<s or (old.score=s and old.cs>t)','(old.total,-old.cs)<(s+6*greatest(0,15000-t),-t)');
end $migration$;
