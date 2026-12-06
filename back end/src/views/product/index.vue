<!-- 产品管理页面 -->
<template>
  <div class="product-page art-full-height">
    <!-- 搜索筛选区 -->
    <ElCard class="filter-card" shadow="never">
      <ElForm :inline="true" :model="filterForm" class="filter-form">
        <ElFormItem label="产品名称">
          <ElInput
            v-model="filterForm.name"
            placeholder="请输入产品名称"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </ElFormItem>
        <ElFormItem label="产品分类">
          <ElSelect
            v-model="filterForm.category"
            placeholder="请选择"
            clearable
            style="width: 160px"
          >
            <ElOption
              v-for="cat in PRODUCT_CATEGORIES"
              :key="cat"
              :label="cat"
              :value="cat"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="handleSearch">
            <ArtSvgIcon icon="ri:search-line" class="mr-1" />查询
          </ElButton>
          <ElButton @click="handleReset">
            <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />重置
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <!-- 表格区 -->
    <ElCard class="art-table-card" shadow="never">
      <ArtTableHeader :loading="loading" @refresh="refreshData">
        <template #left>
          <ElButton type="primary" @click="handleAdd" v-ripple>
            <ArtSvgIcon icon="ri:add-line" class="mr-1" />
            新增产品
          </ElButton>
        </template>
      </ArtTableHeader>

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
        <!-- 产品分类列 -->
        <template #category="{ row }">
          <ElTag size="small" :type="categoryTagType(row.category)" effect="light">
            {{ row.category }}
          </ElTag>
        </template>

        <!-- 操作列 -->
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

    <!-- 新增/编辑弹窗 -->
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="640px"
      @close="handleDialogClose"
    >
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <ElFormItem label="产品名称" prop="title">
          <ElInput v-model="formData.title" placeholder="请输入产品名称" maxlength="50" show-word-limit />
        </ElFormItem>
        <ElFormItem label="二级标题" prop="subtitle">
          <ElInput v-model="formData.subtitle" placeholder="请输入二级标题" maxlength="30" show-word-limit />
        </ElFormItem>
        <ElFormItem label="产品分类" prop="category">
          <ElSelect v-model="formData.category" placeholder="请选择分类" style="width: 100%">
            <ElOption
              v-for="cat in PRODUCT_CATEGORIES"
              :key="cat"
              :label="cat"
              :value="cat"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="简介" prop="description">
          <ElInput
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入产品简介"
            maxlength="200"
            show-word-limit
          />
        </ElFormItem>
        <ElFormItem label="标签">
          <div class="tag-input-area">
            <ElTag
              v-for="(tag, i) in formData.tags"
              :key="i"
              closable
              size="small"
              class="mr-1 mb-1"
              @close="formData.tags.splice(i, 1)"
            >
              {{ tag }}
            </ElTag>
            <ElInput
              v-if="tagInputVisible"
              v-model="tagInputValue"
              size="small"
              style="width: 100px"
              @keyup.enter="addTag"
              @blur="addTag"
            />
            <ElButton v-else size="small" @click="tagInputVisible = true">
              + 添加标签
            </ElButton>
          </div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" @click="handleSubmit">保存</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { useProductData, PRODUCT_CATEGORIES } from '@/hooks/useProductData'

  defineOptions({ name: 'Product' })

  const router = useRouter()

  /** 产品数据（共享数据源） */
  const { products: allProducts, refreshProductOptions, setCurrentEdit } = useProductData()

  /** 筛选表单 */
  const filterForm = reactive({
    name: '',
    category: ''
  })

  /** 加载状态 */
  const loading = ref(false)

  /** 分页配置 */
  const pagination = ref({
    current: 1,
    size: 10,
    total: allProducts.value.length
  })

  /** 表格列配置 */
  const columns: ColumnOption[] = [
    { prop: 'globalIndex', label: '序号', type: 'globalIndex', width: 70, align: 'center' },
    { prop: 'title', label: '产品名称', minWidth: 180 },
    { prop: 'subtitle', label: '二级标题', width: 160 },
    {
      prop: 'category',
      label: '产品分类',
      width: 100,
      align: 'center',
      useSlot: true,
      slotName: 'category'
    },
    { prop: 'description', label: '简介', minWidth: 280, showOverflowTooltip: true },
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

  /** 弹窗状态 */
  const dialogVisible = ref(false)
  const dialogTitle = ref('新增产品')
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()

  /** 表单数据 */
  const formData = reactive({
    id: 0,
    title: '',
    subtitle: '',
    category: '',
    description: '',
    tags: [] as string[]
  })

  /** 标签输入 */
  const tagInputVisible = ref(false)
  const tagInputValue = ref('')

  /** 表单校验 */
  const formRules = {
    title: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
    subtitle: [{ required: true, message: '请输入二级标题', trigger: 'blur' }],
    category: [{ required: true, message: '请选择产品分类', trigger: 'change' }],
    description: [{ required: true, message: '请输入简介', trigger: 'blur' }]
  }

  /** 正文编辑 — 跳转到独立页面 */
  const handleContentEdit = (row: any) => {
    setCurrentEdit(row.id)
    router.push('/product/content-edit')
  }

  /** 下拉菜单命令 */
  const handleCommand = (cmd: string, row: any) => {
    switch (cmd) {
      case 'content':
        handleContentEdit(row)
        break
      case 'edit':
        handleEdit(row)
        break
      case 'delete':
        handleDelete(row)
        break
    }
  }

  /** 过滤后的产品列表 */
  const filteredProducts = computed(() => {
    return allProducts.value.filter((p) => {
      const matchName = !filterForm.name ||
        p.title.toLowerCase().includes(filterForm.name.toLowerCase())
      const matchCategory = !filterForm.category || p.category === filterForm.category
      return matchName && matchCategory
    })
  })

  /** 当前页表格数据 */
  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    return filteredProducts.value.slice(start, start + size)
  })

  /** 搜索 */
  const handleSearch = () => {
    pagination.value.current = 1
    pagination.value.total = filteredProducts.value.length
  }

  /** 重置 */
  const handleReset = () => {
    filterForm.name = ''
    filterForm.category = ''
    pagination.value.current = 1
    pagination.value.total = allProducts.value.length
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
      refreshProductOptions()
      pagination.value.total = allProducts.value.length
      pagination.value.current = 1
      loading.value = false
    }, 500)
  }

  /** 新增 */
  const handleAdd = () => {
    isEdit.value = false
    dialogTitle.value = '新增产品'
    resetForm()
    dialogVisible.value = true
  }

  /** 编辑 */
  const handleEdit = (row: any) => {
    isEdit.value = true
    dialogTitle.value = '编辑产品'
    Object.assign(formData, {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      category: row.category,
      description: row.description,
      tags: [...(row.tags || [])]
    })
    dialogVisible.value = true
  }

  /** 删除 */
  const handleDelete = (row: any) => {
    ElMessageBox.confirm(`确定要删除产品「${row.title}」吗？`, '提示', {
      type: 'warning'
    }).then(() => {
      allProducts.value = allProducts.value.filter((p) => p.id !== row.id)
      pagination.value.total = allProducts.value.length
      refreshProductOptions()
      ElMessage.success('删除成功')
    }).catch(() => {})
  }

  /** 重置表单 */
  const resetForm = () => {
    formData.id = 0
    formData.title = ''
    formData.subtitle = ''
    formData.category = ''
    formData.description = ''
    formData.tags = []
  }

  /** 添加标签 */
  const addTag = () => {
    const val = tagInputValue.value.trim()
    if (val && !formData.tags.includes(val)) {
      formData.tags.push(val)
    }
    tagInputValue.value = ''
    tagInputVisible.value = false
  }

  /** 提交表单 */
  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate((valid) => {
      if (!valid) return
      if (isEdit.value) {
        const idx = allProducts.value.findIndex((p) => p.id === formData.id)
        if (idx !== -1) {
          Object.assign(allProducts.value[idx], {
            title: formData.title,
            subtitle: formData.subtitle,
            category: formData.category,
            description: formData.description,
            tags: formData.tags
          })
        }
        ElMessage.success('编辑成功')
      } else {
        const newId = Math.max(...allProducts.value.map((p) => p.id), 0) + 1
        allProducts.value.push({
          id: newId,
          title: formData.title,
          subtitle: formData.subtitle,
          category: formData.category,
          description: formData.description,
          content: '',
          tags: formData.tags,
          date: new Date().toLocaleDateString('zh-CN'),
          status: 1
        })
        pagination.value.total = allProducts.value.length
        ElMessage.success('新增成功')
      }
      refreshProductOptions()
      dialogVisible.value = false
    })
  }

  /** 弹窗关闭 */
  const handleDialogClose = () => {
    formRef.value?.resetFields()
    resetForm()
    tagInputVisible.value = false
    tagInputValue.value = ''
  }

  /** 分类标签颜色 */
  const categoryTagType = (category: string) => {
    const types: Record<string, string> = {
      '教育': 'success',
      '建站': 'warning',
      '管理': 'primary',
      '服务': 'info',
      '其他': ''
    }
    return types[category] || ''
  }
</script>

<style lang="scss" scoped>
  .filter-card {
    margin-bottom: 12px;

    :deep(.el-card__body) {
      padding: 16px 20px 0;
    }
  }

  .filter-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  .tag-input-area {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
  }
</style>
