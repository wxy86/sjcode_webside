<!-- 帮助文档正文编辑页面（富文本 + 目录） -->
<template>
  <div class="help-content-edit">
    <!-- 头部 -->
    <div class="content-header">
      <div class="content-header-left">
        <ElButton link class="back-btn" @click="goBack">
          <ArtSvgIcon icon="ri:arrow-left-line" class="mr-1" />
          返回
        </ElButton>
        <ElBreadcrumb separator="/">
          <ElBreadcrumbItem>帮助文档</ElBreadcrumbItem>
          <ElBreadcrumbItem>正文编辑</ElBreadcrumbItem>
        </ElBreadcrumb>
      </div>
      <h2 class="content-title">{{ doc?.title || '加载中...' }}</h2>
      <div class="content-header-right">
        <ElButton @click="goBack">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="handleSave">保存正文</ElButton>
      </div>
    </div>

    <!-- 加载中 -->
    <ElCard v-if="loading" class="editor-card" shadow="never">
      <div v-loading="loading" class="loading-box" />
    </ElCard>

    <!-- 富文本正文 + 目录 -->
    <div v-else-if="doc" class="editor-layout">
      <ElCard class="editor-card" shadow="never">
        <div class="editor-tip">
          <ArtSvgIcon icon="ri:information-line" class="mr-1" />
          直接编辑正文内容；修改标题文字或层级后，可在右侧点击「从正文提取」刷新目录。
          <span v-if="doc.page_count" class="editor-tip-page">共 {{ doc.page_count }} 页</span>
        </div>
        <ArtWangEditor
          ref="editorRef"
          v-model="editContent"
          height="calc(100vh - 240px)"
          placeholder="请输入帮助文档正文..."
        />
      </ElCard>

      <!-- 目录 -->
      <ElCard class="toc-card" shadow="never">
        <header class="toc-head">
          <div class="toc-head-title">
            目录
            <span class="toc-head-sub">{{ toc.length }} 项</span>
          </div>
          <ElButton link type="primary" size="small" @click="handleExtractToc()">
            <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />从正文提取
          </ElButton>
        </header>
        <div class="toc-body">
          <div
            v-for="(item, index) in toc"
            :key="`${item.id}-${index}`"
            class="toc-item"
            :class="`lv${item.level}`"
          >
            <div class="toc-item-head">
              <ElSelect
                v-model="item.level"
                size="small"
                class="toc-level"
                @change="handleTocLevelChange(item)"
              >
                <ElOption label="H1" :value="1" />
                <ElOption label="H2" :value="2" />
                <ElOption label="H3" :value="3" />
              </ElSelect>
              <span v-if="item.page > 0" class="toc-page">第 {{ item.page }} 页</span>
              <div class="toc-actions">
                <ElButton link size="small" title="定位到正文" @click="scrollToToc(item)">
                  <ArtSvgIcon icon="ri:focus-3-line" />
                </ElButton>
                <ElButton
                  link
                  size="small"
                  title="上移"
                  :disabled="index === 0"
                  @click="moveToc(index, -1)"
                >
                  <ArtSvgIcon icon="ri:arrow-up-line" />
                </ElButton>
                <ElButton
                  link
                  size="small"
                  title="下移"
                  :disabled="index === toc.length - 1"
                  @click="moveToc(index, 1)"
                >
                  <ArtSvgIcon icon="ri:arrow-down-line" />
                </ElButton>
                <ElButton link type="danger" size="small" @click="removeToc(index)">删除</ElButton>
              </div>
            </div>
            <ElInput
              v-model="item.title"
              size="small"
              class="toc-title-input"
              placeholder="目录标题"
              @change="handleTocTitleChange(item)"
            />
          </div>
          <div v-if="!toc.length" class="toc-empty">
            <ArtSvgIcon icon="ri:list-unordered" class="toc-empty-icon" />
            <p>暂无目录，点击「从正文提取」根据标题自动生成</p>
          </div>
        </div>
        <ElButton class="toc-add" size="small" @click="handleAddToc">
          <ArtSvgIcon icon="ri:add-line" class="mr-1" />添加目录项
        </ElButton>
      </ElCard>
    </div>

    <!-- 无数据 -->
    <ElCard v-else class="editor-card" shadow="never">
      <ElEmpty description="未找到帮助文档" />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted, nextTick, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import {
    fetchHelpDocumentById,
    updateHelpDocument,
    type HelpDocumentRow,
    type HelpTocItem
  } from '@/api/help-documents'

  defineOptions({ name: 'HelpCenterContentEdit' })

  const route = useRoute()
  const router = useRouter()

  const loading = ref(true)
  const saving = ref(false)
  const doc = ref<HelpDocumentRow | null>(null)
  /** 富文本编辑器中的正文 HTML（WangEditor 会去掉标题上的 id，保存时重新分配） */
  const editContent = ref('')
  /** 目录数据 */
  const toc = ref<HelpTocItem[]>([])
  const editorRef = ref<any>()

  /** 将正文 HTML 解析为可操作的 DOM 根节点 */
  const parseContentRoot = (html: string): HTMLElement | null => {
    if (!html) return null
    const documentNode = new DOMParser().parseFromString(
      `<div id="__help_root">${html}</div>`,
      'text/html'
    )
    return documentNode.getElementById('__help_root')
  }

  /** 提取正文中的全部标题（文档顺序） */
  const getHeadings = (html: string): HTMLElement[] => {
    const root = parseContentRoot(html)
    return root ? (Array.from(root.querySelectorAll('h1, h2, h3')) as HTMLElement[]) : []
  }

  /**
   * 富文本编辑器不识别 <figure>，会把其中的 <img> 丢掉。
   * 扫描件正文是 <figure><img /><figcaption>…</figcaption></figure>，
   * 这里拆成 <p><img /></p><p>图注</p>，保证图片在编辑器里可见且保存后不丢失。
   */
  const normalizeForEditor = (html: string): string => {
    if (!html || !/<figure|<figcaption/i.test(html)) return html
    const root = parseContentRoot(html)
    if (!root) return html
    root.querySelectorAll('figure').forEach((figure) => {
      const fragment = root.ownerDocument.createDocumentFragment()
      const img = figure.querySelector('img')
      if (img) {
        const p = root.ownerDocument.createElement('p')
        p.appendChild(img.cloneNode(true))
        fragment.appendChild(p)
      }
      const caption = figure.querySelector('figcaption')
      if (caption) {
        const p = root.ownerDocument.createElement('p')
        p.textContent = caption.textContent
        fragment.appendChild(p)
      }
      figure.replaceWith(fragment)
    })
    return root.innerHTML
  }

  /** 设置编辑器内容，保持 v-model 与编辑器一致 */
  const setEditorHtml = (html: string) => {
    editContent.value = html
    nextTick(() => editorRef.value?.setHtml?.(html))
  }

  /** 目录项对应的正文标题下标：优先按 help-sec-N 的序号，其次按标题文字匹配 */
  const findHeadingIndex = (item: HelpTocItem, headings: HTMLElement[]): number => {
    const matched = /^help-sec-(\d+)$/.exec(item.id)
    if (matched) {
      const index = Number(matched[1])
      if (headings[index]) return index
    }
    return headings.findIndex((el) => (el.textContent || '').trim() === item.title.trim())
  }

  /** 从正文提取目录（可选保留原页码） */
  const handleExtractToc = (showMessage = true) => {
    const headings = getHeadings(editContent.value)
    if (!headings.length) {
      toc.value = []
      if (showMessage) ElMessage.warning('正文中暂无可提取的标题')
      return
    }
    const oldPages = new Map(toc.value.map((item) => [item.id, item.page]))
    const entries: HelpTocItem[] = []
    headings.forEach((el, index) => {
      const title = (el.textContent || '').trim()
      if (!title) return
      const id = `help-sec-${index}`
      entries.push({
        id,
        title,
        level: Number(el.tagName.slice(1)) as 1 | 2 | 3,
        page: oldPages.get(id) || 0
      })
    })
    toc.value = entries
    if (showMessage) ElMessage.success(`目录已更新，共 ${entries.length} 项`)
  }

  /** 修改某个标题元素并回写编辑器 */
  const applyHeadingChange = (
    item: HelpTocItem,
    mutate: (el: HTMLElement, root: HTMLElement) => void
  ) => {
    const root = parseContentRoot(editContent.value)
    if (!root) return
    const headings = Array.from(root.querySelectorAll('h1, h2, h3')) as HTMLElement[]
    const index = findHeadingIndex(item, headings)
    if (index < 0) return
    mutate(headings[index], root)
    setEditorHtml(root.innerHTML)
  }

  /** 修改目录标题时同步正文标题 */
  const handleTocTitleChange = (item: HelpTocItem) => {
    const title = item.title.trim()
    if (!title) {
      ElMessage.warning('目录标题不能为空')
      const headings = getHeadings(editContent.value)
      const index = findHeadingIndex(item, headings)
      item.title = index >= 0 ? (headings[index].textContent || '').trim() : '未命名章节'
      return
    }
    item.title = title
    applyHeadingChange(item, (el) => {
      el.textContent = title
    })
  }

  /** 修改目录层级时同步正文标题标签（h1/h2/h3） */
  const handleTocLevelChange = (item: HelpTocItem) => {
    applyHeadingChange(item, (el, root) => {
      const tag = `h${item.level}`
      if (el.tagName.toLowerCase() === tag) return
      const next = root.ownerDocument.createElement(tag)
      next.innerHTML = el.innerHTML
      el.replaceWith(next)
    })
  }

  /** 调整目录顺序（仅影响前台目录展示顺序，正文不变） */
  const moveToc = (index: number, offset: number) => {
    const target = index + offset
    if (target < 0 || target >= toc.value.length) return
    const list = toc.value.slice()
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)
    toc.value = list
  }

  /** 删除目录项（不删除正文标题） */
  const removeToc = (index: number) => {
    toc.value = toc.value.filter((_, i) => i !== index)
  }

  /** 添加目录项：在正文末尾追加一个 H2 标题 */
  const handleAddToc = async () => {
    try {
      const { value } = await ElMessageBox.prompt('请输入目录标题', '添加目录项', {
        confirmButtonText: '添加',
        cancelButtonText: '取消',
        inputPattern: /\S+/,
        inputErrorMessage: '目录标题不能为空'
      })
      const title = String(value || '').trim()
      if (!title) return
      const root = parseContentRoot(editContent.value)
      if (!root) return

      const headings = root.querySelectorAll('h1, h2, h3')
      const index = headings.length
      const heading = root.ownerDocument.createElement('h2')
      heading.textContent = title
      root.appendChild(heading)

      setEditorHtml(root.innerHTML)
      toc.value.push({ id: `help-sec-${index}`, title, level: 2, page: 0 })
      await nextTick()
      window.setTimeout(() => scrollToToc(toc.value[toc.value.length - 1]), 180)
    } catch {
      // 用户取消
    }
  }

  /** 在编辑器中定位到指定标题 */
  const scrollToToc = (item?: HelpTocItem) => {
    if (!item) return
    const editor = editorRef.value?.getEditor?.()
    const container = editor?.getEditableContainer?.() as HTMLElement | undefined
    if (!container) return
    const headings = Array.from(container.querySelectorAll('h1, h2, h3')) as HTMLElement[]
    const index = findHeadingIndex(item, headings)
    if (index >= 0) headings[index].scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  /**
   * 保存前生成最终正文与目录：
   * 1. 按文档顺序给所有标题写入 help-sec-N 锚点（WangEditor 不保留 id）
   * 2. 目录按当前顺序保留，标题与层级以正文为准，页码沿用旧值
   * 3. 找不到对应标题的目录项自动丢弃；目录为空时按正文标题兜底生成
   */
  const buildSaveData = (
    html: string,
    currentToc: HelpTocItem[]
  ): { contentHtml: string; toc: HelpTocItem[] } => {
    const root = parseContentRoot(html)
    if (!root) return { contentHtml: html, toc: [] }

    const headings = Array.from(root.querySelectorAll('h1, h2, h3')) as HTMLElement[]
    headings.forEach((el, index) => {
      el.setAttribute('id', `help-sec-${index}`)
    })

    const used = new Set<number>()
    const finalToc: HelpTocItem[] = []
    for (const item of currentToc) {
      let index = -1
      const matched = /^help-sec-(\d+)$/.exec(item.id)
      if (matched) {
        const seq = Number(matched[1])
        if (headings[seq] && !used.has(seq)) index = seq
      }
      if (index < 0) {
        index = headings.findIndex(
          (el, i) => !used.has(i) && (el.textContent || '').trim() === (item.title || '').trim()
        )
      }
      if (index < 0) continue
      const el = headings[index]
      const title = (el.textContent || '').trim()
      if (!title) continue
      used.add(index)
      finalToc.push({
        id: `help-sec-${index}`,
        title,
        level: Number(el.tagName.slice(1)) as 1 | 2 | 3,
        page: item.page || 0
      })
    }

    // 目录为空但正文有标题时，自动按正文生成，保证前台目录可用
    if (!finalToc.length && headings.length) {
      headings.forEach((el, index) => {
        const title = (el.textContent || '').trim()
        if (!title) return
        finalToc.push({
          id: `help-sec-${index}`,
          title,
          level: Number(el.tagName.slice(1)) as 1 | 2 | 3,
          page: 0
        })
      })
    }

    return { contentHtml: root.innerHTML, toc: finalToc }
  }

  /** 加载文档 */
  const loadDetail = async () => {
    const id = route.query.id as string
    if (!id) {
      loading.value = false
      ElMessage.error('缺少文档参数')
      return
    }
    loading.value = true
    try {
      const data = await fetchHelpDocumentById(id)
      if (!data) {
        ElMessage.error('文档不存在或已删除')
        return
      }
      doc.value = data
      editContent.value = normalizeForEditor(data.content_html || '')
      toc.value = Array.isArray(data.toc) ? data.toc.map((item) => ({ ...item })) : []
      await nextTick()
      // 旧数据没有目录时，按正文标题自动补全
      if (!toc.value.length) {
        handleExtractToc(false)
      }
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载文档失败')
    } finally {
      loading.value = false
    }
  }

  /** 保存正文与目录 */
  const handleSave = async () => {
    if (!doc.value) return
    const { contentHtml, toc: finalToc } = buildSaveData(editContent.value, toc.value)
    if (!contentHtml.trim()) {
      ElMessage.error('正文内容不能为空')
      return
    }
    saving.value = true
    try {
      await updateHelpDocument(doc.value.id, { content_html: contentHtml, toc: finalToc })
      ElMessage.success('正文已保存，已同步到前台')
      router.push('/help-center/index')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '保存失败')
    } finally {
      saving.value = false
    }
  }

  /** 返回列表 */
  const goBack = () => {
    router.push('/help-center/index')
  }

  onMounted(() => {
    loadDetail()
  })

  // 同一路由切换不同文档时重新加载
  watch(
    () => route.query.id,
    (id) => {
      if (id) loadDetail()
    }
  )
</script>

<style lang="scss" scoped>
  .help-content-edit {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .content-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 4px;

    &-left {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }

    &-right {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
  }

  .back-btn {
    padding: 0;
  }

  .content-title {
    flex: 1;
    margin: 0;
    overflow: hidden;
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .editor-layout {
    display: flex;
    gap: 12px;
    width: 100%;
    align-items: stretch;
  }

  .editor-card {
    flex: 1;
    min-width: 0;
  }

  .toc-card {
    flex-shrink: 0;
    width: 340px;
  }

  .editor-card,
  .toc-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;

    :deep(.el-card__body) {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
      padding: 0;
    }
  }

  .editor-tip {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 9px 16px;
    font-size: 13px;
    color: var(--el-color-primary);
    background-color: var(--el-color-primary-light-9);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .editor-tip-page {
    margin-left: auto;
    color: var(--el-text-color-secondary);
  }

  .loading-box {
    height: 420px;
  }

  .toc-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    background: var(--el-fill-color-lighter);
    border-bottom: 1px solid var(--el-border-color-lighter);
    flex-shrink: 0;
  }

  .toc-head-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .toc-head-sub {
    font-size: 12px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
  }

  .toc-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    padding: 10px;
    overflow-y: auto;
  }

  .toc-item {
    padding: 6px 8px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 6px;
    background: var(--el-fill-color-blank);

    &.lv2 {
      margin-left: 10px;
    }

    &.lv3 {
      margin-left: 20px;
    }
  }

  .toc-item-head {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .toc-level {
    flex-shrink: 0;
    width: 64px;
  }

  .toc-page {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    white-space: nowrap;
  }

  .toc-actions {
    display: flex;
    align-items: center;
    margin-left: auto;

    :deep(.el-button) {
      padding: 2px 4px;
      font-size: 12px;
    }
  }

  .toc-title-input {
    margin-top: 6px;
  }

  .toc-empty {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 20px 12px;
    font-size: 12px;
    line-height: 1.6;
    text-align: center;
    color: var(--el-text-color-placeholder);
  }

  .toc-empty-icon {
    font-size: 24px;
  }

  .toc-add {
    width: calc(100% - 20px);
    margin: 0 10px 10px;
    flex-shrink: 0;
  }

  @media (max-width: 1100px) {
    .editor-layout {
      flex-direction: column;
    }

    .toc-card {
      width: 100%;
    }

    .toc-body {
      max-height: 360px;
    }
  }
</style>
