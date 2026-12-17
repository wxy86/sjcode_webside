<!-- 服务管理页面 -->
<template>
  <div class="service-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton type="primary" @click="refreshData" v-ripple>
              <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />
              刷新
            </ElButton>
            <ElButton type="success" @click="handleAdd" v-ripple>
              <ArtSvgIcon icon="ri:add-line" class="mr-1" />
              新增服务
            </ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable
        rowKey="id"
        :show-table-header="false"
        :loading="loading"
        :data="allServices"
        :columns="columns"
        :pagination="{ current: 1, size: 10, total: allServices.length }"
      >
        <template #features="{ row }">
          <div class="feature-list">
            <div v-for="(feature, i) in row.features" :key="i" class="feature-item">
              <ArtSvgIcon icon="ri:check-line" class="text-success mr-1" />
              {{ feature }}
            </div>
          </div>
        </template>
        <template #status="{ row }">
          <div class="status-cell">
            <ElSwitch
              :model-value="row.status === 1"
              size="small"
              @change="(val: string | number | boolean) => handleStatusChange(row, val)"
            />
            <span class="status-text" :class="{ 'is-off': row.status !== 1 }">
              {{ row.status === 1 ? '已上线' : '已下线' }}
            </span>
          </div>
        </template>
        <template #operation="{ row }">
          <ElDropdown trigger="click" @command="(cmd: string) => handleCommand(cmd, row)">
            <ElButton
              circle
              size="small"
              class="!bg-g-300/55 hover:!bg-g-300 dark:!bg-g-300/40 !border-0"
            >
              <ArtSvgIcon icon="ri:more-2-line" class="text-base text-g-700" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="content">
                  <ArtSvgIcon icon="ri:file-edit-line" class="mr-1" />正文编辑
                </ElDropdownItem>
                <ElDropdownItem command="edit">
                  <ArtSvgIcon icon="ri:edit-line" class="mr-1" />编辑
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

    <!-- 新增 / 编辑服务 -->
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="560px"
      destroy-on-close
      @close="formRef?.clearValidate()"
    >
      <ElForm ref="formRef" :model="formData" :rules="rules" label-width="90px">
        <ElFormItem label="服务名称" prop="title">
          <ElInput
            v-model="formData.title"
            placeholder="请输入服务名称"
            maxlength="20"
            show-word-limit
          />
        </ElFormItem>
        <ElFormItem label="服务描述" prop="description">
          <ElInput
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入服务描述"
            maxlength="200"
            show-word-limit
          />
        </ElFormItem>
        <ElFormItem label="状态">
          <ElSwitch
            v-model="formData.status"
            :active-value="1"
            :inactive-value="0"
            active-text="已上线"
            inactive-text="已下线"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="submitForm">保存</ElButton>
      </template>
    </ElDialog>

    <!-- 正文编辑（功能详情） -->
    <ElDialog v-model="contentVisible" title="正文编辑" width="640px" destroy-on-close>
      <div class="mb-4 text-sm text-g-500">
        正在编辑「{{
          contentRow?.title
        }}」的功能详情，每行一条，保存后同步显示在服务列表与前台服务页。
      </div>
      <div v-for="(_, index) in contentFeatures" :key="index" class="flex-c mb-2">
        <ElInput v-model="contentFeatures[index]" placeholder="请输入一条功能详情" maxlength="50" />
        <ElButton
          link
          type="danger"
          class="ml-2 shrink-0"
          :disabled="contentFeatures.length <= 1"
          @click="removeFeature(index)"
        >
          <ArtSvgIcon icon="ri:delete-bin-line" />
        </ElButton>
      </div>
      <ElButton link type="primary" @click="contentFeatures.push('')">
        <ArtSvgIcon icon="ri:add-line" class="mr-1" />添加一条
      </ElButton>
      <template #footer>
        <ElButton @click="contentVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="savingContent" @click="submitContent">保存正文</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { ColumnOption } from '@/types'

  defineOptions({ name: 'Service' })

  /** 服务数据行 */
  interface ServiceRow {
    id: number
    title: string
    description: string
    features: string[]
    status: number
  }

  const STORAGE_KEY = 'service-manage-list'

  const loading = ref(false)
  const saving = ref(false)
  const savingContent = ref(false)
  const allServices = ref<ServiceRow[]>(loadServices())

  /** 表格列配置 */
  const columns: ColumnOption[] = [
    {
      prop: 'globalIndex',
      label: '序号',
      type: 'globalIndex',
      width: 70,
      align: 'center'
    },
    {
      prop: 'title',
      label: '服务名称',
      width: 150
    },
    {
      prop: 'description',
      label: '服务描述',
      minWidth: 250,
      showOverflowTooltip: true
    },
    {
      prop: 'features',
      label: '功能详情',
      minWidth: 300,
      useSlot: true,
      slotName: 'features'
    },
    {
      prop: 'status',
      label: '状态',
      width: 110,
      align: 'center',
      useSlot: true,
      slotName: 'status'
    },
    {
      prop: 'operation',
      label: '管理',
      width: 80,
      align: 'center',
      fixed: 'right',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  /** 读取本机保存的服务数据，无数据时使用默认数据 */
  function loadServices(): ServiceRow[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length) return parsed as ServiceRow[]
      }
    } catch {
      // 数据损坏时回退默认数据
    }
    return generateServices()
  }

  /** 保存服务数据到本机 */
  function saveServices() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(allServices.value))
    } catch {
      // 本机存储不可用时仅保留内存数据
    }
  }

  const refreshData = () => {
    loading.value = true
    setTimeout(() => {
      allServices.value = loadServices()
      loading.value = false
    }, 400)
  }

  /** 操作列命令分发 */
  const handleCommand = (command: string, row: ServiceRow) => {
    if (command === 'content') openContent(row)
    else if (command === 'edit') openEdit(row)
    else if (command === 'delete') handleDelete(row)
  }

  /** 状态开关：控制服务是否上线展示 */
  const handleStatusChange = (row: ServiceRow, val: string | number | boolean) => {
    row.status = val ? 1 : 0
    saveServices()
    ElMessage.success(row.status === 1 ? '已上线' : '已下线')
  }

  /* -------------------- 新增 / 编辑 -------------------- */

  const dialogVisible = ref(false)
  const dialogTitle = ref('新增服务')
  const editingId = ref<number | null>(null)
  const formRef = ref<FormInstance>()
  const formData = reactive({
    title: '',
    description: '',
    status: 1
  })

  const rules: FormRules = {
    title: [{ required: true, message: '请输入服务名称', trigger: 'blur' }],
    description: [{ required: true, message: '请输入服务描述', trigger: 'blur' }]
  }

  const resetForm = () => {
    formData.title = ''
    formData.description = ''
    formData.status = 1
    formRef.value?.clearValidate()
  }

  const handleAdd = () => {
    editingId.value = null
    dialogTitle.value = '新增服务'
    resetForm()
    dialogVisible.value = true
  }

  const openEdit = (row: ServiceRow) => {
    editingId.value = row.id
    dialogTitle.value = '编辑服务'
    formData.title = row.title
    formData.description = row.description
    formData.status = row.status
    dialogVisible.value = true
  }

  const submitForm = async () => {
    if (!formRef.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    saving.value = true
    try {
      if (editingId.value === null) {
        const nextId = Math.max(0, ...allServices.value.map((s) => s.id)) + 1
        allServices.value.push({
          id: nextId,
          title: formData.title.trim(),
          description: formData.description.trim(),
          features: ['待完善功能详情'],
          status: formData.status
        })
        ElMessage.success('新增成功，可点击「正文编辑」完善功能详情')
      } else {
        const target = allServices.value.find((s) => s.id === editingId.value)
        if (target) {
          target.title = formData.title.trim()
          target.description = formData.description.trim()
          target.status = formData.status
        }
        ElMessage.success('保存成功')
      }
      saveServices()
      dialogVisible.value = false
    } finally {
      saving.value = false
    }
  }

  /* -------------------- 正文编辑 -------------------- */

  const contentVisible = ref(false)
  const contentRow = ref<ServiceRow | null>(null)
  const contentFeatures = ref<string[]>([])

  const openContent = (row: ServiceRow) => {
    contentRow.value = row
    contentFeatures.value = row.features.length ? [...row.features] : ['']
    contentVisible.value = true
  }

  const removeFeature = (index: number) => {
    if (contentFeatures.value.length <= 1) return
    contentFeatures.value.splice(index, 1)
  }

  const submitContent = () => {
    const features = contentFeatures.value.map((f) => f.trim()).filter(Boolean)
    if (!features.length) {
      ElMessage.warning('请至少填写一条功能详情')
      return
    }
    savingContent.value = true
    try {
      if (contentRow.value) {
        contentRow.value.features = features
        saveServices()
      }
      ElMessage.success('正文已保存')
      contentVisible.value = false
    } finally {
      savingContent.value = false
    }
  }

  /* -------------------- 删除 -------------------- */

  const handleDelete = (row: ServiceRow) => {
    ElMessageBox.confirm(`确定要删除服务「${row.title}」吗？`, '提示', {
      type: 'warning'
    })
      .then(() => {
        allServices.value = allServices.value.filter((s) => s.id !== row.id)
        saveServices()
        ElMessage.success('删除成功')
      })
      .catch(() => {})
  }

  /** 生成默认服务数据（对应前台 4 项服务） */
  function generateServices(): ServiceRow[] {
    return [
      {
        id: 1,
        title: '定制设计',
        description:
          '我们有优秀的UI、前端等设计师，如果您的产品需要定制化的外观皮肤，我们可以做到为您量身打造符合您需求的外观。',
        features: [
          '品牌视觉设计与定制化主题',
          'UI 界面设计与交互原型',
          '响应式布局与适配优化',
          '动效设计与用户体验优化'
        ],
        status: 1
      },
      {
        id: 2,
        title: '定制开发',
        description:
          '如果您的企业有定制化的需求，您可以随时与我们的产品经理进行沟通，为您的企业量身打造产品。',
        features: [
          '需求分析与产品方案设计',
          '系统架构设计与技术选型',
          '全栈定制开发（Web + 移动端）',
          '接口对接与第三方系统集成'
        ],
        status: 1
      },
      {
        id: 3,
        title: '运维服务',
        description:
          '提供免费部署、调试、备份等服务，并在合约期内提供免费的系统升级服务，为客户打造一个安全省心的使用环境。',
        features: [
          '免费部署与环境调试',
          '定期数据备份与容灾方案',
          '合约期内免费系统升级',
          '7x24 安全监控与应急响应'
        ],
        status: 1
      },
      {
        id: 4,
        title: '用户培训',
        description:
          '我们的产品经理会详细的为每个用户做使用前的培训，使用中出现疑问您也可以随时向我们的客服询问。',
        features: [
          '产品经理一对一操作培训',
          '完整使用手册与视频教程',
          '在线客服随时答疑解惑',
          '定期回访与进阶培训'
        ],
        status: 1
      }
    ]
  }
</script>

<style lang="scss" scoped>
  .feature-list {
    .feature-item {
      display: flex;
      align-items: center;
      font-size: 13px;
      line-height: 1.8;
    }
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
</style>
