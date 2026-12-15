-- ============================================================
-- 用户账号体系（后台用户管理 / 后台登录 / 个人中心 / 前台登录、注册、忘记密码）
-- 1. app_users：账号表（password_hash 使用 pgcrypto bcrypt，不对外暴露）
-- 2. email_verification_codes：邮箱验证码（注册 / 找回密码，10 分钟有效）
-- 3. 所有读写通过 security definer RPC 函数完成，表本身对 anon/authenticated 无权限
-- 在 Supabase Dashboard → SQL Editor 中执行本文件即可。
-- 预置账号（仅演示，首次部署请提醒管理员修改密码）：
--   Super / 123456 (super)    Admin / 123456 (admin)
--   User  / 123456 (user)     demo  / 123456 (user)
-- 说明：项目没有服务端与邮件服务，auth_send_verification_code 会直接返回验证码，
--       由前端在提示中展示（演示模式），接入 SMTP 后可改为仅发送邮件、不返回 code。
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------- 表结构 ----------------

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  real_name text not null default '',
  email text not null,
  password_hash text not null,
  role text not null default 'user' check (role in ('super', 'admin', 'user')),
  status text not null default 'offline' check (status in ('online', 'offline', 'abnormal', 'banned')),
  avatar_url text not null default '',
  phone text not null default '',
  gender text not null default '',
  address text not null default '',
  bio text not null default '',
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists app_users_email_lower_key on public.app_users (lower(email));
create unique index if not exists app_users_nickname_lower_key on public.app_users (lower(nickname));

comment on table public.app_users is '用户账号表（后台用户管理 / 后台登录 / 个人中心 / 前台登录注册），仅通过 RPC 访问';
comment on column public.app_users.password_hash is 'bcrypt 密码哈希（pgcrypto crypt），不对外返回';
comment on column public.app_users.status is 'online 在线 / offline 离线 / abnormal 异常 / banned 封号';

create table if not exists public.email_verification_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  purpose text not null check (purpose in ('register', 'reset_password')),
  code text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_verification_codes_lookup
  on public.email_verification_codes (lower(email), purpose, created_at desc);

comment on table public.email_verification_codes is '邮箱验证码（注册 / 找回密码），10 分钟有效，使用后标记 used_at';

-- 收回表级权限，禁止匿名直接读取（特别是 password_hash），所有访问走下面的 RPC
revoke all on public.app_users from anon, authenticated;
revoke all on public.email_verification_codes from anon, authenticated;
alter table public.app_users enable row level security;
alter table public.email_verification_codes enable row level security;

-- ---------------- 内部辅助函数 ----------------

-- 返回安全的用户 JSON（不含 password_hash）
create or replace function public._app_user_safe(u public.app_users)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', u.id,
    'nickname', u.nickname,
    'real_name', u.real_name,
    'email', u.email,
    'role', u.role,
    'status', u.status,
    'avatar_url', u.avatar_url,
    'phone', u.phone,
    'gender', u.gender,
    'address', u.address,
    'bio', u.bio,
    'last_login_at', u.last_login_at,
    'created_at', u.created_at,
    'updated_at', u.updated_at
  );
$$;

-- 校验验证码是否有效（不消费）
create or replace function public._consume_check_code(p_email text, p_purpose text, p_code text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  select id into v_id
  from public.email_verification_codes
  where lower(email) = lower(p_email)
    and purpose = p_purpose
    and code = p_code
    and used_at is null
    and expires_at > now()
  order by created_at desc
  limit 1;

  if v_id is null then
    raise exception '验证码错误或已过期，请重新获取';
  end if;

  return v_id;
end;
$$;

-- ---------------- 认证相关 RPC ----------------

-- 发送验证码（p_purpose: register / reset_password）
create or replace function public.auth_send_verification_code(p_email text, p_purpose text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_purpose text := trim(coalesce(p_purpose, ''));
  v_code text;
  v_exists boolean;
begin
  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception '请输入有效的邮箱地址';
  end if;

  if v_purpose not in ('register', 'reset_password') then
    raise exception '不支持的验证码用途';
  end if;

  select exists(select 1 from public.app_users where lower(email) = v_email) into v_exists;

  if v_purpose = 'register' and v_exists then
    raise exception '该邮箱已注册，请直接登录';
  end if;

  if v_purpose = 'reset_password' and not v_exists then
    raise exception '该邮箱尚未注册';
  end if;

  -- 旧验证码立即失效
  update public.email_verification_codes
  set used_at = now()
  where lower(email) = v_email and purpose = v_purpose and used_at is null;

  v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');

  insert into public.email_verification_codes (email, purpose, code, expires_at)
  values (v_email, v_purpose, v_code, now() + interval '10 minutes');

  -- 演示模式：无邮件服务，直接返回验证码给前端展示
  return jsonb_build_object(
    'ok', true,
    'code', v_code,
    'expires_in', 600,
    'message', '验证码已生成（演示环境直接返回验证码，10 分钟内有效）'
  );
end;
$$;

-- 校验验证码（找回密码第 2 步使用，不消费验证码）
create or replace function public.auth_verify_code(p_email text, p_purpose text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._consume_check_code(lower(trim(coalesce(p_email, ''))), p_purpose, trim(coalesce(p_code, '')));
  return jsonb_build_object('ok', true);
end;
$$;

-- 注册（需先获取 register 验证码）
create or replace function public.auth_register(
  p_nickname text,
  p_email text,
  p_password text,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_nickname text := trim(coalesce(p_nickname, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_code_id uuid;
  v_user public.app_users;
begin
  if char_length(v_nickname) < 2 or char_length(v_nickname) > 20 then
    raise exception '昵称长度需为 2-20 个字符';
  end if;

  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception '请输入有效的邮箱地址';
  end if;

  if char_length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;

  v_code_id := public._consume_check_code(v_email, 'register', trim(coalesce(p_code, '')));

  if exists(select 1 from public.app_users where lower(email) = v_email) then
    raise exception '该邮箱已注册，请直接登录';
  end if;

  if exists(select 1 from public.app_users where lower(nickname) = lower(v_nickname)) then
    raise exception '该昵称已被使用，请更换昵称';
  end if;

  insert into public.app_users (nickname, real_name, email, password_hash, role, status)
  values (v_nickname, v_nickname, v_email, crypt(p_password, gen_salt('bf')), 'user', 'offline')
  returning * into v_user;

  update public.email_verification_codes set used_at = now() where id = v_code_id;

  return public._app_user_safe(v_user);
end;
$$;

-- 登录（支持邮箱或昵称，不区分大小写）
create or replace function public.auth_login(p_account text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account text := lower(trim(coalesce(p_account, '')));
  v_user public.app_users;
begin
  if v_account = '' or coalesce(p_password, '') = '' then
    raise exception '请输入账号和密码';
  end if;

  select * into v_user
  from public.app_users
  where lower(email) = v_account or lower(nickname) = v_account
  order by (lower(email) = v_account) desc
  limit 1;

  if v_user.id is null then
    raise exception '账号或密码错误';
  end if;

  if v_user.password_hash <> crypt(p_password, v_user.password_hash) then
    raise exception '账号或密码错误';
  end if;

  if v_user.status = 'banned' then
    raise exception '该账号已被封禁，请联系管理员';
  end if;

  if v_user.status = 'abnormal' then
    raise exception '该账号状态异常，请联系管理员';
  end if;

  update public.app_users
  set status = 'online', last_login_at = now(), updated_at = now()
  where id = v_user.id
  returning * into v_user;

  return public._app_user_safe(v_user);
end;
$$;

-- 获取当前用户信息
create or replace function public.auth_get_profile(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
begin
  select * into v_user from public.app_users where id = p_user_id;
  if v_user.id is null then
    raise exception '用户不存在或已被删除';
  end if;
  return public._app_user_safe(v_user);
end;
$$;

-- 退出登录：在线状态改回离线
create or replace function public.auth_logout(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update public.app_users
  set status = 'offline', updated_at = now()
  where id = p_user_id and status = 'online';
  return jsonb_build_object('ok', true);
end;
$$;

-- 修改个人资料
create or replace function public.auth_update_profile(
  p_user_id uuid,
  p_nickname text,
  p_real_name text default '',
  p_phone text default '',
  p_gender text default '',
  p_address text default '',
  p_bio text default '',
  p_avatar_url text default '',
  p_email text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
  v_nickname text := trim(coalesce(p_nickname, ''));
  v_email text;
  v_old_email text;
begin
  select * into v_user from public.app_users where id = p_user_id;
  if v_user.id is null then
    raise exception '用户不存在或已被删除';
  end if;
  if v_user.status = 'banned' then
    raise exception '该账号已被封禁，请联系管理员';
  end if;

  if char_length(v_nickname) < 2 or char_length(v_nickname) > 20 then
    raise exception '昵称长度需为 2-20 个字符';
  end if;

  if exists(
    select 1 from public.app_users
    where lower(nickname) = lower(v_nickname) and id <> v_user.id
  ) then
    raise exception '该昵称已被使用，请更换昵称';
  end if;

  v_old_email := lower(v_user.email);
  v_email := lower(trim(coalesce(nullif(trim(coalesce(p_email, '')), ''), v_user.email)));

  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception '请输入有效的邮箱地址';
  end if;

  if v_email <> v_old_email and exists(
    select 1 from public.app_users where lower(email) = v_email and id <> v_user.id
  ) then
    raise exception '该邮箱已被其他账号使用';
  end if;

  update public.app_users
  set nickname = v_nickname,
      real_name = trim(coalesce(p_real_name, v_user.real_name, '')),
      email = v_email,
      phone = trim(coalesce(p_phone, '')),
      gender = trim(coalesce(p_gender, '')),
      address = trim(coalesce(p_address, '')),
      bio = trim(coalesce(p_bio, '')),
      avatar_url = trim(coalesce(p_avatar_url, v_user.avatar_url, '')),
      updated_at = now()
  where id = v_user.id
  returning * into v_user;

  return public._app_user_safe(v_user);
end;
$$;

-- 修改密码（校验旧密码）
create or replace function public.auth_change_password(
  p_user_id uuid,
  p_old_password text,
  p_new_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
begin
  select * into v_user from public.app_users where id = p_user_id;
  if v_user.id is null then
    raise exception '用户不存在或已被删除';
  end if;

  if v_user.password_hash <> crypt(coalesce(p_old_password, ''), v_user.password_hash) then
    raise exception '当前密码不正确';
  end if;

  if char_length(coalesce(p_new_password, '')) < 6 then
    raise exception '新密码至少 6 位';
  end if;

  update public.app_users
  set password_hash = crypt(p_new_password, gen_salt('bf')), updated_at = now()
  where id = v_user.id;

  return jsonb_build_object('ok', true);
end;
$$;

-- 重置密码（忘记密码，需 reset_password 验证码）
create or replace function public.auth_reset_password(
  p_email text,
  p_code text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_code_id uuid;
begin
  if char_length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;

  v_code_id := public._consume_check_code(v_email, 'reset_password', trim(coalesce(p_code, '')));

  if not exists(select 1 from public.app_users where lower(email) = v_email) then
    raise exception '该邮箱尚未注册';
  end if;

  update public.app_users
  set password_hash = crypt(p_password, gen_salt('bf')), updated_at = now()
  where lower(email) = v_email;

  update public.email_verification_codes set used_at = now() where id = v_code_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------- 后台用户管理 RPC ----------------

-- 用户列表（昵称/邮箱模糊搜索 + 状态筛选 + 分页）
create or replace function public._require_admin(p_operator_id uuid)
returns public.app_users
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_operator public.app_users;
begin
  select * into v_operator from public.app_users where id = p_operator_id;
  if v_operator.id is null
     or v_operator.role not in ('super', 'admin')
     or v_operator.status in ('banned', 'abnormal') then
    raise exception '无权限执行该操作，请使用管理员账号登录';
  end if;
  return v_operator;
end;
$$;

create or replace function public.admin_list_users(
  p_nickname text default '',
  p_email text default '',
  p_status text default '',
  p_current int default 1,
  p_size int default 10,
  p_operator_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_nickname text := lower(trim(coalesce(p_nickname, '')));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_status text := trim(coalesce(p_status, ''));
  v_current int := greatest(coalesce(p_current, 1), 1);
  v_size int := least(greatest(coalesce(p_size, 10), 1), 100);
  v_total bigint;
  v_records jsonb;
begin
  perform public._require_admin(p_operator_id);

  select count(*) into v_total
  from public.app_users u
  where (v_nickname = '' or lower(u.nickname) like '%' || v_nickname || '%')
    and (v_email = '' or lower(u.email) like '%' || v_email || '%')
    and (v_status = '' or u.status = v_status);

  select coalesce(jsonb_agg(public._app_user_safe(t) order by t.created_at desc), '[]'::jsonb)
  into v_records
  from (
    select *
    from public.app_users u
    where (v_nickname = '' or lower(u.nickname) like '%' || v_nickname || '%')
      and (v_email = '' or lower(u.email) like '%' || v_email || '%')
      and (v_status = '' or u.status = v_status)
    order by u.created_at desc
    offset (v_current - 1) * v_size
    limit v_size
  ) t;

  return jsonb_build_object(
    'records', v_records,
    'current', v_current,
    'size', v_size,
    'total', v_total
  );
end;
$$;

-- 新增用户
create or replace function public.admin_create_user(
  p_nickname text,
  p_email text,
  p_password text,
  p_role text default 'user',
  p_status text default 'offline',
  p_phone text default '',
  p_gender text default '',
  p_address text default '',
  p_bio text default '',
  p_avatar_url text default '',
  p_real_name text default '',
  p_operator_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_nickname text := trim(coalesce(p_nickname, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_role text := coalesce(nullif(trim(coalesce(p_role, '')), ''), 'user');
  v_status text := coalesce(nullif(trim(coalesce(p_status, '')), ''), 'offline');
  v_user public.app_users;
  v_operator public.app_users;
begin
  v_operator := public._require_admin(p_operator_id);

  if v_role = 'super' and v_operator.role <> 'super' then
    raise exception '仅超级管理员可创建超级管理员账号';
  end if;

  if char_length(v_nickname) < 2 or char_length(v_nickname) > 20 then
    raise exception '昵称长度需为 2-20 个字符';
  end if;

  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception '请输入有效的邮箱地址';
  end if;

  if char_length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;

  if v_role not in ('super', 'admin', 'user') then
    raise exception '无效的角色';
  end if;

  if v_status not in ('online', 'offline', 'abnormal', 'banned') then
    raise exception '无效的状态';
  end if;

  if exists(select 1 from public.app_users where lower(email) = v_email) then
    raise exception '该邮箱已被使用';
  end if;

  if exists(select 1 from public.app_users where lower(nickname) = lower(v_nickname)) then
    raise exception '该昵称已被使用';
  end if;

  insert into public.app_users (
    nickname, real_name, email, password_hash, role, status,
    phone, gender, address, bio, avatar_url
  )
  values (
    v_nickname, trim(coalesce(p_real_name, '')), v_email,
    crypt(p_password, gen_salt('bf')), v_role, v_status,
    trim(coalesce(p_phone, '')), trim(coalesce(p_gender, '')),
    trim(coalesce(p_address, '')), trim(coalesce(p_bio, '')),
    trim(coalesce(p_avatar_url, ''))
  )
  returning * into v_user;

  return public._app_user_safe(v_user);
end;
$$;

-- 编辑用户（p_password 为 null 或空串时不修改密码）
create or replace function public.admin_update_user(
  p_id uuid,
  p_nickname text,
  p_email text,
  p_role text default 'user',
  p_status text default 'offline',
  p_phone text default '',
  p_gender text default '',
  p_address text default '',
  p_bio text default '',
  p_avatar_url text default '',
  p_password text default null,
  p_real_name text default '',
  p_operator_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
  v_operator public.app_users;
  v_nickname text := trim(coalesce(p_nickname, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_role text := coalesce(nullif(trim(coalesce(p_role, '')), ''), 'user');
  v_status text := coalesce(nullif(trim(coalesce(p_status, '')), ''), 'offline');
  v_super_count int;
begin
  v_operator := public._require_admin(p_operator_id);

  select * into v_user from public.app_users where id = p_id;
  if v_user.id is null then
    raise exception '用户不存在';
  end if;

  if v_user.role = 'super' and v_operator.role <> 'super' then
    raise exception '仅超级管理员可修改超级管理员账号';
  end if;

  if v_role = 'super' and v_operator.role <> 'super' then
    raise exception '仅超级管理员可授予超级管理员角色';
  end if;

  if char_length(v_nickname) < 2 or char_length(v_nickname) > 20 then
    raise exception '昵称长度需为 2-20 个字符';
  end if;

  if v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception '请输入有效的邮箱地址';
  end if;

  if v_role not in ('super', 'admin', 'user') then
    raise exception '无效的角色';
  end if;

  if v_status not in ('online', 'offline', 'abnormal', 'banned') then
    raise exception '无效的状态';
  end if;

  if p_password is not null and p_password <> '' and char_length(p_password) < 6 then
    raise exception '密码至少 6 位';
  end if;

  if exists(select 1 from public.app_users where lower(email) = v_email and id <> p_id) then
    raise exception '该邮箱已被使用';
  end if;

  if exists(select 1 from public.app_users where lower(nickname) = lower(v_nickname) and id <> p_id) then
    raise exception '该昵称已被使用';
  end if;

  -- 至少保留一个可用的超级管理员
  if v_user.role = 'super' and (v_role <> 'super' or v_status in ('banned', 'abnormal')) then
    select count(*) into v_super_count
    from public.app_users
    where role = 'super' and status not in ('banned', 'abnormal') and id <> p_id;
    if v_super_count = 0 then
      raise exception '至少保留一个可用的超级管理员';
    end if;
  end if;

  update public.app_users
  set nickname = v_nickname,
      real_name = trim(coalesce(p_real_name, v_user.real_name, '')),
      email = v_email,
      role = v_role,
      status = v_status,
      phone = trim(coalesce(p_phone, '')),
      gender = trim(coalesce(p_gender, '')),
      address = trim(coalesce(p_address, '')),
      bio = trim(coalesce(p_bio, '')),
      avatar_url = trim(coalesce(p_avatar_url, v_user.avatar_url, '')),
      password_hash = case
        when p_password is not null and p_password <> ''
          then crypt(p_password, gen_salt('bf'))
        else password_hash
      end,
      updated_at = now()
  where id = p_id
  returning * into v_user;

  return public._app_user_safe(v_user);
end;
$$;

-- 删除用户
create or replace function public.admin_delete_user(p_id uuid, p_operator_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
  v_operator public.app_users;
  v_super_count int;
begin
  v_operator := public._require_admin(p_operator_id);

  if v_operator.id = p_id then
    raise exception '不能删除当前登录的账号';
  end if;

  select * into v_user from public.app_users where id = p_id;
  if v_user.id is null then
    raise exception '用户不存在';
  end if;

  if v_user.role = 'super' then
    if v_operator.role <> 'super' then
      raise exception '仅超级管理员可删除超级管理员账号';
    end if;
    select count(*) into v_super_count
    from public.app_users
    where role = 'super' and id <> p_id;
    if v_super_count = 0 then
      raise exception '至少保留一个超级管理员，无法删除';
    end if;
  end if;

  delete from public.app_users where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 重置用户密码（后台用户管理）
create or replace function public.admin_reset_password(
  p_id uuid,
  p_password text,
  p_operator_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.app_users;
  v_operator public.app_users;
begin
  v_operator := public._require_admin(p_operator_id);

  select * into v_user from public.app_users where id = p_id;
  if v_user.id is null then
    raise exception '用户不存在';
  end if;

  if v_user.role = 'super' and v_operator.role <> 'super' then
    raise exception '仅超级管理员可重置超级管理员密码';
  end if;

  if char_length(coalesce(p_password, '')) < 6 then
    raise exception '密码至少 6 位';
  end if;

  update public.app_users
  set password_hash = crypt(p_password, gen_salt('bf')), updated_at = now()
  where id = p_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------- 权限 ----------------

revoke all on function public._app_user_safe(public.app_users) from public;
revoke all on function public._consume_check_code(text, text, text) from public;
revoke all on function public._require_admin(uuid) from public;

revoke all on function public.auth_send_verification_code(text, text) from public;
revoke all on function public.auth_verify_code(text, text, text) from public;
revoke all on function public.auth_register(text, text, text, text) from public;
revoke all on function public.auth_login(text, text) from public;
revoke all on function public.auth_get_profile(uuid) from public;
revoke all on function public.auth_logout(uuid) from public;
revoke all on function public.auth_update_profile(uuid, text, text, text, text, text, text, text, text) from public;
revoke all on function public.auth_change_password(uuid, text, text) from public;
revoke all on function public.auth_reset_password(text, text, text) from public;
revoke all on function public.admin_list_users(text, text, text, int, int, uuid) from public;
revoke all on function public.admin_create_user(text, text, text, text, text, text, text, text, text, text, text, uuid) from public;
revoke all on function public.admin_update_user(uuid, text, text, text, text, text, text, text, text, text, text, text, uuid) from public;
revoke all on function public.admin_delete_user(uuid, uuid) from public;
revoke all on function public.admin_reset_password(uuid, text, uuid) from public;

grant execute on function public.auth_send_verification_code(text, text) to anon, authenticated;
grant execute on function public.auth_verify_code(text, text, text) to anon, authenticated;
grant execute on function public.auth_register(text, text, text, text) to anon, authenticated;
grant execute on function public.auth_login(text, text) to anon, authenticated;
grant execute on function public.auth_get_profile(uuid) to anon, authenticated;
grant execute on function public.auth_logout(uuid) to anon, authenticated;
grant execute on function public.auth_update_profile(uuid, text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.auth_change_password(uuid, text, text) to anon, authenticated;
grant execute on function public.auth_reset_password(text, text, text) to anon, authenticated;
grant execute on function public.admin_list_users(text, text, text, int, int, uuid) to anon, authenticated;
grant execute on function public.admin_create_user(text, text, text, text, text, text, text, text, text, text, text, uuid) to anon, authenticated;
grant execute on function public.admin_update_user(uuid, text, text, text, text, text, text, text, text, text, text, text, uuid) to anon, authenticated;
grant execute on function public.admin_delete_user(uuid, uuid) to anon, authenticated;
grant execute on function public.admin_reset_password(uuid, text, uuid) to anon, authenticated;

-- ---------------- 预置账号（密码均为 123456） ----------------

set search_path = public, extensions;

insert into public.app_users (nickname, real_name, email, password_hash, role, status)
values
  ('Super', '超级管理员', 'super@sjcode.com', crypt('123456', gen_salt('bf')), 'super', 'offline'),
  ('Admin', '管理员', 'admin@sjcode.com', crypt('123456', gen_salt('bf')), 'admin', 'offline'),
  ('User', '普通用户', 'user@sjcode.com', crypt('123456', gen_salt('bf')), 'user', 'offline'),
  ('demo', '演示用户', 'demo@sjcode.com', crypt('123456', gen_salt('bf')), 'user', 'offline')
on conflict do nothing;
