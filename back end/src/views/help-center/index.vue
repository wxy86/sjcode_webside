<!-- 帮助管理页面 -->
<template>
  <div class="help-page art-full-height">
    <ElCard v-if="!contentEditing" class="art-table-card">
      <!-- 页面标题与查询区 -->
      <div class="help-page-header">
        <h2 class="help-page-title">帮助文档管理</h2>
        <p class="help-page-desc">
          维护各产品对应的 Markdown 帮助文档，上传后自动解析为前端可用的 HTML 结构。
        </p>
        <div class="help-search-row">
          <span class="help-search-label">产品名称</span>
          <ElInput
            v-model="searchInput"
            placeholder="请输入产品名称关键字"
            clearable
            class="help-search-input"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
          <ElButton type="primary" @click="handleQuery">查询</ElButton>
          <ElButton @click="handleReset">重置</ElButton>
          <ElButton type="success" class="add-btn" @click="handleAdd">
            <ArtSvgIcon icon="ri:add-line" class="mr-1" />
            新增帮助
          </ElButton>
        </div>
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
        <!-- 帮助摘要列 -->
        <template #summary="{ row }">
          <div class="summary-cell">
            <ArtSvgIcon icon="ri:file-text-line" class="summary-icon" />
            <span class="summary-text">{{ row.summary }}</span>
          </div>
        </template>

        <!-- 文档上传进度列 -->
        <template #progress="{ row }">
          <div class="progress-cell">
            <ElProgress
              :percentage="row.uploadProgress"
              :status="progressStatus(row)"
              :stroke-width="14"
              :text-inside="true"
            />
            <span class="progress-doc-count">
              {{ row.docCount }} 个文档
            </span>
          </div>
        </template>

        <!-- 操作列 -->
        <template #operation="{ row }">
          <ElDropdown trigger="hover" placement="bottom-end" @command="(cmd) => handleCommand(cmd, row)">
            <ElButton class="more-btn" text>
              <ArtSvgIcon icon="ri:more-2-line" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="edit">
                  <ArtSvgIcon icon="ri:edit-line" class="mr-1" />编辑
                </ElDropdownItem>
                <ElDropdownItem command="content">
                  <ArtSvgIcon icon="ri:article-line" class="mr-1" />正文管理
                </ElDropdownItem>
                <ElDropdownItem command="delete" divided>
                  <ArtSvgIcon icon="ri:delete-bin-line" class="mr-1" />删除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ArtTable>
    </ElCard>

    <!-- 正文编辑视图 -->
    <div v-else class="content-edit-view">
      <div class="content-edit-header">
        <ElButton link class="back-btn" @click="closeContentEditor">
          <ArtSvgIcon icon="ri:arrow-left-s-line" />
          返回列表
        </ElButton>
        <span class="breadcrumb-sep">/</span>
        <span class="current-title">正文编辑</span>
        <div class="header-actions">
          <ElButton type="primary" @click="handleSaveContent">保存正文</ElButton>
        </div>
      </div>

      <!-- 帮助信息 -->
      <ElCard class="info-card" shadow="never">
        <div class="info-grid">
          <div class="info-row">
            <span class="info-label">产品名称：</span>
            <span class="info-value">{{ currentHelp?.productName }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">帮助摘要：</span>
            <span class="info-value">{{ currentHelp?.summary }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">关联文档：</span>
            <span v-if="currentDoc" class="doc-link">
              <ArtSvgIcon :icon="docIcon(currentDoc.type)" />
              {{ currentDoc.name }} · {{ currentDoc.size }}
            </span>
            <span v-else class="info-value info-empty">暂无关联文档</span>
          </div>
          <div class="info-row">
            <span class="info-label">最近更新：</span>
            <span class="info-value">{{ contentUpdatedAt }}</span>
          </div>
        </div>
      </ElCard>

      <!-- 正文内容 -->
      <ElCard class="editor-card" shadow="never">
        <template #header>
          <div class="editor-card-header">
            <span>正文内容</span>
            <span class="editor-hint">基于上传 .md 文件解析结果编辑，可视化富文本编辑器</span>
          </div>
        </template>
        <ArtWangEditor
          ref="editorRef"
          v-model="contentHtml"
          height="480px"
          placeholder="在此编辑正文内容..."
          :exclude-keys="[]"
        />
      </ElCard>
    </div>

    <!-- 新增/编辑弹窗 -->
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="720px"
      @close="handleDialogClose"
    >
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="110px">
        <ElFormItem label="产品名称" prop="productName">
          <ElSelect
            v-model="formData.productName"
            placeholder="请选择产品"
            filterable
            clearable
            style="width: 100%"
          >
            <ElOption
              v-for="item in productOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="帮助摘要" prop="summary">
          <ElInput
            v-model="formData.summary"
            type="textarea"
            :rows="3"
            placeholder="请输入帮助摘要"
            maxlength="200"
            show-word-limit
          />
        </ElFormItem>

        <!-- 文档上传 -->
        <ElFormItem label="文档上传">
          <div class="doc-upload-section">
            <ElUpload
              :show-file-list="false"
              :before-upload="handleDocBeforeUpload"
              :http-request="handleDocUpload"
              accept=".md"
              drag
              class="doc-drag-uploader"
            >
              <div class="doc-drag-content">
                <ArtSvgIcon icon="ri:upload-cloud-2-line" class="doc-drag-icon" />
                <p class="doc-drag-title">将 .md 文件拖到此处，或<em>点击上传</em></p>
                <p class="doc-drag-hint">仅支持 .md 文件，≤ 2MB，上传后自动解析为 HTML 预览</p>
              </div>
            </ElUpload>
          </div>
        </ElFormItem>

        <!-- 当前文档 -->
        <ElFormItem v-if="currentDocItem" label="当前文档">
          <div class="current-doc">
            <ArtSvgIcon :icon="docIcon(currentDocItem.type)" class="current-doc-icon" />
            <span class="current-doc-name">{{ currentDocItem.name }}</span>
            <span class="current-doc-size">{{ currentDocItem.size }}</span>
            <ElButton type="danger" link class="current-doc-remove" @click="removeCurrentDoc">
              移除
            </ElButton>
          </div>
        </ElFormItem>

        <!-- 上传进度 -->
        <ElFormItem v-if="currentDocItem || uploading" label="上传进度">
          <div class="upload-progress-row">
            <ElProgress
              :percentage="uploadPercent"
              :stroke-width="8"
              :show-text="false"
              :status="!uploading && uploadPercent === 100 ? 'success' : ''"
              class="upload-progress-bar"
            />
            <span class="upload-progress-text" :class="{ 'is-done': !uploading && uploadPercent === 100 }">
              <ArtSvgIcon
                v-if="!uploading && uploadPercent === 100"
                icon="ri:checkbox-circle-fill"
              />
              {{ uploading ? parseStage : '解析完成' }}
            </span>
          </div>
        </ElFormItem>

        <!-- Markdown 原文 -->
        <ElFormItem v-if="markdownSource" label="Markdown 原文">
          <div class="markdown-box">
            <pre class="markdown-source">{{ markdownSource }}</pre>
            <div class="markdown-note">
              Markdown 原文由上传 .md 文件自动解析生成，需修改请在「编辑管理 → 正文编辑」中编辑富文本
            </div>
          </div>
        </ElFormItem>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" @click="handleSubmit">确定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, reactive } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { useProductData } from '@/hooks/useProductData'

  defineOptions({ name: 'HelpCenter' })

  /** 产品列表（共享数据源） */
  const { productOptions } = useProductData()

  /** 帮助数据 */
  const allHelp = ref<any[]>(generateHelpData())
  const searchKeyword = ref('')
  const searchInput = ref('')
  const loading = ref(false)

  const pagination = ref({
    current: 1,
    size: 10,
    total: allHelp.value.length
  })

  /** 表格列 */
  const columns: ColumnOption[] = [
    { prop: 'productName', label: '产品名称', minWidth: 200 },
    {
      prop: 'summary',
      label: '帮助摘要',
      minWidth: 300,
      useSlot: true,
      slotName: 'summary',
      showOverflowTooltip: true
    },
    {
      prop: 'progress',
      label: '文档上传进度',
      minWidth: 220,
      align: 'center',
      useSlot: true,
      slotName: 'progress'
    },
    {
      prop: 'operation',
      label: '编辑管理',
      width: 100,
      align: 'center',
      fixed: 'right',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  /** 弹窗状态 */
  const dialogVisible = ref(false)
  const dialogTitle = ref('新增帮助文档')
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()

  /** 表单 */
  const formData = reactive({
    id: 0,
    productName: '',
    summary: '',
    uploadProgress: 0,
    docCount: 0,
    docs: [] as DocItem[]
  })

  interface DocItem {
    name: string
    type: string
    size: string
    status: string
  }

  const formRules = {
    productName: [{ required: true, message: '请选择产品名称', trigger: 'change' }],
    summary: [{ required: true, message: '请输入帮助摘要', trigger: 'blur' }]
  }

  /** 上传/解析状态 */
  const uploading = ref(false)
  const parseProgress = ref(0)
  const parseStage = ref('')
  const markdownSource = ref('')

  /** 当前文档（取最后一份） */
  const currentDocItem = computed(() => formData.docs[formData.docs.length - 1] || null)

  /** 上传进度百分比 */
  const uploadPercent = computed(() => {
    if (uploading.value) return parseProgress.value
    return formData.docs.length > 0 ? 100 : 0
  })

  /** 生成 Markdown 原文示例 */
  const buildSampleMarkdown = (productName: string) => {
    const name = productName || '该产品'
    return `# 如何登录${name}？

- 打开登录页
- 输入账号密码
- 完成滑块验证

> 如忘记密码，请联系管理员重置。`
  }

  /** 过滤 */
  const filteredHelp = computed(() => {
    if (!searchKeyword.value) return allHelp.value
    return allHelp.value.filter((h) =>
      h.productName.toLowerCase().includes(searchKeyword.value.toLowerCase())
    )
  })

  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    return filteredHelp.value.slice(start, start + size)
  })

  const handleSearch = () => {
    pagination.value.current = 1
    pagination.value.total = filteredHelp.value.length
  }

  /** 查询 */
  const handleQuery = () => {
    searchKeyword.value = searchInput.value.trim()
    handleSearch()
  }

  /** 重置查询条件 */
  const handleReset = () => {
    searchInput.value = ''
    searchKeyword.value = ''
    handleSearch()
  }
  const handleSizeChange = (v: number) => { pagination.value.size = v; pagination.value.current = 1 }
  const handleCurrentChange = (v: number) => { pagination.value.current = v }

  const refreshData = () => {
    loading.value = true
    setTimeout(() => {
      allHelp.value = generateHelpData()
      pagination.value.total = allHelp.value.length
      pagination.value.current = 1
      loading.value = false
    }, 500)
  }

  const resetForm = () => {
    formData.id = 0
    formData.productName = ''
    formData.summary = ''
    formData.uploadProgress = 0
    formData.docCount = 0
    formData.docs = []
  }

  const handleAdd = () => {
    isEdit.value = false
    dialogTitle.value = '新增帮助文档'
    resetForm()
    markdownSource.value = ''
    dialogVisible.value = true
  }

  const handleEdit = (row: any) => {
    isEdit.value = true
    dialogTitle.value = '编辑帮助文档'
    Object.assign(formData, row)
    formData.docs = [...(row.docs || [])]
    markdownSource.value = buildSampleMarkdown(row.productName)
    dialogVisible.value = true
  }

  /** 下拉菜单命令 */
  const handleCommand = (cmd: string, row: any) => {
    switch (cmd) {
      case 'edit':
        handleEdit(row)
        break
      case 'content':
        handleContentManage(row)
        break
      case 'delete':
        handleDelete(row)
        break
    }
  }

  /** 正文编辑状态 */
  const contentEditing = ref(false)
  const currentHelp = ref<any>(null)
  const contentHtml = ref('')
  const contentUpdatedAt = ref('')
  const editorRef = ref<any>(null)

  const currentDoc = computed(() => currentHelp.value?.docs?.[0] || null)

  /** 编辑器挂载后回填内容 */
  const applyEditorContent = (html: string) => {
    let tries = 0
    const apply = () => {
      if (editorRef.value?.setHtml) {
        editorRef.value.setHtml(html || '')
        return
      }
      if (tries++ < 20) setTimeout(apply, 50)
    }
    apply()
  }

  const formatNow = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  /** 打开正文编辑 */
  const handleContentManage = (row: any) => {
    // 表格插槽中的 row 可能是副本，统一从数据源取原始行
    const target = allHelp.value.find((h) => h.id === row.id) || row
    currentHelp.value = target
    contentHtml.value = target.contentHtml || ''
    contentUpdatedAt.value = target.updatedAt || formatNow()
    contentEditing.value = true
    applyEditorContent(contentHtml.value)
  }

  const closeContentEditor = () => {
    contentEditing.value = false
    currentHelp.value = null
  }

  /** 保存正文 */
  const handleSaveContent = () => {
    if (!currentHelp.value) return
    let html = editorRef.value?.getHtml?.() ?? contentHtml.value
    // 兜底：编辑器模型为空但可视区域已有内容时，直接取当前 DOM
    const editable = editorRef.value?.getEditor?.()?.getEditableContainer?.()
    if ((!html || html === '<p><br></p>') && editable?.innerText?.trim()) {
      const clone = editable.cloneNode(true) as HTMLElement
      clone.querySelectorAll('[data-slate-placeholder]').forEach((node) => node.remove())
      html = clone.innerHTML
    }
    contentHtml.value = html
    const updatedAt = formatNow()
    const target = allHelp.value.find((h) => h.id === currentHelp.value.id)
    if (target) {
      target.contentHtml = html
      target.updatedAt = updatedAt
    }
    currentHelp.value.contentHtml = html
    currentHelp.value.updatedAt = updatedAt
    contentUpdatedAt.value = updatedAt
    ElMessage.success('正文已保存')
  }

  const handleDelete = (row: any) => {
    ElMessageBox.confirm(`确定要删除「${row.productName}」的帮助文档吗？`, '提示', {
      type: 'warning'
    }).then(() => {
      allHelp.value = allHelp.value.filter((h) => h.id !== row.id)
      pagination.value.total = allHelp.value.length
      ElMessage.success('删除成功')
    }).catch(() => {})
  }

  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate((valid) => {
      if (!valid) return
      if (isEdit.value) {
        const idx = allHelp.value.findIndex((h) => h.id === formData.id)
        if (idx !== -1) {
          formData.docCount = formData.docs.length
          formData.uploadProgress = formData.docs.length > 0 ? 100 : 0
          allHelp.value[idx] = { ...formData }
        }
        ElMessage.success('编辑成功')
      } else {
        const newId = Math.max(...allHelp.value.map((h) => h.id), 0) + 1
        formData.id = newId
        formData.docCount = formData.docs.length
        formData.uploadProgress = formData.docs.length > 0 ? 100 : 0
        allHelp.value.push({ ...formData })
        pagination.value.total = allHelp.value.length
        ElMessage.success('新增成功')
      }
      dialogVisible.value = false
    })
  }

  const handleDialogClose = () => {
    formRef.value?.resetFields()
    clearParseTimer()
    resetForm()
    uploading.value = false
    parseProgress.value = 0
    parseStage.value = ''
    markdownSource.value = ''
  }

  /** 文档上传前校验 */
  const ALLOWED_EXTS = ['.md']
  const MAX_DOC_MB = 2

  const handleDocBeforeUpload = (file: File) => {
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()
    if (!ALLOWED_EXTS.includes(ext)) {
      ElMessage.error('仅支持 Markdown（.md）格式')
      return false
    }
    const sizeMb = file.size / 1024 / 1024
    if (sizeMb > MAX_DOC_MB) {
      ElMessage.error(`文档大小不能超过 ${MAX_DOC_MB}MB，当前 ${sizeMb.toFixed(2)}MB`)
      return false
    }
    return true
  }

  /** 模拟 Markdown 上传 + 自动解析 */
  let parseTimer: ReturnType<typeof setInterval> | null = null

  const clearParseTimer = () => {
    if (parseTimer) {
      clearInterval(parseTimer)
      parseTimer = null
    }
  }

  const handleDocUpload = (options: any) => {
    const file = options.file
    uploading.value = true
    parseProgress.value = 0

    // 读取 Markdown 原文
    const reader = new FileReader()
    reader.onload = (e) => {
      if (!uploading.value) return
      markdownSource.value = (e.target?.result as string) || ''
    }
    reader.readAsText(file)

    const stages = [
      { progress: 20, text: '正在上传 Markdown 文档...' },
      { progress: 45, text: '正在解析 Markdown 内容...' },
      { progress: 70, text: '正在转换为网页（HTML）结构...' },
      { progress: 90, text: '正在生成前端可用的页面数据...' },
      { progress: 100, text: '解析完成' }
    ]

    let stepIdx = 0
    parseTimer = setInterval(() => {
      if (stepIdx >= stages.length) {
        clearParseTimer()
        formData.docs = [
          {
            name: file.name,
            type: '.md',
            size: (file.size / 1024 / 1024).toFixed(2) + 'MB',
            status: '已解析'
          }
        ]
        uploading.value = false
        ElMessage.success('Markdown 已解析并生成网页结构')
        return
      }
      parseProgress.value = stages[stepIdx].progress
      parseStage.value = stages[stepIdx].text
      stepIdx++
    }, 600)
  }

  /** 移除当前文档 */
  const removeCurrentDoc = () => {
    formData.docs.pop()
    markdownSource.value = ''
    parseProgress.value = 0
  }

  /** 进度状态 */
  const progressStatus = (row: any) => {
    if (row.uploadProgress === 0) return ''
    if (row.uploadProgress === 100) return 'success'
    return 'warning'
  }

  /** 文档图标 */
  const docIcon = (type: string) => {
    const icons: Record<string, string> = {
      '.pdf': 'ri:file-pdf-line',
      '.doc': 'ri:file-word-line',
      '.docx': 'ri:file-word-line',
      '.md': 'ri:markdown-line',
      '.html': 'ri:html5-line',
      '.txt': 'ri:file-text-line'
    }
    return icons[type] || 'ri:file-line'
  }

  /** 生成模拟数据 */
  function generateHelpData() {
    return [
      {
        id: 1,
        productName: '教务系统',
        summary: '涵盖排课、考务、成绩管理、教学评价等全流程操作文档',
        uploadProgress: 100,
        docCount: 4,
        docs: [
          { name: '教务系统使用手册.pdf', type: '.pdf', size: '2.35MB', status: '已解析' },
          { name: '排课操作指南.docx', type: '.docx', size: '1.20MB', status: '已解析' },
          { name: '成绩录入教程.md', type: '.md', size: '0.15MB', status: '已解析' },
          { name: '考务管理.html', type: '.html', size: '0.80MB', status: '已解析' }
        ]
      },
      {
        id: 2,
        productName: '实验室预约管理系统',
        summary: '设备预约、使用记录、实验室管理等操作文档',
        uploadProgress: 75,
        docCount: 3,
        docs: [
          { name: '实验室预约手册.pdf', type: '.pdf', size: '1.80MB', status: '已解析' },
          { name: '设备管理.docx', type: '.docx', size: '0.95MB', status: '已解析' },
          { name: '使用记录导出.md', type: '.md', size: '0.10MB', status: '解析中' }
        ]
      },
      {
        id: 3,
        productName: '文件执行与评审管理系统',
        summary: '文件上传、批复、执行、审批四大环节操作说明',
        uploadProgress: 100,
        docCount: 2,
        docs: [
          { name: '文件评审手册.pdf', type: '.pdf', size: '3.10MB', status: '已解析' },
          { name: '审批流程.docx', type: '.docx', size: '1.50MB', status: '已解析' }
        ]
      },
      {
        id: 4,
        productName: '人力资源管理系统 – 工资、绩效、考评、分析',
        summary: '绩效管理、工资管理、档案管理等模块操作文档',
        uploadProgress: 50,
        docCount: 2,
        docs: [
          { name: '人力资源系统手册.pdf', type: '.pdf', size: '4.20MB', status: '已解析' },
          { name: '工资管理.docx', type: '.docx', size: '2.00MB', status: '解析中' }
        ]
      },
      {
        id: 5,
        productName: '班牌系统 – 班级的综合信息窗口',
        summary: '班牌设备绑定、班级信息展示等操作说明',
        uploadProgress: 100,
        docCount: 1,
        docs: [
          { name: '班牌系统使用指南.pdf', type: '.pdf', size: '1.50MB', status: '已解析' }
        ]
      },
      {
        id: 6,
        productName: '课程档案管理智能系统',
        summary: '课程资料归档、教学过程留痕、检索调用等文档',
        uploadProgress: 0,
        docCount: 0,
        docs: []
      },
      {
        id: 7,
        productName: '实习易',
        summary: '企业端、教师端、学生端三端使用操作文档',
        uploadProgress: 100,
        docCount: 3,
        docs: [
          { name: '实习易-企业端.pdf', type: '.pdf', size: '2.00MB', status: '已解析' },
          { name: '实习易-教师端.pdf', type: '.pdf', size: '1.80MB', status: '已解析' },
          { name: '实习易-学生端.pdf', type: '.pdf', size: '1.60MB', status: '已解析' }
        ]
      },
      {
        id: 8,
        productName: '德育系统 – 学生德育评价系统',
        summary: '德育评分指标设置、加减分管理等操作文档',
        uploadProgress: 25,
        docCount: 1,
        docs: [
          { name: '德育系统手册.pdf', type: '.pdf', size: '2.50MB', status: '解析中' }
        ]
      },
      {
        id: 9,
        productName: '院长助手 – 学院概况数据统计与分析',
        summary: '数据分析、报表查看、决策支持等使用说明',
        uploadProgress: 100,
        docCount: 2,
        docs: [
          { name: '院长助手使用手册.pdf', type: '.pdf', size: '3.00MB', status: '已解析' },
          { name: '数据分析模块.md', type: '.md', size: '0.20MB', status: '已解析' }
        ]
      },
      {
        id: 10,
        productName: '报修系统',
        summary: '报修提交、维修跟踪、资产管理等操作文档',
        uploadProgress: 0,
        docCount: 0,
        docs: []
      }
    ]
  }
</script>

<style lang="scss" scoped>
  /* 页面标题与查询区 */
  .help-page-header {
    padding: 4px 4px 16px;
  }

  .help-page-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .help-page-desc {
    margin: 8px 0 18px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .help-search-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .help-search-label {
    font-size: 14px;
    color: var(--el-text-color-regular);
  }

  .help-search-input {
    width: 260px;
  }

  .help-search-row .add-btn {
    margin-left: auto;
  }

  /* 正文编辑视图 */
  .content-edit-view {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .content-edit-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 4px 8px;

    .back-btn {
      font-size: 13px;
      color: var(--el-text-color-regular);

      &:hover {
        color: var(--el-color-primary);
      }
    }

    .breadcrumb-sep {
      color: var(--el-text-color-placeholder);
    }

    .current-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .header-actions {
      margin-left: auto;
    }
  }

  .info-card,
  .editor-card {
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
  }

  .info-card :deep(.el-card__body) {
    padding: 18px 24px;
  }

  .info-grid {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .info-row {
    display: flex;
    font-size: 13px;
    line-height: 1.5;

    .info-label {
      width: 90px;
      flex: none;
      text-align: right;
      color: var(--el-text-color-secondary);
    }

    .info-value {
      color: var(--el-text-color-primary);
    }

    .info-empty {
      color: var(--el-text-color-placeholder);
    }

    .doc-link {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--el-text-color-primary);
    }
  }

  .editor-card {
    :deep(.el-card__header) {
      padding: 12px 20px;
    }

    :deep(.el-card__body) {
      padding: 0;
    }
  }

  .editor-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .editor-hint {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  /* 帮助摘要 */
  .summary-cell {
    display: flex;
    align-items: flex-start;
    gap: 6px;

    .summary-icon {
      margin-top: 2px;
      font-size: 16px;
      color: var(--el-text-color-secondary);
      flex-shrink: 0;
    }

    .summary-text {
      font-size: 13px;
      line-height: 1.6;
      color: var(--el-text-color-primary);
    }
  }

  /* 操作列三点按钮 */
  .more-btn {
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background-color: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
    cursor: pointer;
    transition: all 0.2s;

    :deep(svg) {
      font-size: 16px;
    }

    &:hover,
    &:focus {
      background-color: var(--el-color-primary-light-9);
      color: var(--el-color-primary);
    }
  }

  /* 文档进度 */
  .progress-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;

    :deep(.el-progress) {
      width: 160px;
    }

    .progress-doc-count {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  /* 弹窗内文档上传 */
  .doc-upload-section {
    width: 100%;
  }

  .doc-drag-uploader {
    width: 100%;

    :deep(.el-upload) {
      width: 100%;
    }

    :deep(.el-upload-dragger) {
      width: 100%;
      padding: 32px 20px;
      border: 2px dashed var(--el-border-color);
      border-radius: 8px;
      transition: all 0.25s;
    }

    :deep(.el-upload-dragger:hover) {
      border-color: var(--el-color-primary);
    }
  }

  .doc-drag-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .doc-drag-icon {
    font-size: 44px;
    color: var(--el-color-primary);
    opacity: 0.8;
  }

  .doc-drag-title {
    margin: 0;
    font-size: 14px;
    color: var(--el-text-color-primary);

    em {
      color: var(--el-color-primary);
      font-style: normal;
      text-decoration: underline;
    }
  }

  .doc-drag-hint {
    margin: 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  /* 当前文档 */
  .current-doc {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 10px 14px;
    border-radius: 6px;
    background-color: var(--el-fill-color-light);
  }

  .current-doc-icon {
    font-size: 16px;
    color: var(--el-text-color-secondary);
    flex-shrink: 0;
  }

  .current-doc-name {
    font-size: 13px;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .current-doc-size {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .current-doc-remove {
    margin-left: auto;
    font-size: 13px;
  }

  /* 上传进度 */
  .upload-progress-row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
  }

  .upload-progress-bar {
    flex: 1;

    :deep(.el-progress-bar__outer) {
      background-color: var(--el-fill-color);
    }
  }

  .upload-progress-text {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    font-size: 13px;
    color: var(--el-text-color-secondary);

    &.is-done {
      color: var(--el-color-success);
    }
  }

  /* Markdown 原文 */
  .markdown-box {
    width: 100%;
    padding: 14px 16px;
    border-radius: 6px;
    background-color: var(--el-fill-color-light);
  }

  .markdown-source {
    margin: 0;
    font-family: Menlo, Consolas, 'Courier New', monospace;
    font-size: 13px;
    line-height: 1.8;
    color: var(--el-text-color-regular);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .markdown-note {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px dashed var(--el-border-color);
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
</style>
