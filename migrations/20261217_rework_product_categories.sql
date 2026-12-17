-- ============================================================
-- 产品分类重命名 + 产品归类（2026-12-17）
-- 目标：分类名称贴合现有产品线，并把每个产品对应到唯一分类
--   教学管理 / 学生管理 / 人事管理 / 行政办公 / 数据分析 / 后勤服务 / 其他
-- 在 Supabase Dashboard → SQL Editor 中执行；脚本可重复执行。
-- ============================================================

-- 1. 旧分类改名为新分类（新名称已存在时跳过，避免唯一键冲突）
do $$
declare
  pairs text[][] := array[
    ['教育产品', '教学管理'],
    ['建站',     '学生管理'],
    ['管理',     '人事管理'],
    ['服务',     '行政办公'],
    ['其他',     '数据分析']
  ];
  i integer;
  old_name text;
  new_name text;
begin
  for i in 1 .. array_length(pairs, 1) loop
    old_name := pairs[i][1];
    new_name := pairs[i][2];
    if exists (select 1 from public.product_categories where name = old_name)
       and not exists (select 1 from public.product_categories where name = new_name) then
      update public.product_categories set name = new_name where name = old_name;
    end if;
  end loop;
end $$;

-- 2. 补齐分类并统一排序
insert into public.product_categories (name, sort_order, is_enabled)
values
  ('教学管理', 1, true),
  ('学生管理', 2, true),
  ('人事管理', 3, true),
  ('行政办公', 4, true),
  ('数据分析', 5, true),
  ('后勤服务', 6, true),
  ('其他',     7, true)
on conflict (name) do update
  set sort_order = excluded.sort_order,
      is_enabled = true,
      updated_at = now();

-- 3. 清理不在新分类内的历史分类（仅当没有产品引用时）
delete from public.product_categories c
where c.name not in ('教学管理', '学生管理', '人事管理', '行政办公', '数据分析', '后勤服务', '其他')
  and not exists (select 1 from public.products p where p.category = c.name);

-- 4. 产品归类（按 slug 对应，slug 不存在时自动跳过）
update public.products p
set category = m.category
from (values
  ('academic-affairs',  '教学管理'),
  ('lab-booking',       '教学管理'),
  ('course-archive',    '教学管理'),
  ('class-board',       '学生管理'),
  ('internship',        '学生管理'),
  ('moral-education',   '学生管理'),
  ('hr-management',     '人事管理'),
  ('document-review',   '行政办公'),
  ('dean-assistant',    '数据分析'),
  ('repair-system',     '后勤服务'),
  ('mimimi2',           '其他')
) as m(slug, category)
where p.slug = m.slug;
