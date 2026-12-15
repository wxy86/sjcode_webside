-- ============================================================
-- 产品分类表（后台「系统管理 → 产品分类」使用）
-- 在 Supabase Dashboard → SQL Editor 中执行本文件即可。
-- 执行后刷新后台页面，分类数据会从本机存储自动切换为云端存储。
-- ============================================================

create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_categories_name_key unique (name)
);

comment on table public.product_categories is '产品分类，后台系统管理 → 产品分类维护';
comment on column public.product_categories.sort_order is '排序值，数字越小越靠前';

-- PostgREST / anon 角色访问权限
grant select, insert, update, delete on public.product_categories to anon, authenticated;

-- 行级安全（与项目现有 news / banners 表策略保持一致）
alter table public.product_categories enable row level security;

drop policy if exists product_categories_public_read on public.product_categories;
create policy product_categories_public_read on public.product_categories
  for select using (true);

drop policy if exists product_categories_admin_insert on public.product_categories;
create policy product_categories_admin_insert on public.product_categories
  for insert with check (true);

drop policy if exists product_categories_admin_update on public.product_categories;
create policy product_categories_admin_update on public.product_categories
  for update using (true) with check (true);

drop policy if exists product_categories_admin_delete on public.product_categories;
create policy product_categories_admin_delete on public.product_categories
  for delete using (true);

-- 初始化默认分类（已存在则跳过）
insert into public.product_categories (name, sort_order)
values
  ('教育产品', 1),
  ('建站', 2),
  ('管理', 3),
  ('服务', 4),
  ('其他', 5)
on conflict (name) do nothing;
