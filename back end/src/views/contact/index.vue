<!-- 联系管理页面 -->
<template>
  <div class="contact-page art-full-height">
    <!-- 联系信息（地址 / 咨询时间 / 邮件地址 / 联系电话） -->
    <ElCard class="art-table-card">
      <div class="contact-page-header">
        <h2 class="contact-page-title">联系信息</h2>
        <p class="contact-page-desc">维护前台「联系我们」页面展示的地址、咨询时间、邮件与电话。</p>

        <ElForm label-width="90px" class="contact-info-form" @submit.prevent>
          <ElFormItem label="地址">
            <ElInput
              v-model="contactForm.address"
              type="textarea"
              :rows="2"
              maxlength="300"
              show-word-limit
              placeholder="请输入地址"
            />
          </ElFormItem>

          <ElFormItem label="咨询时间">
            <div class="field-wrap">
              <ElInput
                v-model="contactForm.business_hours"
                type="textarea"
                :rows="2"
                maxlength="200"
                show-word-limit
                placeholder="请输入咨询时间"
              />
              <div class="field-hint">可填多行，前台按原样换行展示</div>
            </div>
          </ElFormItem>

          <ElFormItem label="邮件地址">
            <ElInput v-model="contactForm.email" maxlength="100" placeholder="请输入邮件地址" />
          </ElFormItem>

          <ElFormItem label="联系电话">
            <ElInput v-model="contactForm.phone" maxlength="40" placeholder="请输入联系电话" />
          </ElFormItem>

          <ElFormItem label-width="0">
            <div class="contact-info-actions">
              <ElButton type="primary" :loading="contactSaving" @click="handleSaveContact">
                保存
              </ElButton>
              <ElButton :disabled="contactSaving" @click="handleResetContact">恢复</ElButton>
              <span v-if="contactUpdatedAt" class="updated-at">
                最后更新：{{ formatDateTime(contactUpdatedAt) }}
              </span>
            </div>
          </ElFormItem>
        </ElForm>
      </div>
    </ElCard>

    <ElCard class="art-table-card">
      <!-- 页面标题与查询区 -->
      <div class="contact-page-header">
        <h2 class="contact-page-title">留言记录</h2>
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
        @refresh="loadData"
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
          <ElDropdown
            trigger="hover"
            placement="bottom-end"
            @command="(cmd) => handleCommand(cmd, row)"
          >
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

    <!-- 编辑弹窗 -->
    <ElDialog v-model="dialogVisible" :title="dialogTitle" width="560px" @close="handleDialogClose">
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
        <ElFormItem label="姓名" prop="name">
          <ElInput v-model="formData.name" placeholder="请输入姓名" />
        </ElFormItem>
        <ElFormItem label="单位/院校" prop="organization">
          <ElInput v-model="formData.organization" placeholder="请输入单位或院校名称" />
        </ElFormItem>
        <ElFormItem label="邮箱" prop="email">
          <ElInput v-model="formData.email" placeholder="请输入邮箱" />
        </ElFormItem>
        <ElFormItem label="联系电话" prop="phone">
          <ElInput v-model="formData.phone" placeholder="请输入联系电话" />
        </ElFormItem>
        <ElFormItem label="咨询类型" prop="demandType">
          <ElSelect v-model="formData.demandType" placeholder="请选择咨询类型" style="width: 100%">
            <ElOption
              v-for="item in demandTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="需求描述" prop="message">
          <ElInput
            v-model="formData.message"
            type="textarea"
            :rows="4"
            placeholder="请输入需求描述"
            maxlength="2000"
            show-word-limit
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="handleSubmit">确定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, computed, watch, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { fetchMessages, updateMessage, deleteMessage, type MessageRow } from '@/api/messages'
  import {
    fetchContactSettings,
    saveContactSettings,
    DEFAULT_CONTACT
  } from '@/api/contact-settings'

  defineOptions({ name: 'Contact' })

  /** 咨询类型选项 */
  const demandTypeOptions = [
    { label: '产品咨询', value: '产品咨询' },
    { label: '定制开发', value: '定制开发' },
    { label: '商务合作', value: '商务合作' },
    { label: '培训申请', value: '培训申请' },
    { label: '技术支持', value: '技术支持' },
    { label: '其他', value: '其他' }
  ]

  /** 兼容早期前台提交的英文类型值 */
  const demandTypeCodeMap: Record<string, string> = {
    product: '产品咨询',
    custom: '定制开发',
    cooperation: '商务合作',
    training: '培训申请',
    support: '技术支持',
    '技术支持 / 运维': '技术支持',
    other: '其他'
  }

  const normalizeDemandType = (value?: string | null) => {
    if (!value) return '其他'
    return demandTypeCodeMap[value] || value
  }

  /** 格式化提交时间 */
  const formatDateTime = (value?: string | null) => {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
  }

  const allRecords = ref<MessageRow[]>([])
  const loading = ref(false)
  const saving = ref(false)

  const pagination = ref({
    current: 1,
    size: 10,
    total: 0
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
      width: 130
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
      width: 100,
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

  /** 转换成表格展示数据 */
  const records = computed(() =>
    allRecords.value.map((row) => ({
      ...row,
      demandType: normalizeDemandType(row.demand_type),
      submitTime: formatDateTime(row.created_at)
    }))
  )

  const filteredRecords = computed(() => {
    const { name, email, phone } = appliedFilters
    return records.value.filter((r) => {
      if (name && !(r.name || '').includes(name)) return false
      if (email && !(r.email || '').toLowerCase().includes(email.toLowerCase())) return false
      if (phone && !(r.phone || '').includes(phone)) return false
      return true
    })
  })

  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    return filteredRecords.value.slice(start, start + size)
  })

  watch(
    () => filteredRecords.value.length,
    (total) => {
      pagination.value.total = total
      const maxPage = Math.max(1, Math.ceil(total / pagination.value.size))
      if (pagination.value.current > maxPage) {
        pagination.value.current = maxPage
      }
    },
    { immediate: true }
  )

  /** 联系信息（地址 / 咨询时间 / 邮件地址 / 联系电话） */
  const contactForm = reactive({
    address: DEFAULT_CONTACT.address,
    business_hours: DEFAULT_CONTACT.business_hours,
    email: DEFAULT_CONTACT.email,
    phone: DEFAULT_CONTACT.phone
  })
  const contactSaving = ref(false)
  const contactUpdatedAt = ref('')

  /** 加载联系信息 */
  const loadContactSettings = async () => {
    try {
      const data = await fetchContactSettings()
      Object.assign(contactForm, {
        address: data.address,
        business_hours: data.business_hours,
        email: data.email,
        phone: data.phone
      })
      contactUpdatedAt.value = data.updated_at || ''
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载联系信息失败')
    }
  }

  /** 保存联系信息 */
  const handleSaveContact = async () => {
    contactSaving.value = true
    try {
      const saved = await saveContactSettings(contactForm)
      contactUpdatedAt.value = saved.updated_at || new Date().toISOString()
      ElMessage.success('联系信息已保存，前台「联系我们」立即生效')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '保存失败')
    } finally {
      contactSaving.value = false
    }
  }

  /** 恢复：丢弃本地修改，重新读取已保存的联系信息 */
  const handleResetContact = async () => {
    contactSaving.value = true
    try {
      await loadContactSettings()
      ElMessage.success('已恢复为上次保存的内容')
    } finally {
      contactSaving.value = false
    }
  }

  /** 加载留言列表 */
  const loadData = async () => {
    loading.value = true
    try {
      allRecords.value = await fetchMessages()
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载留言列表失败')
    } finally {
      loading.value = false
    }
  }

  /** 查询 */
  const handleQuery = () => {
    appliedFilters.name = searchForm.name.trim()
    appliedFilters.email = searchForm.email.trim()
    appliedFilters.phone = searchForm.phone.trim()
    pagination.value.current = 1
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

  /** 弹窗状态 */
  const dialogVisible = ref(false)
  const dialogTitle = ref('编辑留言')
  const formRef = ref<FormInstance>()

  const formData = reactive({
    id: '',
    name: '',
    organization: '',
    email: '',
    phone: '',
    demandType: '',
    message: ''
  })

  const formRules: FormRules = {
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
    formData.id = ''
    formData.name = ''
    formData.organization = ''
    formData.email = ''
    formData.phone = ''
    formData.demandType = ''
    formData.message = ''
  }

  const handleEdit = (row: any) => {
    dialogTitle.value = '编辑留言'
    Object.assign(formData, {
      id: row.id,
      name: row.name || '',
      organization: row.organization || '',
      email: row.email || '',
      phone: row.phone || '',
      demandType: normalizeDemandType(row.demand_type),
      message: row.message || ''
    })
    dialogVisible.value = true
    formRef.value?.clearValidate()
  }

  const handleCommand = (cmd: string, row: any) => {
    if (cmd === 'edit') {
      handleEdit(row)
    } else if (cmd === 'delete') {
      handleDelete(row)
    }
  }

  const handleDelete = async (row: any) => {
    try {
      await ElMessageBox.confirm(`确定要删除「${row.name}」的留言吗？`, '提示', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      })
      await deleteMessage(row.id)
      ElMessage.success('删除成功')
      if (tableData.value.length === 1 && pagination.value.current > 1) {
        pagination.value.current -= 1
      }
      await loadData()
    } catch (e: any) {
      if (e === 'cancel' || e === 'close') return
      console.error(e)
      ElMessage.error(e?.message || '删除失败')
    }
  }

  const handleSubmit = async () => {
    if (!formRef.value || !formData.id) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    saving.value = true
    try {
      await updateMessage(formData.id, {
        name: formData.name,
        organization: formData.organization,
        phone: formData.phone,
        email: formData.email,
        demand_type: formData.demandType,
        message: formData.message
      })
      ElMessage.success('保存成功')
      dialogVisible.value = false
      await loadData()
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '保存失败')
    } finally {
      saving.value = false
    }
  }

  const handleDialogClose = () => {
    formRef.value?.resetFields()
    resetForm()
  }

  type TagType = 'primary' | 'success' | 'warning' | 'info' | 'danger'
  const demandTagType = (type: string): TagType | undefined => {
    const types: Record<string, TagType> = {
      产品咨询: 'primary',
      商务合作: 'success',
      技术支持: 'warning',
      定制开发: 'danger',
      培训申请: 'primary',
      其他: 'info'
    }
    return types[type]
  }

  onMounted(() => {
    loadData()
    loadContactSettings()
  })
</script>

<style lang="scss" scoped>
  /* 页面整体：联系信息 + 留言记录 两张卡片，竖向排列并可滚动 */
  .contact-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow-y: auto;
  }

  /* 联系信息表单 */
  .contact-info-form {
    max-width: 860px;
  }

  .field-wrap {
    width: 100%;
  }

  .field-hint {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-placeholder);
  }

  .contact-info-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .updated-at {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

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
