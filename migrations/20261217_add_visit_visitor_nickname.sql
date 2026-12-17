-- ============================================================
-- 访问日志增加访客昵称字段（2026-12-17）
-- 前台已登录的注册用户访问时记录其昵称，未登录访客为空字符串。
-- 在 Supabase Dashboard → SQL Editor 中执行；脚本可重复执行。
-- ============================================================

alter table public.visit_logs
  add column if not exists visitor_nickname text not null default '';

comment on column public.visit_logs.visitor_nickname is '访客昵称（已登录注册用户为其昵称，未登录访客为空）';
