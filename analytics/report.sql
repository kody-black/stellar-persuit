-- Day d retention describes the cohort acquired on d-1. Today is provisional.
create or replace function stellar_stats.summary(d date) returns jsonb
language sql stable set search_path='' as $$
 with sessions as (
  select visitor, count(*) as runs from stellar_stats.visits
  where day=d and stage>=2 group by visitor
 ), players as (
  select count(*) as active,count(*) filter(where runs>1) as repeat,
   count(*) filter(where first_day=d) as fresh,
   count(*) filter(where first_day=d-1) as retained
  from sessions join stellar_stats.players using(visitor)
 ), counts as (
  select count(*) filter(where stage<2) as pv,
    count(distinct visitor) filter(where stage<2) as uv,
    count(*) filter(where stage=1) as ready,
    count(*) filter(where stage>=2) as runs,
    count(*) filter(where stage>=3) as q1,
    count(*) filter(where stage>=4) as q2,
    count(*) filter(where stage>=5) as q3,
    count(*) filter(where stage=6) as finished,
    coalesce(sum(seconds),0) as seconds,
    count(*) filter(where shares) as shares,
    count(*) filter(where ranked) as ranked,
    count(*) filter(where stage<2 and mobile) as mobile,
    count(*) filter(where stage<2 and source='xhs') as xhs,
    count(*) filter(where stage<2 and source='github') as github,
    count(*) filter(where stage<2 and source='bilibili') as bilibili,
    coalesce(sum(load_ms),0) as loading,
    coalesce(sum(hits),0) as hits,coalesce(sum(jumps),0) as jumps,coalesce(sum(stars),0) as stars
  from stellar_stats.visits where day=d
 )
 select to_jsonb(players)||to_jsonb(counts)||jsonb_build_object('day',d,
  'ips',(select nullif(count(*),0) from stellar_stats.networks where day=d),'cohort',
  (select count(*) from stellar_stats.players where first_day=d-1))
 from players,counts
$$;
create index if not exists stats_first on stellar_stats.players(first_day);
create or replace function stellar_stats.archive(d date) returns void
language plpgsql set search_path='' as $$
begin
 -- Fill any missed days after a traffic gap before removing detail.
 insert into stellar_stats.daily
 select x,stellar_stats.summary(x) from (
  select distinct day as x from stellar_stats.visits where day<d
  union select d-1
 ) days where not exists(select from stellar_stats.daily where day=x)
 on conflict do nothing;
 delete from stellar_stats.networks where day<d;
 delete from stellar_stats.visits where day<d-29;
end $$;
create or replace function stellar_stats.report(d date) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('days',jsonb_agg(
  coalesce(metrics,stellar_stats.summary(d-i)) order by i))
 from generate_series(0,29) i left join stellar_stats.daily on day=d-i
$$;
revoke all on all functions in schema stellar_stats from public,anon,authenticated;
