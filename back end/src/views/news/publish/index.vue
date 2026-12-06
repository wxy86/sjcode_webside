<!-- 新闻发布/编辑页面 -->
<template>
  <div class="page-content !mb-5">
    <div class="max-w-250 mx-auto my-5">
      <ElForm label-width="90px" :model="form">
        <ElRow :gutter="16">
          <ElCol :span="16">
            <ElFormItem label="新闻标题" required>
              <ElInput v-model.trim="form.title" placeholder="请输入新闻标题" maxlength="120" show-word-limit @blur="autoSlug" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="发布日期" required>
              <ElDatePicker
                v-model="form.published_at"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择日期"
                style="width: 100%"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>

        <ElRow :gutter="16">
          <ElCol :span="16">
            <ElFormItem label="Slug" required>
              <ElInput v-model.trim="form.slug" placeholder="用于链接，如 company-news-2026（建议英文/数字/连字符）" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="发布状态">
              <ElSwitch v-model="form.is_published" active-text="已发布" inactive-text="草稿" />
            </ElFormItem>
          </ElCol>
        </ElRow>

        <ElFormItem label="摘要">
          <ElInput v-model.trim="form.summary" type="textarea" :rows="3" placeholder="新闻摘要（显示在详情页顶部）" maxlength="300" show-word-limit />
        </ElFormItem>

        <ElFormItem label="封面图片" required>
          <div>
            <div class="flex items-start gap-4">
              <ElUpload
                :show-file-list="false"
                :http-request="handleUpload"
                accept="image/*"
                :disabled="uploading"
              >
                <div
                  v-if="!form.image_url"
                  class="flex flex-col items-center justify-center w-72 h-40 border border-dashed border-[#d9d9d9] rounded-md cursor-pointer hover:border-[var(--el-color-primary)]"
                >
                  <ElIcon class="!text-xl !text-g-600"><Plus /></ElIcon>
                  <div class="mt-2 text-sm text-g-600">{{ uploading ? '上传中...' : '点击上传封面' }}</div>
                </div>
                <img v-else :src="form.image_url" class="block w-72 h-40 object-cover rounded-md border" />
              </ElUpload>
              <div class="text-xs text-g-600 leading-6">
                <div>建议尺寸 16:9，jpg/png/webp 格式，5MB 以内。</div>
                <div v-if="form.image_url" class="mt-2 flex gap-2">
                  <ElUpload :show-file-list="false" :http-request="handleUpload" accept="image/*" :disabled="uploading">
                    <ElButton size="small" :loading="uploading">更换图片</ElButton>
                  </ElUpload>
                  <ElButton size="small" @click="form.image_url = ''">移除</ElButton>
                </div>
              </div>
            </div>
          </div>
        </ElFormItem>

        <div class="p-5 mt-5 art-card-xs">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-medium">正文内容</h2>
            <ElButton size="small" @click="addSection">添加段落块</ElButton>
          </div>
          <div class="text-xs text-g-500 mb-4">每个“段落块”可选一个小标题；正文按行分段（一行一个段落）。</div>

          <div v-for="(section, idx) in form.sections" :key="idx" class="mb-4 p-4 border border-g-300/60 rounded-md">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-medium text-g-700">段落块 {{ idx + 1 }}</span>
              <ElButton link type="danger" :disabled="form.sections.length === 1" @click="removeSection(idx)">删除</ElButton>
            </div>
            <ElFormItem label="小标题" label-width="70px">
              <ElInput v-model="section.heading" placeholder="可选，如：从预约到使用，全过程留痕" />
            </ElFormItem>
            <ElFormItem label="正文" label-width="70px" class="!mb-0">
              <ElInput
                v-model="section._text"
                type="textarea"
                :rows="5"
                placeholder="输入正文内容，每行一个段落"
              />
            </ElFormItem>
          </div>
        </div>

        <div class="flex justify-end gap-3 mt-6">
          <ElButton @click="goBack">取消</ElButton>
          <ElButton type="primary" :loading="saving" @click="submit">
            {{ isEdit ? '保存修改' : '发布新闻' }}
          </ElButton>
        </div>
      </ElForm>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { Plus } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import { router } from '@/router'
  import { createNews, fetchNewsById, updateNews, uploadNewsImage, type NewsSection } from '@/api/news'

  defineOptions({ name: 'NewsPublish' })

  type SectionForm = { heading: string; _text: string }

  const route = useRoute()
  const isEdit = computed(() => !!route.query.id)
  const saving = ref(false)
  const uploading = ref(false)

  const form = reactive({
    title: '',
    slug: '',
    summary: '',
    image_url: '',
    published_at: new Date().toISOString().slice(0, 10),
    is_published: true,
    sections: [{ heading: '', _text: '' }] as SectionForm[]
  })

  const autoSlug = () => {
    if (form.slug.trim()) return
    // simple fallback slug: timestamp-based
    form.slug = `news-${Date.now()}`
  }

  const addSection = () => {
    form.sections.push({ heading: '', _text: '' })
  }

  const removeSection = (idx: number) => {
    if (form.sections.length <= 1) return
    form.sections.splice(idx, 1)
  }

  const sectionsToPayload = (): NewsSection[] => {
    return form.sections
      .map((s) => ({
        heading: s.heading.trim() || undefined,
        paragraphs: s._text
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean)
      }))
      .filter((s) => (s.paragraphs && s.paragraphs.length > 0) || s.heading)
  }

  const payloadFromForm = () => ({
    title: form.title.trim(),
    slug: form.slug.trim(),
    summary: form.summary.trim(),
    image_url: form.image_url,
    published_at: form.published_at,
    is_published: form.is_published,
    sections: sectionsToPayload()
  })

  const validate = () => {
    if (!form.title.trim()) return '请输入新闻标题'
    if (!form.slug.trim()) return '请输入 Slug'
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) return 'Slug 只能包含小写字母、数字和连字符（如 my-news-1）'
    if (!form.published_at) return '请选择发布日期'
    if (!form.image_url) return '请上传封面图片'
    const sections = sectionsToPayload()
    if (sections.length === 0) return '请至少填写一段正文内容'
    return ''
  }

  const loadDetail = async () => {
    const id = route.query.id as string
    if (!id) return
    try {
      const data = await fetchNewsById(id)
      if (!data) {
        ElMessage.error('新闻不存在')
        return
      }
      form.title = data.title || ''
      form.slug = data.slug || ''
      form.summary = data.summary || ''
      form.image_url = data.image_url || ''
      form.published_at = data.published_at || new Date().toISOString().slice(0, 10)
      form.is_published = !!data.is_published
      const sections = Array.isArray(data.sections) ? data.sections : []
      form.sections = sections.length
        ? sections.map((s: any) => ({
            heading: s.heading || '',
            _text: Array.isArray(s.paragraphs) ? s.paragraphs.join('\n') : ''
          }))
        : [{ heading: '', _text: '' }]
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载新闻详情失败')
    }
  }

  const handleUpload = async (options: any) => {
    const file = options.file as File
    const isImage = file.type.startsWith('image/')
    const isLt5M = file.size / 1024 / 1024 < 5
    if (!isImage) {
      ElMessage.error('只能上传图片文件')
      return
    }
    if (!isLt5M) {
      ElMessage.error('图片大小不能超过 5MB')
      return
    }
    uploading.value = true
    try {
      const { url } = await uploadNewsImage(file)
      form.image_url = url
      ElMessage.success('图片上传成功')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '图片上传失败')
    } finally {
      uploading.value = false
    }
  }

  const submit = async () => {
    const msg = validate()
    if (msg) {
      ElMessage.error(msg)
      return
    }
    saving.value = true
    try {
      const payload = payloadFromForm()
      if (isEdit.value) {
        await updateNews(route.query.id as string, payload)
        ElMessage.success('保存成功')
      } else {
        await createNews(payload)
        ElMessage.success('发布成功')
      }
      router.push({ name: 'NewsList' })
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '保存失败')
    } finally {
      saving.value = false
    }
  }

  const goBack = () => {
    router.push({ name: 'NewsList' })
  }

  onMounted(() => {
    loadDetail()
  })
</script>
