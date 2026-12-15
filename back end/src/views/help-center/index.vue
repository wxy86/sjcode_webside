<!-- 帮助文档管理页面 -->
<template>
  <div class="help-page art-full-height">
    <ElCard class="art-table-card" shadow="never">
      <!-- 页面标题与查询区 -->
      <div class="help-page-header">
        <div class="help-header-main">
          <h2 class="help-page-title">帮助文档管理</h2>
          <p class="help-page-desc">
            上传 PDF 文档后自动解析为 HTML，保存后展示在前台帮助中心；文字型 PDF 解析为文字，扫描件自动转为页面图片，支持预览、编辑与上下架。
          </p>
        </div>
        <ElButton type="primary" class="add-btn" @click="handleAdd" v-ripple>
          <ArtSvgIcon icon="ri:add-line" class="mr-1" />
          新增帮助
        </ElButton>
      </div>

      <div class="help-search-row">
        <ElInput
          v-model="searchInput"
          placeholder="搜索产品名称、文档标题或摘要"
          clearable
          class="help-search-input"
          @keyup.enter="handleQuery"
          @clear="handleQuery"
        />
        <ElButton type="primary" @click="handleQuery">
          <ArtSvgIcon icon="ri:search-line" class="mr-1" />查询
        </ElButton>
        <ElButton @click="handleReset">
          <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />重置
        </ElButton>
      </div>

      <ArtTable
        rowKey="id"
        :show-table-header="false"
        :loading="loading"
        :data="tableData"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      >
        <!-- 产品名称 -->
        <template #product="{ row }">
          <div class="product-cell">
            <span class="product-name">{{ row.product_name }}</span>
            <span class="product-slug">{{ row.product_slug }}</span>
          </div>
        </template>

        <!-- PDF 附件 -->
        <template #file="{ row }">
          <a
            v-if="row.file_url"
            :href="row.file_url"
            target="_blank"
            rel="noopener"
            class="file-link"
            :title="row.file_name"
          >
            <ArtSvgIcon icon="ri:file-pdf-line" class="file-icon" />
            <span class="file-name">{{ row.file_name || '查看 PDF' }}</span>
          </a>
          <span v-else class="text-g-700 text-xs">未上传</span>
        </template>

        <!-- 前台展示 -->
        <template #status="{ row }">
          <div class="status-cell">
            <ElSwitch
              :model-value="row.is_published !== false"
              size="small"
              @change="(val) => handleStatusChange(row, val)"
            />
            <span class="status-text" :class="{ 'is-off': row.is_published === false }">
              {{ row.is_published !== false ? '展示中' : '已下架' }}
            </span>
          </div>
        </template>

        <!-- 更新时间 -->
        <template #updatedAt="{ row }">
          <span class="updated-at">{{ formatDate(row.updated_at || row.created_at) }}</span>
        </template>

        <!-- 操作 -->
        <template #operation="{ row }">
          <div class="operation-cell">
            <ElButton link type="primary" @click="handlePreview(row)">预览</ElButton>
            <ElButton link type="primary" @click="handleEdit(row)">编辑</ElButton>
            <ElButton link type="danger" @click="handleDelete(row)">删除</ElButton>
          </div>
        </template>
      </ArtTable>
    </ElCard>

    <!-- 新增/编辑弹窗 -->
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="min(1120px, 96vw)"
      top="5vh"
      destroy-on-close
      class="help-edit-dialog"
      @close="handleDialogClose"
    >
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="96px">
        <div class="form-grid">
          <ElFormItem label="产品名称" prop="product_name">
            <ElSelect
              v-model="formData.product_name"
              placeholder="请选择或输入产品名称"
              filterable
              allow-create
              default-first-option
              style="width: 100%"
              @change="handleProductChange"
            >
              <ElOption
                v-for="item in productOptions"
                :key="item.slug"
                :label="item.label"
                :value="item.label"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="排序值">
            <ElInputNumber
              v-model="formData.sort_order"
              :min="0"
              :max="999"
              controls-position="right"
              style="width: 100%"
            />
          </ElFormItem>
        </div>

        <ElFormItem label="文档标题" prop="title">
          <ElInput v-model="formData.title" placeholder="例如：教务系统快速上手指南" maxlength="80" show-word-limit />
        </ElFormItem>

        <ElFormItem label="帮助摘要" prop="summary">
          <ElInput
            v-model="formData.summary"
            type="textarea"
            :rows="2"
            placeholder="用于前台帮助中心列表展示，上传 PDF 后可自动生成"
            maxlength="200"
            show-word-limit
          />
        </ElFormItem>

        <ElFormItem label="PDF 文档">
          <div class="pdf-upload-area">
            <ElUpload
              v-if="!formData.file_name"
              :show-file-list="false"
              :before-upload="handlePdfBeforeUpload"
              :http-request="handlePdfUpload"
              accept=".pdf,application/pdf"
              drag
              class="pdf-uploader"
              :disabled="parsing"
            >
              <div class="pdf-drag-content">
                <ArtSvgIcon icon="ri:upload-cloud-2-line" class="pdf-drag-icon" />
                <p class="pdf-drag-title">
                  将 PDF 拖到此处，或<em>点击上传</em>
                </p>
                <p class="pdf-drag-hint">
                  仅支持 .pdf 文件，≤ {{ MAX_PDF_MB }}MB，上传后自动解析为 HTML
                </p>
              </div>
            </ElUpload>

            <div v-if="formData.file_name" class="pdf-file-card">
              <ArtSvgIcon icon="ri:file-pdf-line" class="pdf-file-icon" />
              <div class="pdf-file-main">
                <span class="pdf-file-name">{{ formData.file_name }}</span>
                <span class="pdf-file-size">{{ formatFileSize(formData.file_size) }}</span>
              </div>
              <ElButton v-if="formData.file_url" link type="primary" @click="openFile(formData.file_url)">
                查看
              </ElButton>
              <ElUpload
                :show-file-list="false"
                :before-upload="handlePdfBeforeUpload"
                :http-request="handlePdfUpload"
                accept=".pdf,application/pdf"
                :disabled="parsing"
              >
                <ElButton link type="primary" :disabled="parsing">更换</ElButton>
              </ElUpload>
              <ElButton link type="danger" :disabled="parsing" @click="removePdf">移除</ElButton>
            </div>

            <div v-if="parsing || showProgress" class="pdf-progress">
              <ElProgress
                :percentage="parsePercent"
                :stroke-width="8"
                :show-text="false"
                :status="!parsing && parsePercent === 100 ? 'success' : ''"
              />
              <span class="pdf-progress-text" :class="{ 'is-done': !parsing && parsePercent === 100 }">
                <ArtSvgIcon v-if="!parsing && parsePercent === 100" icon="ri:checkbox-circle-fill" />
                {{ parseStage }}
              </span>
            </div>
          </div>
        </ElFormItem>

        <ElFormItem label="前台展示">
          <ElSwitch v-model="formData.is_published" active-text="展示" inactive-text="下架" />
        </ElFormItem>

        <ElFormItem v-if="formData.content_html" label="内容编辑" class="editor-form-item">
          <div class="editor-grid">
            <!-- 正文内容 -->
            <section class="editor-panel">
              <header class="editor-panel-head">
                <div class="editor-panel-title">
                  正文内容
                  <span class="editor-panel-sub">{{ htmlTextLength }} 字</span>
                </div>
                <div class="result-tabs">
                  <button
                    type="button"
                    class="result-tab"
                    :class="{ active: previewMode === 'preview' }"
                    @click="previewMode = 'preview'"
                  >
                    预览
                  </button>
                  <button
                    type="button"
                    class="result-tab"
                    :class="{ active: previewMode === 'source' }"
                    @click="previewMode = 'source'"
                  >
                    HTML 源码
                  </button>
                </div>
              </header>
              <div
                v-if="previewMode === 'preview'"
                ref="previewRef"
                class="html-preview editor-body"
                v-html="formData.content_html"
              ></div>
              <div v-else class="editor-body source-body">
                <ElInput
                  v-model="formData.content_html"
                  type="textarea"
                  :rows="19"
                  class="html-source-editor"
                  placeholder="解析后的 HTML 源码"
                />
                <p class="source-tip">修改源码后可点击右侧「从正文提取」重新生成目录。</p>
              </div>
            </section>

            <!-- 目录 -->
            <aside class="toc-panel">
              <header class="editor-panel-head">
                <div class="editor-panel-title">
                  目录
                  <span class="editor-panel-sub">{{ formData.toc.length }} 项</span>
                </div>
                <ElButton link type="primary" size="small" @click="handleExtractToc">
                  <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />从正文提取
                </ElButton>
              </header>
              <div class="toc-body">
                <div
                  v-for="(item, index) in formData.toc"
                  :key="item.id"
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
                      <ElButton
                        link
                        size="small"
                        title="定位到正文"
                        @click="scrollToToc(item.id)"
                      >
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
                        :disabled="index === formData.toc.length - 1"
                        @click="moveToc(index, 1)"
                      >
                        <ArtSvgIcon icon="ri:arrow-down-line" />
                      </ElButton>
                      <ElButton link type="danger" size="small" @click="removeToc(index)">
                        删除
                      </ElButton>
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
                <div v-if="!formData.toc.length" class="toc-empty">
                  <ArtSvgIcon icon="ri:list-unordered" class="toc-empty-icon" />
                  <p>暂无目录，点击「从正文提取」根据标题自动生成</p>
                </div>
              </div>
              <ElButton class="toc-add" size="small" @click="handleAddToc">
                <ArtSvgIcon icon="ri:add-line" class="mr-1" />添加目录项
              </ElButton>
            </aside>
          </div>
        </ElFormItem>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" :disabled="parsing" @click="handleSubmit">
          保存
        </ElButton>
      </template>
    </ElDialog>

    <!-- 预览弹窗 -->
    <ElDialog v-model="previewVisible" :title="previewTitle" width="880px" top="5vh" destroy-on-close>
      <div class="preview-dialog-meta">
        <span>{{ previewProduct }}</span>
        <span v-if="previewPageCount">共 {{ previewPageCount }} 页</span>
        <span v-if="previewUpdatedAt">更新于 {{ formatDate(previewUpdatedAt) }}</span>
        <a v-if="previewFileUrl" :href="previewFileUrl" target="_blank" rel="noopener">下载原始 PDF</a>
      </div>
      <div class="html-preview preview-dialog-body" v-html="previewHtml"></div>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, reactive, nextTick, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance, UploadRequestOptions } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { fetchProducts, type ProductRow } from '@/api/products'
  import {
    fetchHelpDocuments,
    fetchHelpDocumentById,
    createHelpDocument,
    updateHelpDocument,
    deleteHelpDocument,
    deleteHelpPdfByPath,
    deleteHelpPdfByUrl,
    uploadHelpPdf,
    type HelpDocumentRow,
    type HelpTocItem
  } from '@/api/help-documents'
  import { parsePdfToHtml } from '@/utils/pdf-to-html'

  defineOptions({ name: 'HelpCenter' })

  const MAX_PDF_MB = 30

  /** 产品列表（来自产品管理） */
  const productList = ref<ProductRow[]>([])
  const productOptions = computed(() =>
    productList.value.map((p) => ({
      label: p.title,
      slug: p.slug || p.title
    }))
  )

  /** 列表数据 */
  const allDocs = ref<HelpDocumentRow[]>([])
  const loading = ref(false)
  const keyword = ref('')
  const searchInput = ref('')

  const filteredDocs = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (!kw) return allDocs.value
    return allDocs.value.filter((row) =>
      [row.product_name, row.title, row.summary, row.file_name]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(kw))
    )
  })

  const pagination = ref({ current: 1, size: 10, total: 0 })

  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    return filteredDocs.value.slice(start, start + size)
  })

  const columns: ColumnOption[] = [
    {
      prop: 'product_name',
      label: '产品名称',
      minWidth: 170,
      useSlot: true,
      slotName: 'product'
    },
    { prop: 'title', label: '文档标题', minWidth: 210, showOverflowTooltip: true },
    { prop: 'summary', label: '帮助摘要', minWidth: 260, showOverflowTooltip: true },
    {
      prop: 'file_name',
      label: 'PDF 附件',
      minWidth: 180,
      useSlot: true,
      slotName: 'file',
      showOverflowTooltip: true
    },
    {
      prop: 'is_published',
      label: '前台展示',
      width: 120,
      align: 'center',
      useSlot: true,
      slotName: 'status'
    },
    {
      prop: 'updated_at',
      label: '更新时间',
      width: 170,
      align: 'center',
      useSlot: true,
      slotName: 'updatedAt'
    },
    {
      prop: 'operation',
      label: '管理',
      width: 150,
      align: 'center',
      fixed: 'right',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  /** 弹窗 */
  const dialogVisible = ref(false)
  const dialogTitle = ref('新增帮助文档')
  const isEdit = ref(false)
  const editingId = ref('')
  const saving = ref(false)
  const formRef = ref<FormInstance>()

  const formData = reactive({
    product_name: '',
    product_slug: '',
    title: '',
    summary: '',
    file_name: '',
    file_size: 0,
    file_url: '',
    content_html: '',
    toc: [] as HelpTocItem[],
    page_count: 0,
    sort_order: 0,
    is_published: true
  })

  const formRules = {
    product_name: [{ required: true, message: '请选择或输入产品名称', trigger: 'change' }],
    title: [{ required: true, message: '请输入文档标题', trigger: 'blur' }],
    summary: [{ required: true, message: '请输入帮助摘要', trigger: 'blur' }]
  }

  /** 解析状态 */
  const parsing = ref(false)
  const showProgress = ref(false)
  const parsePercent = ref(0)
  const parseStage = ref('')
  const previewMode = ref<'preview' | 'source'>('preview')
  const previewRef = ref<HTMLElement>()

  /** 本次弹窗内新上传但尚未保存的 PDF 路径（取消时清理） */
  const pendingPdfPaths = ref<string[]>([])
  /** 编辑前的 PDF 地址（替换文件并保存后清理旧文件） */
  const originalFileUrl = ref('')

  /** 预览弹窗 */
  const previewVisible = ref(false)
  const previewTitle = ref('')
  const previewProduct = ref('')
  const previewHtml = ref('')
  const previewFileUrl = ref('')
  const previewUpdatedAt = ref('')
  const previewPageCount = ref(0)

  const htmlTextLength = computed(() => stripHtml(formData.content_html).length)

  /** 加载列表 */
  const loadList = async () => {
    loading.value = true
    try {
      allDocs.value = await fetchHelpDocuments()
      pagination.value.total = filteredDocs.value.length
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载帮助文档失败')
    } finally {
      loading.value = false
    }
  }

  /** 加载产品下拉 */
  const loadProducts = async () => {
    try {
      productList.value = await fetchProducts()
    } catch (e) {
      console.error('加载产品列表失败:', e)
    }
  }

  const refreshData = () => {
    loadProducts()
    loadList()
  }

  const handleQuery = () => {
    keyword.value = searchInput.value.trim()
    pagination.value.current = 1
    pagination.value.total = filteredDocs.value.length
  }

  const handleReset = () => {
    searchInput.value = ''
    keyword.value = ''
    pagination.value.current = 1
    refreshData()
  }

  const handleSizeChange = (val: number) => {
    pagination.value.size = val
    pagination.value.current = 1
  }

  const handleCurrentChange = (val: number) => {
    pagination.value.current = val
  }

  /** 重置表单 */
  const resetForm = () => {
    editingId.value = ''
    formData.product_name = ''
    formData.product_slug = ''
    formData.title = ''
    formData.summary = ''
    formData.file_name = ''
    formData.file_size = 0
    formData.file_url = ''
    formData.content_html = ''
    formData.toc = []
    formData.page_count = 0
    formData.sort_order = 0
    formData.is_published = true
    parsing.value = false
    showProgress.value = false
    parsePercent.value = 0
    parseStage.value = ''
    previewMode.value = 'preview'
    pendingPdfPaths.value = []
    originalFileUrl.value = ''
  }

  const handleAdd = () => {
    isEdit.value = false
    dialogTitle.value = '新增帮助文档'
    resetForm()
    formData.sort_order =
      allDocs.value.reduce((max, row) => Math.max(max, row.sort_order ?? 0), 0) + 1
    dialogVisible.value = true
  }

  const handleEdit = async (row: HelpDocumentRow) => {
    try {
      const detail = await fetchHelpDocumentById(row.id)
      if (!detail) {
        ElMessage.error('文档不存在或已被删除')
        return
      }
      isEdit.value = true
      editingId.value = detail.id
      dialogTitle.value = '编辑帮助文档'
      resetForm()
      editingId.value = detail.id
      Object.assign(formData, {
        product_name: detail.product_name,
        product_slug: detail.product_slug,
        title: detail.title,
        summary: detail.summary,
        file_name: detail.file_name,
        file_size: detail.file_size,
        file_url: detail.file_url,
        content_html: detail.content_html,
        toc: Array.isArray(detail.toc) ? detail.toc : [],
        page_count: detail.page_count ?? 0,
        sort_order: detail.sort_order ?? 0,
        is_published: detail.is_published !== false
      })
      originalFileUrl.value = detail.file_url || ''
      // 兼容旧数据：按正文标题补全目录与锚点，已有目录则保留原顺序
      if (/<h[1-3][\s>]/i.test(formData.content_html)) {
        syncTocFromHtml(formData.toc.length > 0)
      }
      dialogVisible.value = true
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载文档详情失败')
    }
  }

  /** 打开预览 */
  const handlePreview = async (row: HelpDocumentRow) => {
    try {
      const detail = await fetchHelpDocumentById(row.id)
      if (!detail) {
        ElMessage.error('文档不存在或已被删除')
        return
      }
      previewTitle.value = detail.title
      previewProduct.value = detail.product_name
      previewHtml.value = detail.content_html || '<p>暂无正文内容</p>'
      previewFileUrl.value = detail.file_url || ''
      previewUpdatedAt.value = detail.updated_at || detail.created_at || ''
      previewPageCount.value = detail.page_count || 0
      previewVisible.value = true
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载文档详情失败')
    }
  }

  /** 切换前台展示 */
  const handleStatusChange = async (row: HelpDocumentRow, value: string | number | boolean) => {
    const next = Boolean(value)
    const prev = row.is_published !== false
    if (next === prev) return
    row.is_published = next
    try {
      await updateHelpDocument(row.id, { is_published: next })
      ElMessage.success(next ? '已在前台展示' : '已下架，前台不再展示')
    } catch (e: any) {
      row.is_published = prev
      console.error(e)
      ElMessage.error(e?.message || '状态更新失败')
    }
  }

  /** 删除 */
  const handleDelete = (row: HelpDocumentRow) => {
    ElMessageBox.confirm(`确定要删除帮助文档「${row.title}」吗？`, '提示', {
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteHelpDocument(row)
          ElMessage.success('删除成功')
          await loadList()
        } catch (e: any) {
          console.error(e)
          ElMessage.error(e?.message || '删除失败')
        }
      })
      .catch(() => {})
  }

  /** 产品选择变化：同步 slug */
  const handleProductChange = (name: string) => {
    const found = productList.value.find((p) => p.title === name)
    formData.product_slug = found?.slug || name.trim()
  }

  /** PDF 上传前校验 */
  const handlePdfBeforeUpload = (file: File) => {
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()
    if (ext !== '.pdf' && file.type !== 'application/pdf') {
      ElMessage.error('仅支持 PDF（.pdf）格式')
      return false
    }
    const sizeMb = file.size / 1024 / 1024
    if (sizeMb > MAX_PDF_MB) {
      ElMessage.error(`PDF 大小不能超过 ${MAX_PDF_MB}MB，当前 ${sizeMb.toFixed(2)}MB`)
      return false
    }
    return true
  }

  /** 上传并解析 PDF */
  const handlePdfUpload = async (options: UploadRequestOptions) => {
    const file = options.file
    parsing.value = true
    showProgress.value = true
    parsePercent.value = 0
    parseStage.value = '正在上传 PDF...'

    try {
      // 上一次上传尚未保存的文件先清理，避免产生孤儿文件
      if (pendingPdfPaths.value.length) {
        await Promise.all(pendingPdfPaths.value.map((path) => deleteHelpPdfByPath(path)))
        pendingPdfPaths.value = []
      }

      const { url, path } = await uploadHelpPdf(file)
      pendingPdfPaths.value.push(path)
      formData.file_name = file.name
      formData.file_size = file.size
      formData.file_url = url
      parsePercent.value = 15
      parseStage.value = 'PDF 已上传，正在解析文本...'

      const result = await parsePdfToHtml(file, (percent, stage) => {
        parsePercent.value = Math.min(99, 15 + Math.round(percent * 0.84))
        parseStage.value = stage
      })

      formData.content_html = result.html
      formData.toc = result.toc
      formData.page_count = result.pageCount
      if (!formData.title.trim()) {
        formData.title = result.title || file.name.replace(/\.pdf$/i, '')
      }
      if (!formData.summary.trim()) {
        formData.summary =
          result.mode === 'image'
            ? `扫描版文档，共 ${result.pageCount} 页，以图片形式展示`
            : buildSummary(result.html)
      }
      parsePercent.value = 100
      if (result.mode === 'image') {
        parseStage.value = `已生成页面图片，共 ${result.pageCount} 页`
        ElMessage.success(`PDF 未提取到文字，已按页面图片生成，共 ${result.pageCount} 页`)
      } else {
        parseStage.value = `解析完成，共 ${result.pageCount} 页`
        ElMessage.success(
          `PDF 解析完成，共 ${result.pageCount} 页，提取 ${result.textLength} 个字符`
        )
      }
      options.onSuccess?.({ url })
    } catch (e: any) {
      console.error(e)
      parseStage.value = e?.message || 'PDF 解析失败'
      ElMessage.error(e?.message || 'PDF 解析失败')
      options.onError?.(e)
    } finally {
      parsing.value = false
    }
  }

  /** 移除 PDF */
  const removePdf = () => {
    if (pendingPdfPaths.value.length) {
      const pending = pendingPdfPaths.value.slice()
      pendingPdfPaths.value = []
      pending.forEach((path) => deleteHelpPdfByPath(path))
    }
    formData.file_name = ''
    formData.file_size = 0
    formData.file_url = ''
    showProgress.value = false
    parsePercent.value = 0
    parseStage.value = ''
  }

  /* ---------------- 正文 / 目录编辑 ---------------- */

  /** 将正文 HTML 解析为可编辑的 DOM 根节点 */
  const parseContentRoot = (html: string): HTMLElement | null => {
    if (!html) return null
    const doc = new DOMParser().parseFromString(
      `<div id="__help_root">${html}</div>`,
      'text/html'
    )
    return doc.getElementById('__help_root')
  }

  /** 按正文中的 H1~H3 重新生成目录；keepOrder 为 true 时保留已有目录顺序 */
  const syncTocFromHtml = (keepOrder = false) => {
    const root = parseContentRoot(formData.content_html)
    if (!root) {
      formData.toc = []
      return
    }
    const oldPages = new Map(formData.toc.map((item) => [item.id, item.page]))
    const usedIds = new Set<string>()
    const entries: HelpTocItem[] = []

    root.querySelectorAll('h1, h2, h3').forEach((node, index) => {
      const el = node as HTMLElement
      const title = (el.textContent || '').trim()
      if (!title) return

      let id = el.getAttribute('id') || ''
      if (!id || usedIds.has(id)) {
        let seq = index
        while (usedIds.has(`help-sec-${seq}`)) seq += 1
        id = `help-sec-${seq}`
        el.setAttribute('id', id)
      }
      usedIds.add(id)
      entries.push({
        id,
        title,
        page: oldPages.get(id) || 0,
        level: Number(el.tagName.slice(1)) as 1 | 2 | 3
      })
    })

    if (!entries.length) {
      formData.toc = []
      return
    }

    formData.content_html = root.innerHTML

    if (keepOrder && formData.toc.length) {
      const remaining = new Map(entries.map((entry) => [entry.id, entry]))
      const ordered: HelpTocItem[] = []
      for (const item of formData.toc) {
        const entry = remaining.get(item.id)
        if (!entry) continue
        ordered.push(entry)
        remaining.delete(item.id)
      }
      ordered.push(...remaining.values())
      formData.toc = ordered
    } else {
      formData.toc = entries
    }
  }

  /** 从正文提取目录 */
  const handleExtractToc = () => {
    if (!formData.content_html.trim()) {
      ElMessage.warning('正文内容为空，无法提取目录')
      return
    }
    syncTocFromHtml(true)
    ElMessage.success(`目录已更新，共 ${formData.toc.length} 项`)
  }

  /** 按 id 在根节点中查找正文标题 */
  const findHeading = (root: HTMLElement, id: string): HTMLElement | null =>
    (Array.from(root.querySelectorAll('h1, h2, h3')).find(
      (el) => el.id === id
    ) as HTMLElement | undefined) || null

  /** 修改目录标题时同步正文标题 */
  const handleTocTitleChange = (item: HelpTocItem) => {
    const title = item.title.trim()
    const root = parseContentRoot(formData.content_html)
    const heading = root ? findHeading(root, item.id) : null

    if (!title) {
      ElMessage.warning('目录标题不能为空')
      item.title = heading?.textContent?.trim() || '未命名章节'
      return
    }
    item.title = title
    if (root && heading) {
      heading.textContent = title
      formData.content_html = root.innerHTML
    }
  }

  /** 修改目录层级时同步正文标题标签（h1/h2/h3） */
  const handleTocLevelChange = (item: HelpTocItem) => {
    const root = parseContentRoot(formData.content_html)
    const heading = root ? findHeading(root, item.id) : null
    if (!root || !heading) return
    const tag = `h${item.level}`
    if (heading.tagName.toLowerCase() === tag) return

    const next = root.ownerDocument.createElement(tag)
    for (const attr of Array.from(heading.attributes)) {
      next.setAttribute(attr.name, attr.value)
    }
    next.innerHTML = heading.innerHTML
    heading.replaceWith(next)
    formData.content_html = root.innerHTML
  }

  /** 调整目录顺序（仅影响前台目录展示顺序） */
  const moveToc = (index: number, offset: number) => {
    const target = index + offset
    if (target < 0 || target >= formData.toc.length) return
    const list = formData.toc.slice()
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)
    formData.toc = list
  }

  /** 删除目录项（不删除正文标题） */
  const removeToc = (index: number) => {
    formData.toc = formData.toc.filter((_, i) => i !== index)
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

      const root = parseContentRoot(formData.content_html)
      if (!root) return

      const usedIds = new Set(
        Array.from(root.querySelectorAll('[id]')).map((el) => el.getAttribute('id') || '')
      )
      let seq = formData.toc.length
      while (usedIds.has(`help-sec-${seq}`)) seq += 1
      const id = `help-sec-${seq}`

      const heading = root.ownerDocument.createElement('h2')
      heading.setAttribute('id', id)
      heading.textContent = title
      root.appendChild(heading)

      formData.content_html = root.innerHTML
      formData.toc.push({ id, title, page: 0, level: 2 })
      await nextTick()
      scrollToToc(id)
    } catch {
      // 用户取消
    }
  }

  /** 在预览区定位到指定标题 */
  const scrollToToc = (id: string) => {
    if (previewMode.value !== 'preview') previewMode.value = 'preview'
    nextTick(() => {
      const target = Array.from(
        previewRef.value?.querySelectorAll<HTMLElement>('[id]') || []
      ).find((el) => el.id === id)
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  /** 保存 */
  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate(async (valid) => {
      if (!valid) return
      if (!formData.content_html.trim()) {
        ElMessage.error('请先上传 PDF 并等待解析完成')
        return
      }
      saving.value = true
      try {
        const payload = {
          product_slug: formData.product_slug || formData.product_name.trim(),
          product_name: formData.product_name.trim(),
          title: formData.title.trim(),
          summary: formData.summary.trim(),
          file_name: formData.file_name,
          file_size: Number(formData.file_size) || 0,
          file_url: formData.file_url,
          content_html: formData.content_html,
          toc: formData.toc,
          page_count: formData.page_count,
          sort_order: formData.sort_order ?? 0,
          is_published: formData.is_published
        }
        if (isEdit.value) {
          await updateHelpDocument(editingId.value, payload)
          ElMessage.success('编辑成功')
        } else {
          await createHelpDocument(payload)
          ElMessage.success('新增成功')
        }

        // 保存成功：本次上传已被数据库引用，替换文件时清理旧 PDF
        const previousFileUrl = originalFileUrl.value
        pendingPdfPaths.value = []
        originalFileUrl.value = ''
        if (previousFileUrl && previousFileUrl !== payload.file_url) {
          await deleteHelpPdfByUrl(previousFileUrl)
        }

        dialogVisible.value = false
        await loadList()
      } catch (e: any) {
        console.error(e)
        ElMessage.error(e?.message || '保存失败')
      } finally {
        saving.value = false
      }
    })
  }

  const handleDialogClose = () => {
    formRef.value?.resetFields()
    // 取消/关闭弹窗时，清理本次上传但未保存的 PDF
    const pending = pendingPdfPaths.value.slice()
    pendingPdfPaths.value = []
    originalFileUrl.value = ''
    resetForm()
    pending.forEach((path) => deleteHelpPdfByPath(path))
  }

  const openFile = (url: string) => {
    window.open(url, '_blank', 'noopener')
  }

  /** 工具函数 */
  const formatDate = (value?: string) => {
    if (!value) return '-'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
  }

  const formatFileSize = (size: number) => {
    if (!size) return ''
    if (size < 1024) return `${size} B`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${(size / 1024 / 1024).toFixed(2)} MB`
  }

  const stripHtml = (html: string) =>
    html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim()

  const buildSummary = (html: string) => {
    const text = stripHtml(html)
    return text.length > 100 ? text.slice(0, 100) + '…' : text
  }

  onMounted(() => {
    loadProducts()
    loadList()
  })
</script>

<style lang="scss" scoped>
  .help-page {
    display: flex;
    flex-direction: column;
  }

  .help-page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .help-page-title {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  .help-page-desc {
    margin: 6px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
  }

  .add-btn {
    flex-shrink: 0;
  }

  .help-search-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 18px 0 16px;
    flex-wrap: wrap;
  }

  .help-search-input {
    width: 300px;
    max-width: 100%;
  }

  .product-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .product-name {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .product-slug {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .file-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    color: var(--el-color-primary);
  }

  .file-icon {
    font-size: 16px;
    flex-shrink: 0;
  }

  .file-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .status-text {
    font-size: 12px;
    color: var(--el-color-success);

    &.is-off {
      color: var(--el-text-color-secondary);
    }
  }

  .updated-at {
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .operation-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 200px;
    gap: 0 16px;
  }

  .pdf-upload-area {
    width: 100%;
  }

  .pdf-uploader {
    width: 100%;

    :deep(.el-upload-dragger) {
      padding: 18px 12px;
      border-radius: 8px;
    }
  }

  .pdf-drag-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .pdf-drag-icon {
    font-size: 30px;
    color: var(--el-color-primary);
  }

  .pdf-drag-title {
    margin: 4px 0 0;
    font-size: 14px;
    color: var(--el-text-color-regular);

    em {
      color: var(--el-color-primary);
      font-style: normal;
    }
  }

  .pdf-drag-hint {
    margin: 0;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .pdf-file-card {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
    padding: 8px 12px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
    background: var(--el-fill-color-lighter);
  }

  .pdf-file-icon {
    font-size: 22px;
    color: #e5484d;
  }

  .pdf-file-main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .pdf-file-name {
    font-size: 13px;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pdf-file-size {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .pdf-progress {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }

  .pdf-progress :deep(.el-progress) {
    flex: 1;
  }

  .pdf-progress-text {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    white-space: nowrap;

    &.is-done {
      color: var(--el-color-success);
    }
  }

  .editor-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 330px;
    gap: 14px;
    width: 100%;
    align-items: stretch;
  }

  .editor-panel,
  .toc-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
    overflow: hidden;
    background: #fff;
  }

  .editor-panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    background: var(--el-fill-color-lighter);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .editor-panel-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .editor-panel-sub {
    font-size: 12px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
  }

  .editor-body {
    height: 430px;
  }

  .result-tabs {
    display: flex;
    gap: 4px;
  }

  .result-tab {
    padding: 4px 12px;
    font-size: 13px;
    border-radius: 6px;
    color: var(--el-text-color-regular);
    background: transparent;
    border: none;
    cursor: pointer;
    transition: all 0.15s;

    &:hover {
      color: var(--el-color-primary);
    }

    &.active {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }
  }

  .html-preview {
    padding: 16px;
    line-height: 1.8;
    color: var(--el-text-color-regular);
    overflow-y: auto;

    :deep(h1) {
      font-size: 22px;
      font-weight: 700;
      margin: 18px 0 10px;
    }

    :deep(h2) {
      font-size: 18px;
      font-weight: 700;
      margin: 16px 0 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid var(--el-border-color-lighter);
    }

    :deep(h3) {
      font-size: 15px;
      font-weight: 600;
      margin: 14px 0 6px;
    }

    :deep(p) {
      margin: 8px 0;
    }

    :deep(ul),
    :deep(ol) {
      padding-left: 22px;
      margin: 8px 0;
    }

    :deep(li) {
      margin: 4px 0;
    }

    :deep(a) {
      color: var(--el-color-primary);
      text-decoration: underline;
    }

    :deep(img) {
      max-width: 100%;
      height: auto;
    }
  }

  .source-body {
    display: flex;
    flex-direction: column;
    padding: 10px;
  }

  .html-source-editor {
    display: flex;
    flex: 1;

    :deep(.el-textarea__inner) {
      height: 100%;
      resize: none;
      font-family: Consolas, Monaco, 'Courier New', monospace;
      font-size: 12px;
      line-height: 1.6;
    }
  }

  .source-tip {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .toc-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    height: 430px;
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
  }

  @media (max-width: 1100px) {
    .editor-grid {
      grid-template-columns: 1fr;
    }
  }

  .preview-dialog-meta {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 12px;
    font-size: 13px;
    color: var(--el-text-color-secondary);

    a {
      color: var(--el-color-primary);
    }
  }

  .preview-dialog-body {
    max-height: 68vh;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
    background: #fff;
  }
</style>

<style lang="scss">
  /* 帮助文档编辑弹窗：内容较长时弹窗内部滚动 */
  .help-edit-dialog {
    .el-dialog__body {
      max-height: 76vh;
      padding-top: 8px;
      overflow-y: auto;
    }
  }
</style>
