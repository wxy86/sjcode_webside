-- ============================================================
-- 访问日志表 visit_logs 与首页访问量统计 RPC（2026-12-17）
-- 前台每个页面访问写入一条记录（IP、地区、页面路径、停留时长），
-- 后台首页读取统计数据、近 7 天趋势与访问详情列表。
-- 在 Supabase Dashboard → SQL Editor 中执行；脚本可重复执行。
-- ============================================================

-- 确保 pgcrypto 存在（gen_random_uuid 依赖）
create extension if not exists pgcrypto;

create table if not exists public.visit_logs (
  id uuid primary key default gen_random_uuid(),
  visit_ip text not null default '',
  visit_region text not null default '',
  visit_path text not null default '/',
  user_agent text not null default '',
  stay_seconds integer not null default 0,
  visited_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

comment on table public.visit_logs is '前台访问日志（首页访问量统计与访问详情数据源）';
comment on column public.visit_logs.visit_ip is '访客 IP';
comment on column public.visit_logs.visit_region is '访客地区';
comment on column public.visit_logs.visit_path is '访问页面路径';
comment on column public.visit_logs.user_agent is '浏览器 User-Agent';
comment on column public.visit_logs.stay_seconds is '页面停留时长（秒）';
comment on column public.visit_logs.visited_at is '访问时间';

create index if not exists visit_logs_visited_at_idx on public.visit_logs (visited_at desc);
create index if not exists visit_logs_ip_idx on public.visit_logs (visit_ip);

-- PostgREST / anon 角色授权
grant select, insert, update, delete on public.visit_logs to anon, authenticated;

-- 行级安全：与 contact_settings 等业务表策略保持一致
alter table public.visit_logs enable row level security;

drop policy if exists visit_logs_public_read on public.visit_logs;
create policy visit_logs_public_read on public.visit_logs
  for select using (true);

drop policy if exists visit_logs_public_insert on public.visit_logs;
create policy visit_logs_public_insert on public.visit_logs
  for insert with check (true);

drop policy if exists visit_logs_public_update on public.visit_logs;
create policy visit_logs_public_update on public.visit_logs
  for update using (true) with check (true);

drop policy if exists visit_logs_admin_delete on public.visit_logs;
create policy visit_logs_admin_delete on public.visit_logs
  for delete using (true);

-- ============================================================
-- 首页统计 RPC：总访问量 / 今日访问 / 独立 IP / 平均停留时长
-- 日期边界按北京时间（Asia/Shanghai）计算
-- ============================================================
create or replace function public.get_visit_stats()
returns table (
  total_visits bigint,
  today_visits bigint,
  yesterday_visits bigint,
  unique_ips bigint,
  today_unique_ips bigint,
  yesterday_unique_ips bigint,
  avg_stay_seconds numeric,
  today_avg_stay_seconds numeric,
  yesterday_avg_stay_seconds numeric
)
language sql
stable
as $$
  with bounds as (
    select
      date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai' as today_start,
      (
        date_trunc('day', now() at time zone 'Asia/Shanghai') - interval '1 day'
      ) at time zone 'Asia/Shanghai' as yesterday_start
  )
  select
    count(v.id) as total_visits,
    count(v.id) filter (where v.visited_at >= b.today_start) as today_visits,
    count(v.id) filter (
      where v.visited_at >= b.yesterday_start and v.visited_at < b.today_start
    ) as yesterday_visits,
    count(distinct nullif(v.visit_ip, '')) filter (where v.visit_ip <> '未知') as unique_ips,
    count(distinct nullif(v.visit_ip, '')) filter (
      where v.visit_ip <> '未知' and v.visited_at >= b.today_start
    ) as today_unique_ips,
    count(distinct nullif(v.visit_ip, '')) filter (
      where v.visit_ip <> '未知'
        and v.visited_at >= b.yesterday_start
        and v.visited_at < b.today_start
    ) as yesterday_unique_ips,
    coalesce(round(avg(v.stay_seconds) filter (where v.stay_seconds > 0), 2), 0) as avg_stay_seconds,
    coalesce(
      round(
        avg(v.stay_seconds) filter (where v.stay_seconds > 0 and v.visited_at >= b.today_start),
        2
      ),
      0
    ) as today_avg_stay_seconds,
    coalesce(
      round(
        avg(v.stay_seconds) filter (
          where v.stay_seconds > 0
            and v.visited_at >= b.yesterday_start
            and v.visited_at < b.today_start
        ),
        2
      ),
      0
    ) as yesterday_avg_stay_seconds
  from bounds b
  left join public.visit_logs v on true
  group by b.today_start, b.yesterday_start;
$$;

comment on function public.get_visit_stats() is '首页访问量统计：总访问量 / 今日访问 / 独立 IP / 平均停留时长及昨日对比';

-- ============================================================
-- 首页近 N 天访问量趋势 RPC（默认 7 天，无访问的日期补 0）
-- ============================================================
create or replace function public.get_visit_trend(p_days integer default 7)
returns table (day text, visits bigint)
language sql
stable
as $$
  with params as (
    select greatest(1, least(coalesce(p_days, 7), 90)) as days
  ),
  today as (
    select (now() at time zone 'Asia/Shanghai')::date as d
  ),
  series as (
    select generate_series(today.d - (params.days - 1), today.d, interval '1 day')::date as day
    from params, today
  )
  select
    to_char(s.day, 'YYYY-MM-DD') as day,
    count(v.id) as visits
  from series s
  left join public.visit_logs v
    on (v.visited_at at time zone 'Asia/Shanghai')::date = s.day
  group by s.day
  order by s.day;
$$;

comment on function public.get_visit_trend(integer) is '首页近 N 天访问量趋势（按北京时间自然日统计）';

grant execute on function public.get_visit_stats() to anon, authenticated;
grant execute on function public.get_visit_trend(integer) to anon, authenticated;
