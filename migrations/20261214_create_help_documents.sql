-- ============================================================
-- 帮助文档表（后台「帮助」上传 PDF → 解析为 HTML → 前台帮助中心展示）
-- 在 Supabase Dashboard → SQL Editor 中执行本文件即可。
-- ============================================================

create table if not exists public.help_documents (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null default '',
  product_name text not null,
  title text not null,
  summary text not null default '',
  file_name text not null default '',
  file_size bigint not null default 0,
  file_url text not null default '',
  content_html text not null default '',
  toc jsonb not null default '[]'::jsonb,
  page_count integer not null default 0,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.help_documents is '帮助文档，由后台上传 PDF 解析为 HTML 后供前台帮助中心展示';
comment on column public.help_documents.product_slug is '所属产品 slug，用于前台分组';
comment on column public.help_documents.product_name is '所属产品名称（展示用）';
comment on column public.help_documents.content_html is 'PDF 解析后的 HTML 正文';
comment on column public.help_documents.toc is '帮助文档目录，结构：[{ id, title, page, level }]，level 1-3';
comment on column public.help_documents.page_count is '来源 PDF 页数';
comment on column public.help_documents.sort_order is '同一产品下的排序值，数字越小越靠前';

create index if not exists help_documents_product_slug_idx on public.help_documents (product_slug);
create index if not exists help_documents_sort_order_idx on public.help_documents (sort_order);

-- PostgREST / anon 角色访问权限
grant select, insert, update, delete on public.help_documents to anon, authenticated;

-- 行级安全（与项目现有 news / banners 表策略保持一致）
alter table public.help_documents enable row level security;

drop policy if exists help_documents_public_read on public.help_documents;
create policy help_documents_public_read on public.help_documents
  for select using (true);

drop policy if exists help_documents_admin_insert on public.help_documents;
create policy help_documents_admin_insert on public.help_documents
  for insert with check (true);

drop policy if exists help_documents_admin_update on public.help_documents;
create policy help_documents_admin_update on public.help_documents
  for update using (true) with check (true);

drop policy if exists help_documents_admin_delete on public.help_documents;
create policy help_documents_admin_delete on public.help_documents
  for delete using (true);

-- ============================================================
-- Storage：help-documents 桶（存放原始 PDF）
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('help-documents', 'help-documents', true, 52428800, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists help_documents_objects_read on storage.objects;
create policy help_documents_objects_read on storage.objects
  for select using (bucket_id = 'help-documents');

drop policy if exists help_documents_objects_insert on storage.objects;
create policy help_documents_objects_insert on storage.objects
  for insert with check (bucket_id = 'help-documents');

drop policy if exists help_documents_objects_update on storage.objects;
create policy help_documents_objects_update on storage.objects
  for update using (bucket_id = 'help-documents') with check (bucket_id = 'help-documents');

drop policy if exists help_documents_objects_delete on storage.objects;
create policy help_documents_objects_delete on storage.objects
  for delete using (bucket_id = 'help-documents');
