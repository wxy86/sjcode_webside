<!-- 联系管理页面 -->
<template>
  <div class="contact-page art-full-height">
    <ElCard class="art-table-card">
      <!-- 页面标题与查询区 -->
      <div class="contact-page-header">
        <h2 class="contact-page-title">联系管理</h2>
        <p class="contact-page-desc">维护前台联系表单提交的留言记录。</p>
        <div class="contact-search-row">
          <span class="search-label">姓名</span>
          <ElInput
            v-model="searchForm.name"
            placeholder="请输入姓名关键字"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
          <span class="search-label">邮箱</span>
          <ElInput
            v-model="searchForm.email"
            placeholder="请输入邮箱关键字"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
          <span class="search-label">联系电话</span>
          <ElInput
            v-model="searchForm.phone"
            placeholder="请输入联系电话"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
          <ElButton type="primary" @click="handleQuery">查询</ElButton>
          <ElButton @click="handleReset">重置</ElButton>
        </div>
      </div>

      <ArtTableHeader
        v-model:columns="columns"
        :loading="loading"
        layout="refresh,size,fullscreen,columns,settings"
        @refresh="refreshData"
      />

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
        <template #demandType="{ row }">
          <ElTag size="small" :type="demandTagType(row.demandType)">{{ row.demandType }}</ElTag>
        </template>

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
                <ElDropdownItem command="delete" divided>
                  <ArtSvgIcon icon="ri:delete-bin-line" class="mr-1" />删除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ArtTable>
    </ElCard>

    <!-- 新增/编辑弹窗 -->
    <ElDialog v-model="dialogVisible" :title="dialogTitle" width="560px" @close="handleDialogClose">
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
        <ElFormItem label="姓名" prop="name">
          <ElInput v-model="formData.name" placeholder="请输入姓名" />
        </ElFormItem>
        <ElFormItem label="邮箱" prop="email">
          <ElInput v-model="formData.email" placeholder="请输入邮箱" />
        </ElFormItem>
        <ElFormItem label="联系电话" prop="phone">
          <ElInput v-model="formData.phone" placeholder="请输入联系电话" />
        </ElFormItem>
        <ElFormItem label="咨询类型" prop="demandType">
          <ElSelect v-model="formData.demandType" placeholder="请选择咨询类型" style="width: 100%">
            <ElOption label="产品咨询" value="产品咨询" />
            <ElOption label="商务合作" value="商务合作" />
            <ElOption label="技术支持" value="技术支持" />
            <ElOption label="定制开发" value="定制开发" />
            <ElOption label="其他" value="其他" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="需求描述" prop="message">
          <ElInput
            v-model="formData.message"
            type="textarea"
            :rows="4"
            placeholder="请输入需求描述"
            maxlength="200"
            show-word-limit
          />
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
  import { ref, reactive, computed } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance } from 'element-plus'
  import type { ColumnOption } from '@/types'

  defineOptions({ name: 'Contact' })

  /** 咨询提交记录 */
  const allRecords = ref<any[]>(generateRecords())
  const loading = ref(false)

  const pagination = ref({
    current: 1,
    size: 10,
    total: allRecords.value.length
  })

  /** 查询条件 */
  const searchForm = reactive({
    name: '',
    email: '',
    phone: ''
  })

  /** 已生效的查询条件 */
  const appliedFilters = reactive({
    name: '',
    email: '',
    phone: ''
  })

  const columns: ColumnOption[] = [
    {
      prop: 'globalIndex',
      label: '序号',
      type: 'globalIndex',
      width: 60,
      align: 'center'
    },
    {
      prop: 'name',
      label: '姓名',
      minWidth: 90
    },
    {
      prop: 'email',
      label: '邮箱',
      minWidth: 160,
      showOverflowTooltip: true
    },
    {
      prop: 'phone',
      label: '联系电话',
      width: 120
    },
    {
      prop: 'message',
      label: '需求描述',
      minWidth: 200,
      showOverflowTooltip: true
    },
    {
      prop: 'demandType',
      label: '咨询类型',
      width: 90,
      align: 'center',
      useSlot: true,
      slotName: 'demandType'
    },
    {
      prop: 'submitTime',
      label: '提交时间',
      width: 150,
      align: 'center'
    },
    {
      prop: 'operation',
      label: '编辑管理',
      width: 96,
      align: 'center',
      fixed: 'right',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  const filteredRecords = computed(() => {
    const { name, email, phone } = appliedFilters
    return allRecords.value.filter((r) => {
      if (name && !r.name.includes(name)) return false
      if (email && !r.email.toLowerCase().includes(email.toLowerCase())) return false
      if (phone && !r.phone.includes(phone)) return false
      return true
    })
  })

  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    return filteredRecords.value.slice(start, start + size)
  })

  /** 查询 */
  const handleQuery = () => {
    appliedFilters.name = searchForm.name.trim()
    appliedFilters.email = searchForm.email.trim()
    appliedFilters.phone = searchForm.phone.trim()
    pagination.value.current = 1
    pagination.value.total = filteredRecords.value.length
  }

  /** 重置 */
  const handleReset = () => {
    searchForm.name = ''
    searchForm.email = ''
    searchForm.phone = ''
    handleQuery()
  }

  const handleSizeChange = (val: number) => {
    pagination.value.size = val
    pagination.value.current = 1
  }

  const handleCurrentChange = (val: number) => {
    pagination.value.current = val
  }

  const refreshData = () => {
    loading.value = true
    setTimeout(() => {
      allRecords.value = generateRecords()
      pagination.value.total = filteredRecords.value.length
      pagination.value.current = 1
      loading.value = false
    }, 500)
  }

  /** 弹窗状态 */
  const dialogVisible = ref(false)
  const dialogTitle = ref('新增留言')
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()

  const formData = reactive({
    id: 0,
    name: '',
    email: '',
    phone: '',
    demandType: '',
    message: ''
  })

  const formRules = {
    name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
    email: [
      { required: true, message: '请输入邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
    ],
    phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
    demandType: [{ required: true, message: '请选择咨询类型', trigger: 'change' }],
    message: [{ required: true, message: '请输入需求描述', trigger: 'blur' }]
  }

  const resetForm = () => {
    formData.id = 0
    formData.name = ''
    formData.email = ''
    formData.phone = ''
    formData.demandType = ''
    formData.message = ''
  }

  const handleEdit = (row: any) => {
    isEdit.value = true
    dialogTitle.value = '编辑留言'
    Object.assign(formData, {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      demandType: row.demandType,
      message: row.message
    })
    dialogVisible.value = true
  }

  const handleCommand = (cmd: string, row: any) => {
    if (cmd === 'edit') {
      handleEdit(row)
    } else if (cmd === 'delete') {
      handleDelete(row)
    }
  }

  const handleDelete = (row: any) => {
    ElMessageBox.confirm(`确定要删除「${row.name}」的留言吗？`, '提示', {
      type: 'warning'
    })
      .then(() => {
        allRecords.value = allRecords.value.filter((r) => r.id !== row.id)
        pagination.value.total = filteredRecords.value.length
        ElMessage.success('删除成功')
      })
      .catch(() => {})
  }

  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate((valid) => {
      if (!valid) return
      if (isEdit.value) {
        const idx = allRecords.value.findIndex((r) => r.id === formData.id)
        if (idx !== -1) {
          allRecords.value[idx] = { ...allRecords.value[idx], ...formData }
        }
        ElMessage.success('编辑成功')
      } else {
        const newId = Math.max(...allRecords.value.map((r) => r.id), 0) + 1
        allRecords.value.unshift({
          id: newId,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          demandType: formData.demandType,
          message: formData.message,
          submitTime: formatNow()
        })
        pagination.value.total = filteredRecords.value.length
        ElMessage.success('新增成功')
      }
      pagination.value.total = filteredRecords.value.length
      dialogVisible.value = false
    })
  }

  const handleDialogClose = () => {
    formRef.value?.resetFields()
    resetForm()
  }

  const formatNow = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const demandTagType = (type: string) => {
    const types: Record<string, string> = {
      产品咨询: 'primary',
      商务合作: 'success',
      技术支持: 'warning',
      定制开发: 'danger',
      其他: 'info'
    }
    return types[type] || ''
  }

  /** 生成留言记录 */
  function generateRecords() {
    const base = [
      {
        name: '张同学',
        email: 'zhang@example.com',
        phone: '138****1234',
        message: '想咨询产品定制流程',
        demandType: '产品咨询',
        submitTime: '2026-09-12 10:30'
      },
      {
        name: '王老师',
        email: 'wang@example.com',
        phone: '139****5678',
        message: '希望上门演示系统',
        demandType: '产品咨询',
        submitTime: '2026-09-15 14:20'
      },
      {
        name: '刘总',
        email: 'liu@example.com',
        phone: '136****9012',
        message: '需要商务合作',
        demandType: '商务合作',
        submitTime: '2026-09-20 09:15'
      }
    ]

    const names = ['李芳', '王强', '赵敏', '陈伟', '刘洋', '杨静', '黄磊', '周婷', '吴杰', '孙丽', '郑凯', '冯雪']
    const demandTypes = ['产品咨询', '商务合作', '技术支持', '定制开发', '其他']
    const messages = [
      '我们学校计划采购教务系统，想了解功能模块和报价方案。',
      '需要定制开发学生实习管理系统，具体需求可否面谈？',
      '系统使用中遇到成绩录入问题，希望技术支持协助解决。',
      '对班牌系统很感兴趣，想了解部署方式和设备要求。',
      '希望定制人力资源系统的绩效管理模块，有特殊考核需求。',
      '报修系统使用一段时间了，想升级到最新版本。',
      '德育系统需要增加自定义加减分指标，是否可以定制？',
      '院长助手数据分析报表想增加自定义维度。',
      '课程档案系统导入导出功能操作不太熟练，需要培训。',
      '想了解实习易企业端的功能和使用方式。',
      '想预约产品演示，请安排顾问联系我们。',
      '咨询私有化部署方案与实施周期。'
    ]
    const times = [
      '2026-09-22 11:05', '2026-09-23 16:40', '2026-09-24 09:20',
      '2026-09-25 15:10', '2026-09-26 10:45', '2026-09-27 14:05',
      '2026-09-28 09:50', '2026-09-29 17:25', '2026-09-30 08:35',
      '2026-10-08 13:15', '2026-10-09 10:10', '2026-10-10 16:55'
    ]

    const others = names.map((name, i) => ({
      name,
      email: `user${i + 4}@school.edu.cn`,
      phone: `1${['38', '39', '35', '36', '37'][i % 5]}****${String(1000 + i * 37).slice(-4)}`,
      message: messages[i % messages.length],
      demandType: demandTypes[i % demandTypes.length],
      submitTime: times[i % times.length]
    }))

    return [...base, ...others].map((item, i) => ({ id: i + 1, ...item }))
  }
</script>

<style lang="scss" scoped>
  /* 页面标题与查询区 */
  .contact-page-header {
    padding: 4px 4px 16px;
  }

  .contact-page-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .contact-page-desc {
    margin: 8px 0 18px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }

  .contact-search-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .search-label {
    font-size: 14px;
    color: var(--el-text-color-regular);
    white-space: nowrap;
  }

  .search-input {
    width: 150px;
  }

  /* 编辑管理三点按钮 */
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
</style>
