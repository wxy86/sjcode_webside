-- ============================================================
-- 安全加固：收紧公开表 / Storage 的写入权限，新增会话表与会话 RPC
-- 说明：
--   1. 匿名访客只能读取前台展示所需的公开数据，不再允许匿名增删改任何业务表；
--   2. 留言提交、访问日志写入改由 security definer RPC 完成；
--   3. 登录改为签发随机会话令牌（仅存 SHA-256 哈希），后台管理操作统一由
--      Cloudflare Pages Function 校验会话后使用 service_role 代理执行；
--   4. 收回内部函数及管理员 RPC 的 anon / authenticated 执行权限。
-- 在 Supabase Dashboard -> SQL Editor 中执行本文件即可。
-- ============================================================

-- ---------------- 1. 会话表 ----------------
create table if not exists public.app_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists app_sessions_user_id_idx on public.app_sessions (user_id);
create index if not exists app_sessions_expires_at_idx on public.app_sessions (expires_at);

comment on table public.app_sessions is '登录会话表，仅存储会话令牌的 SHA-256 哈希；只能通过 security definer RPC 或 service_role 访问';

alter table public.app_sessions enable row level security;
revoke all on public.app_sessions from public, anon, authenticated;
grant all on public.app_sessions to service_role;

-- 修改 / 重置密码时自动注销该用户的全部会话（含管理员重置密码）
create or replace function public._revoke_sessions_on_password_change()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if new.password_hash is distinct from old.password_hash then
    delete from public.app_sessions where user_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public._revoke_sessions_on_password_change() from public, anon, authenticated;

drop trigger if exists app_users_revoke_sessions_on_password_change on public.app_users;
create trigger app_users_revoke_sessions_on_password_change
  after update of password_hash on public.app_users
  for each row execute function public._revoke_sessions_on_password_change();

-- ---------------- 2. 业务表：只保留前台只读权限 ----------------
revoke all on public.news, public.banners, public.products, public.product_categories,
  public.help_documents, public.contact_settings, public.brand_settings,
  public.messages, public.visit_logs, public.app_users, public.email_verification_codes
  from public, anon, authenticated;

grant select on public.news, public.banners, public.products, public.product_categories,
  public.help_documents, public.contact_settings, public.brand_settings
  to anon, authenticated;

-- 删除所有匿名写策略（管理员写操作走 Cloudflare Pages Function + service_role）
drop policy if exists news_admin_insert on public.news;
drop policy if exists news_admin_update on public.news;
drop policy if exists news_admin_delete on public.news;

drop policy if exists banners_admin_insert on public.banners;
drop policy if exists banners_admin_update on public.banners;
drop policy if exists banners_admin_delete on public.banners;

drop policy if exists product_categories_admin_insert on public.product_categories;
drop policy if exists product_categories_admin_update on public.product_categories;
drop policy if exists product_categories_admin_delete on public.product_categories;

drop policy if exists help_documents_admin_insert on public.help_documents;
drop policy if exists help_documents_admin_update on public.help_documents;
drop policy if exists help_documents_admin_delete on public.help_documents;

drop policy if exists contact_settings_admin_insert on public.contact_settings;
drop policy if exists contact_settings_admin_update on public.contact_settings;
drop policy if exists contact_settings_admin_delete on public.contact_settings;

drop policy if exists brand_public_insert on public.brand_settings;
drop policy if exists brand_public_update on public.brand_settings;
drop policy if exists brand_public_delete on public.brand_settings;

drop policy if exists products_admin_select on public.products;
drop policy if exists products_admin_insert on public.products;
drop policy if exists products_admin_update on public.products;
drop policy if exists products_admin_delete on public.products;

drop policy if exists messages_admin_select on public.messages;
drop policy if exists messages_admin_update on public.messages;
drop policy if exists messages_admin_delete on public.messages;
drop policy if exists messages_public_insert on public.messages;

drop policy if exists visit_logs_public_read on public.visit_logs;
drop policy if exists visit_logs_public_insert on public.visit_logs;
drop policy if exists visit_logs_public_update on public.visit_logs;
drop policy if exists visit_logs_admin_delete on public.visit_logs;

-- 帮助文档只公开已发布内容
drop policy if exists help_documents_public_read on public.help_documents;
create policy help_documents_public_read on public.help_documents
  for select using (is_published = true);

-- ---------------- 3. 前台匿名写入改为受控 RPC ----------------
-- 留言提交（只允许插入，禁止匿名读取联系方式等隐私信息）
create or replace function public.submit_message(
  p_name text,
  p_organization text,
  p_phone text,
  p_email text,
  p_demand_type text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := left(trim(coalesce(p_name, '')), 100);
  v_org text := left(trim(coalesce(p_organization, '')), 100);
  v_phone text := left(trim(coalesce(p_phone, '')), 30);
  v_email text := left(trim(coalesce(p_email, '')), 120);
  v_type text := left(trim(coalesce(p_demand_type, '')), 50);
  v_message text := left(trim(coalesce(p_message, '')), 5000);
  v_id uuid;
begin
  if char_length(v_name) < 2 then
    raise exception '请输入姓名（至少 2 个字符）';
  end if;
  if char_length(v_org) < 2 then
    raise exception '请输入单位名称（至少 2 个字符）';
  end if;
  if char_length(v_phone) < 7 then
    raise exception '请输入正确的联系电话';
  end if;
  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception '请输入有效的邮箱地址';
  end if;
  if v_type = '' then
    raise exception '请选择咨询类型';
  end if;
  if char_length(v_message) < 10 then
    raise exception '请输入详细需求（至少 10 个字符）';
  end if;

  insert into public.messages (name, organization, phone, email, demand_type, message)
  values (v_name, v_org, v_phone, v_email, v_type, v_message)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_message(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_message(text, text, text, text, text, text) to anon, authenticated;

-- 记录一次前台访问
create or replace function public.record_visit(
  p_visit_ip text default '',
  p_visit_region text default '',
  p_visitor_nickname text default '',
  p_visit_path text default '/',
  p_user_agent text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  insert into public.visit_logs (visit_ip, visit_region, visitor_nickname, visit_path, user_agent)
  values (
    left(coalesce(p_visit_ip, ''), 100),
    left(coalesce(p_visit_region, ''), 100),
    left(coalesce(p_visitor_nickname, ''), 100),
    left(coalesce(p_visit_path, '/'), 300),
    left(coalesce(p_user_agent, ''), 400)
  )
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.record_visit(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_visit(text, text, text, text, text) to anon, authenticated;

-- 更新前台访问停留时长
create or replace function public.update_visit_stay(p_id uuid, p_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update public.visit_logs
  set stay_seconds = least(greatest(coalesce(p_seconds, 0), 0), 86400)
  where id = p_id;
  return found;
end;
$$;

revoke all on function public.update_visit_stay(uuid, integer) from public, anon, authenticated;
grant execute on function public.update_visit_stay(uuid, integer) to anon, authenticated;

-- ---------------- 4. 登录会话 RPC ----------------
-- 登录并签发会话令牌（供前台登录与后台登录接口调用）
create or replace function public.auth_login_session(p_account text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user jsonb;
  v_user_id uuid;
  v_token text;
  v_expires timestamptz := now() + interval '30 days';
begin
  v_user := public.auth_login(p_account, p_password);
  v_user_id := (v_user->>'id')::uuid;

  delete from public.app_sessions
  where user_id = v_user_id and expires_at <= now();

  v_token := encode(gen_random_bytes(32), 'hex');

  insert into public.app_sessions (user_id, token_hash, expires_at)
  values (v_user_id, encode(digest(v_token, 'sha256'), 'hex'), v_expires);

  return jsonb_build_object(
    'user', v_user,
    'token', v_token,
    'expires_at', v_expires
  );
end;
$$;

revoke all on function public.auth_login_session(text, text) from public, anon, authenticated;
grant execute on function public.auth_login_session(text, text) to anon, authenticated, service_role;

-- 通过会话令牌读取当前用户资料
create or replace function public.auth_get_profile_session(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
begin
  select u.* into v_user
  from public.app_sessions s
  join public.app_users u on u.id = s.user_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now()
  limit 1;

  if v_user.id is null then
    raise exception '登录已失效，请重新登录';
  end if;

  if v_user.status in ('banned', 'abnormal') then
    raise exception '账号状态异常，请联系管理员';
  end if;

  return public._app_user_safe(v_user);
end;
$$;

revoke all on function public.auth_get_profile_session(text) from public, anon, authenticated;
grant execute on function public.auth_get_profile_session(text) to anon, authenticated, service_role;

-- 通过会话令牌退出登录
create or replace function public.auth_logout_session(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user_id uuid;
begin
  delete from public.app_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
  returning user_id into v_user_id;

  if v_user_id is not null and not exists (
    select 1 from public.app_sessions where user_id = v_user_id
  ) then
    update public.app_users
    set status = 'offline', updated_at = now()
    where id = v_user_id and status = 'online';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.auth_logout_session(text) from public, anon, authenticated;
grant execute on function public.auth_logout_session(text) to anon, authenticated, service_role;

-- ---------------- 5. 收回敏感 / 管理员函数执行权限 ----------------
revoke execute on function public._app_user_safe(public.app_users) from public, anon, authenticated;
revoke execute on function public._consume_check_code(text, text, text) from public, anon, authenticated;
revoke execute on function public._require_admin(uuid) from public, anon, authenticated;

revoke execute on function public.auth_login(text, text) from public, anon, authenticated;
revoke execute on function public.auth_get_profile(uuid) from public, anon, authenticated;
revoke execute on function public.auth_logout(uuid) from public, anon, authenticated;
revoke execute on function public.auth_update_profile(uuid, text, text, text, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.auth_change_password(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.auth_send_verification_code(text, text) from public, anon, authenticated;

revoke execute on function public.admin_list_users(text, text, text, integer, integer, uuid) from public, anon, authenticated;
revoke execute on function public.admin_create_user(text, text, text, text, text, text, text, text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.admin_update_user(uuid, text, text, text, text, text, text, text, text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.admin_delete_user(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.admin_reset_password(uuid, text, uuid) from public, anon, authenticated;

revoke execute on function public.get_visit_stats() from public, anon, authenticated;
revoke execute on function public.get_visit_trend(integer) from public, anon, authenticated;

grant execute on function public._app_user_safe(public.app_users) to service_role;
grant execute on function public._consume_check_code(text, text, text) to service_role;
grant execute on function public._require_admin(uuid) to service_role;
grant execute on function public.auth_login(text, text) to service_role;
grant execute on function public.auth_get_profile(uuid) to service_role;
grant execute on function public.auth_logout(uuid) to service_role;
grant execute on function public.auth_update_profile(uuid, text, text, text, text, text, text, text, text) to service_role;
grant execute on function public.auth_change_password(uuid, text, text) to service_role;
grant execute on function public.auth_send_verification_code(text, text) to service_role;
grant execute on function public.admin_list_users(text, text, text, integer, integer, uuid) to service_role;
grant execute on function public.admin_create_user(text, text, text, text, text, text, text, text, text, text, text, uuid) to service_role;
grant execute on function public.admin_update_user(uuid, text, text, text, text, text, text, text, text, text, text, text, uuid) to service_role;
grant execute on function public.admin_delete_user(uuid, uuid) to service_role;
grant execute on function public.admin_reset_password(uuid, text, uuid) to service_role;
grant execute on function public.get_visit_stats() to service_role;
grant execute on function public.get_visit_trend(integer) to service_role;

-- 保留前台注册 / 验证码校验 / 重置密码的匿名执行权限（幂等重申）
grant execute on function public.auth_register(text, text, text, text) to anon, authenticated;
grant execute on function public.auth_verify_code(text, text, text) to anon, authenticated;
grant execute on function public.auth_reset_password(text, text, text) to anon, authenticated;

-- ---------------- 6. Storage：禁止匿名上传 / 修改 / 删除 ----------------
drop policy if exists banner_images_public_insert on storage.objects;
drop policy if exists banner_images_public_update on storage.objects;
drop policy if exists banner_images_public_delete on storage.objects;

drop policy if exists brand_images_public_insert on storage.objects;
drop policy if exists brand_images_public_update on storage.objects;
drop policy if exists brand_images_public_delete on storage.objects;

drop policy if exists help_documents_objects_insert on storage.objects;
drop policy if exists help_documents_objects_update on storage.objects;
drop policy if exists help_documents_objects_delete on storage.objects;

drop policy if exists help_images_objects_insert on storage.objects;
drop policy if exists help_images_objects_update on storage.objects;
drop policy if exists help_images_objects_delete on storage.objects;

drop policy if exists news_images_public_insert on storage.objects;
drop policy if exists news_images_public_update on storage.objects;
drop policy if exists news_images_public_delete on storage.objects;

drop policy if exists product_images_admin_insert on storage.objects;
drop policy if exists product_images_admin_update on storage.objects;
drop policy if exists product_images_admin_delete on storage.objects;

revoke insert, update, delete on storage.objects from anon, authenticated;
