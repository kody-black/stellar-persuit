-- Render __DIGEST__ with SHA-256 of an independent random function credential.
create table if not exists public.stellar_top (
 player text primary key check(player ~ '^[0-9a-f]{64}$'),
 nickname text not null check(char_length(nickname) between 2 and 12),
 score integer not null check(score>=0),
 cs integer not null check(cs>=9722),
 total integer generated always as (score+6*greatest(0,15000-cs)) stored,
 achieved bigint generated always as identity
);
alter table public.stellar_top enable row level security;
revoke all on public.stellar_top from public,anon,authenticated;
create unique index if not exists stellar_unique_name on public.stellar_top (lower(nickname));
create or replace function public.stellar_rank(proof text, result jsonb)
returns jsonb language plpgsql security definer set search_path='' as $body$
declare
 p text:=result->>'player';
 n text:=result->>'name';
 s integer:=(result->>'score')::integer;
 t integer:=(result->>'cs')::integer;
begin
 if encode(sha256(convert_to(proof,'UTF8')),'hex') is distinct from '__DIGEST__' then
   raise insufficient_privilege;
 end if;
 if s is not null then
   -- Serialize the cutoff and alias checks with the upsert, including tied finishes.
   lock table public.stellar_top in share row exclusive mode;
   if exists(select from public.stellar_top where lower(nickname)=lower(n) and player<>p)
     then return '{"error":"taken"}'::jsonb; end if;
   insert into public.stellar_top as old(player,nickname,score,cs)
   values(p,n,s,t)
   on conflict(player) do update set score=s,cs=t,achieved=default
     where (old.total,-old.cs)<(s+6*greatest(0,15000-t),-t);
   delete from public.stellar_top where player in
    (select player from public.stellar_top order by total desc,cs,achieved offset 100);
 end if;
 return jsonb_build_object('rows',coalesce((
   select jsonb_agg(jsonb_build_object('name',nickname,'score',score,'cs',cs,'mine',coalesce(player=p,false))
   order by total desc,cs,achieved) from public.stellar_top
 ),'[]'::jsonb));
end $body$;
revoke all on function public.stellar_rank(text,jsonb) from public,authenticated;
grant execute on function public.stellar_rank(text,jsonb) to anon;
