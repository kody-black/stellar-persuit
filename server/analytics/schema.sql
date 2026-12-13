create schema if not exists stellar_stats;
revoke all on schema stellar_stats from public,anon,authenticated;
create table if not exists stellar_stats.visits(
 id uuid primary key, visitor text not null, day date not null,
 stage int not null, seconds int not null,
 mobile boolean not null, load_ms int not null, shares boolean not null,
 ranked boolean not null, hits int not null, jumps int not null, stars int not null
);
-- Keep old rows until normal expiry. New installations have no channel column.
do $$ begin
 if exists(select from information_schema.columns where table_schema='stellar_stats'
           and table_name='visits' and column_name='source' and is_nullable='NO') then
  alter table stellar_stats.visits alter column source drop not null;
 end if;
end $$;
create index if not exists stats_day on stellar_stats.visits(day,visitor);
create table if not exists stellar_stats.players(visitor text primary key, first_day date not null);
create table if not exists stellar_stats.daily(day date primary key, metrics jsonb not null);
create table if not exists stellar_stats.access(singleton bool primary key check(singleton), code text not null);
insert into stellar_stats.access values(true,replace(gen_random_uuid()::text,'-','')) on conflict do nothing;
-- No association with visitor ids, runs or leaderboard tokens.
create table if not exists stellar_stats.networks(
 day date not null, digest text not null check(digest ~ '^[0-9a-f]{64}$'),
 primary key(day,digest)
);
revoke all on all tables in schema stellar_stats from public,anon,authenticated;

create or replace function public.stellar_metrics(proof text,result jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d date := (now() at time zone 'Asia/Shanghai')::date;
 e jsonb;
 v text;
begin
 if encode(sha256(convert_to(proof,'UTF8')),'hex') is distinct from '__DIGEST__' then
  raise insufficient_privilege;
 end if;
 if result ? 'code' then
  if not exists(select from stellar_stats.access where code=result->>'code') then
   return '{"error":"denied"}'::jsonb;
  end if;
  return stellar_stats.report(d);
 end if;
 if result#>>'{network,day}'=to_char(d,'YYYY-MM-DD') and result#>>'{network,hash}' ~ '^[0-9a-f]{64}$' then
  insert into stellar_stats.networks values(d,result#>>'{network,hash}') on conflict do nothing;
 end if;
 v:=encode(sha256(convert_to(result->>'visitor','UTF8')),'hex');
 for e in select value from jsonb_array_elements(result->'events') loop
  insert into stellar_stats.visits as old (id,visitor,day,stage,seconds,mobile,load_ms,shares,ranked,hits,jumps,stars) values(
   (e->>'id')::uuid,v,d,(e->>'stage')::int,(e->>'seconds')::int,
   (result->>'mobile')::boolean,(e->>'load')::int,(e->>'shares')::boolean,
   (e->>'ranked')::boolean,(e->>'hits')::int,(e->>'jumps')::int,(e->>'stars')::int)
  on conflict(id) do update set
   stage=greatest(old.stage,excluded.stage),seconds=greatest(old.seconds,excluded.seconds),
   load_ms=greatest(old.load_ms,excluded.load_ms),shares=old.shares or excluded.shares,
   ranked=old.ranked or excluded.ranked,hits=greatest(old.hits,excluded.hits),
   jumps=greatest(old.jumps,excluded.jumps),stars=greatest(old.stars,excluded.stars)
  where old.visitor=v and (old.stage<2)=(excluded.stage<2);
  if (e->>'stage')::int>=2 then
   insert into stellar_stats.players values(v,d) on conflict do nothing;
  end if;
 end loop;
 if not exists(select from stellar_stats.daily where day=d-1) then
  perform pg_advisory_xact_lock(191923);
  if not exists(select from stellar_stats.daily where day=d-1) then
   perform stellar_stats.archive(d);
  end if;
 end if;
 return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.stellar_metrics(text,jsonb) from public,authenticated;
grant execute on function public.stellar_metrics(text,jsonb) to anon;
