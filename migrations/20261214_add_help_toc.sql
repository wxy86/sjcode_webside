-- ============================================================
-- 帮助文档：新增目录（TOC）与 PDF 页数字段
-- 在 Supabase Dashboard → SQL Editor 中执行本文件即可。
-- ============================================================

alter table public.help_documents
  add column if not exists toc jsonb not null default '[]'::jsonb,
  add column if not exists page_count integer not null default 0;

comment on column public.help_documents.toc is '帮助文档目录，结构：[{ id, title, page, level }]，level 1-3';
comment on column public.help_documents.page_count is '来源 PDF 页数';
