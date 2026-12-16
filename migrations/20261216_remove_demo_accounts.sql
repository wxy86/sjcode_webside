-- ============================================================
-- 清理演示账号，仅保留真实超级管理员账号
-- 执行顺序：先执行 20261216_create_app_users_and_auth.sql，再执行本文件
-- 说明：上一个迁移里的 Super / Admin / User / demo 都是演示数据，
--       正式环境只保留业主的超级管理员账号（wxy155897@qq.com）。
--       本文件可重复执行。
-- ============================================================

set search_path = public, extensions;

-- 删除演示账号
delete from public.app_users
where lower(email) in (
  'super@sjcode.com',
  'admin@sjcode.com',
  'user@sjcode.com',
  'demo@sjcode.com'
);

-- 业主超级管理员账号（昵称/姓名均为“超级管理员”，密码 wxy155897，首次登录后请在个人中心修改）
insert into public.app_users (nickname, real_name, email, password_hash, role, status)
select
  '超级管理员',
  '超级管理员',
  'wxy155897@qq.com',
  crypt('wxy155897', gen_salt('bf')),
  'super',
  'offline'
where not exists (
  select 1 from public.app_users where lower(email) = 'wxy155897@qq.com'
);
