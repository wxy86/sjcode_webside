-- ============================================================
-- 富文本正文图片存储桶 help-images（2026-12-17）
-- 供后台帮助文档正文编辑、产品正文编辑、文章正文编辑上传图片使用，
-- 上传后的公开 URL 直接写入 content_html，前台可直接展示。
-- 在 Supabase Dashboard → SQL Editor 中执行；脚本可重复执行。
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'help-images',
  'help-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists help_images_objects_read on storage.objects;
create policy help_images_objects_read on storage.objects
  for select using (bucket_id = 'help-images');

drop policy if exists help_images_objects_insert on storage.objects;
create policy help_images_objects_insert on storage.objects
  for insert with check (bucket_id = 'help-images');

drop policy if exists help_images_objects_update on storage.objects;
create policy help_images_objects_update on storage.objects
  for update using (bucket_id = 'help-images') with check (bucket_id = 'help-images');

drop policy if exists help_images_objects_delete on storage.objects;
create policy help_images_objects_delete on storage.objects
  for delete using (bucket_id = 'help-images');
