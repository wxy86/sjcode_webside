-- ============================================================
-- 联系信息配置表（后台「联系 → 联系信息」四个输入框使用）
-- 字段：地址 / 咨询时间 / 邮件地址 / 联系电话
-- 在 Supabase Dashboard → SQL Editor 中执行本文件即可。
-- 执行后后台「联系管理」顶部的联系信息卡片与前台「联系我们」
-- 页面会读取本表数据（读不到时回退到代码里的默认值）。
-- ============================================================

create table if not exists public.contact_settings (
  id text primary key default 'default',
  address text not null default '',
  business_hours text not null default '',
  email text not null default '',
  phone text not null default '',
  updated_at timestamptz not null default now()
);

comment on table public.contact_settings is '联系信息单行配置，后台联系管理维护，前台联系我们页面展示';
comment on column public.contact_settings.address is '地址';
comment on column public.contact_settings.business_hours is '咨询时间（可多行）';
comment on column public.contact_settings.email is '邮件地址';
comment on column public.contact_settings.phone is '联系电话';

-- PostgREST / anon 角色访问权限
grant select, insert, update, delete on public.contact_settings to anon, authenticated;

-- 行级安全（与项目现有 news / banners / product_categories 表策略保持一致）
alter table public.contact_settings enable row level security;

drop policy if exists contact_settings_public_read on public.contact_settings;
create policy contact_settings_public_read on public.contact_settings
  for select using (true);

drop policy if exists contact_settings_admin_insert on public.contact_settings;
create policy contact_settings_admin_insert on public.contact_settings
  for insert with check (true);

drop policy if exists contact_settings_admin_update on public.contact_settings;
create policy contact_settings_admin_update on public.contact_settings
  for update using (true) with check (true);

drop policy if exists contact_settings_admin_delete on public.contact_settings;
create policy contact_settings_admin_delete on public.contact_settings
  for delete using (true);

-- 初始化默认值（与前台现有展示一致，已存在则跳过）
insert into public.contact_settings (id, address, business_hours, email, phone)
values (
  'default',
  '北京市平谷区中关村科技园区平谷园物流基地 5号-6254-220163',
  '周一 到 周五: 9:00 - 21:00
周末: 10:00 - 17:00',
  'm13810149016@163.com',
  '138-1014-9016'
)
on conflict (id) do nothing;
