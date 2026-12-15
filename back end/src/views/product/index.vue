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
              v-for="cat in categoryOptions"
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

        <!-- 排序列：直接调整前台展示顺序 -->
        <template #sort="{ row }">
          <ElInputNumber
            :model-value="row.sort_order ?? 1"
            :min="0"
            :max="999"
            size="small"
            controls-position="right"
            class="sort-input"
            @change="(val) => handleSortChange(row, val)"
          />
        </template>

        <!-- 状态列：控制前台是否展示 -->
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

        <!-- 封面图列 -->
        <template #cover="{ row }">
          <ElImage
            v-if="row.image_url"
            :src="row.image_url"
            fit="cover"
            class="cover-thumb"
            :preview-src-list="[row.image_url]"
            preview-teleported
            hide-on-click-modal
          />
          <span v-else class="cover-none">无</span>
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
          <ElSelect
            v-model="formData.category"
            placeholder="请选择分类"
            style="width: 100%"
            filterable
          >
            <ElOption
              v-for="cat in categoryOptions"
              :key="cat"
              :label="cat"
              :value="cat"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="URL 别名" prop="slug">
          <ElInput
            v-model="formData.slug"
            placeholder="如 lab-booking，用于前台详情链接"
            maxlength="60"
            clearable
          />
          <div class="slug-tip">
            前台链接为 /products/detail?slug=别名；仅限字母、数字、-、_（自动转小写），修改后原链接失效
          </div>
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
        <ElFormItem label="封面图">
          <div class="cover-upload-area">
            <ElImage
              v-if="formData.image_url"
              :src="formData.image_url"
              fit="cover"
              class="cover-preview"
            />
            <div v-else class="cover-preview cover-placeholder">
              <ArtSvgIcon icon="ri:image-line" class="text-xl text-g-700" />
            </div>
            <div class="cover-actions">
              <ElUpload
                accept="image/*"
                :show-file-list="false"
                :http-request="handleCoverUpload"
              >
                <ElButton size="small" :loading="uploading">
                  <ArtSvgIcon icon="ri:upload-2-line" class="mr-1" />
                  {{ formData.image_url ? '更换封面' : '上传封面' }}
                </ElButton>
              </ElUpload>
              <ElButton
                v-if="formData.image_url"
                size="small"
                @click="formData.image_url = ''"
              >
                移除
              </ElButton>
              <span class="cover-tip">展示在前台产品列表与首页</span>
            </div>
          </div>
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
        <ElFormItem label="排序值">
          <ElInputNumber
            v-model="formData.sort_order"
            :min="0"
            :max="999"
            controls-position="right"
            style="width: 160px"
          />
          <span class="ml-2 text-xs text-g-700">数字越小越靠前</span>
        </ElFormItem>
        <ElFormItem label="前台展示">
          <ElSwitch v-model="formData.is_published" active-text="发布" inactive-text="下架" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="handleSubmit">保存</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, reactive, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance, UploadRequestOptions } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import {
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    uploadProductImage,
    slugExists,
    type ProductRow
  } from '@/api/products'
  import { fetchProductCategoryNames } from '@/api/product-categories'

  defineOptions({ name: 'Product' })

  const router = useRouter()

  /** 产品分类（来自「系统管理 → 产品分类」，与数据中已有分类合并） */
  const categoryList = ref<string[]>([])

  /** 产品数据（Supabase） */
  const products = ref<ProductRow[]>([])

  /** 加载状态 */
  const loading = ref(false)
  /** 保存状态 */
  const saving = ref(false)
  /** 封面上传状态 */
  const uploading = ref(false)

  /** 筛选表单 */
  const filterForm = reactive({
    name: '',
    category: ''
  })

  /** 分类选项（后台维护的分类 + 数据中已有的分类） */
  const categoryOptions = computed(() => {
    const set = new Set<string>(categoryList.value)
    products.value.forEach((p) => {
      if (p.category) set.add(p.category)
    })
    return Array.from(set)
  })

  /** 分页配置 */
  const pagination = ref({
    current: 1,
    size: 10,
    total: 0
  })

  /** 表格列配置 */
  const columns: ColumnOption[] = [
    { prop: 'globalIndex', label: '序号', type: 'globalIndex', width: 70, align: 'center' },
    { prop: 'title', label: '产品名称', minWidth: 150 },
    { prop: 'subtitle', label: '二级标题', minWidth: 120, showOverflowTooltip: true },
    {
      prop: 'category',
      label: '产品分类',
      width: 100,
      align: 'center',
      useSlot: true,
      slotName: 'category'
    },
    { prop: 'slug', label: 'URL 别名', minWidth: 120, showOverflowTooltip: true },
    { prop: 'description', label: '简介', minWidth: 170, showOverflowTooltip: true },
    {
      prop: 'image_url',
      label: '封面图',
      width: 80,
      align: 'center',
      useSlot: true,
      slotName: 'cover'
    },
    {
      prop: 'sort_order',
      label: '排序',
      width: 110,
      align: 'center',
      useSlot: true,
      slotName: 'sort'
    },
    {
      prop: 'is_published',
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

  /** 弹窗状态 */
  const dialogVisible = ref(false)
  const dialogTitle = ref('新增产品')
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()

  /** 表单数据 */
  const formData = reactive({
    id: '',
    title: '',
    subtitle: '',
    category: '',
    slug: '',
    description: '',
    image_url: '',
    tags: [] as string[],
    sort_order: 1,
    is_published: true
  })

  /** 标签输入 */
  const tagInputVisible = ref(false)
  const tagInputValue = ref('')

  /** 表单校验 */
  const formRules = {
    title: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
    subtitle: [{ required: true, message: '请输入二级标题', trigger: 'blur' }],
    category: [{ required: true, message: '请选择产品分类', trigger: 'change' }],
    slug: [
      { required: true, message: '请输入 URL 别名', trigger: 'blur' },
      {
        pattern: /^[a-zA-Z0-9_-]+$/,
        message: '只能包含字母、数字、中划线和下划线',
        trigger: 'blur'
      }
    ],
    description: [{ required: true, message: '请输入简介', trigger: 'blur' }]
  }

  /** 过滤后的产品列表（按排序值升序，与前台展示顺序一致） */
  const filteredProducts = computed(() => {
    return [...products.value]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .filter((p) => {
        const matchName =
          !filterForm.name || p.title.toLowerCase().includes(filterForm.name.toLowerCase())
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

  /** 从 Supabase 加载产品 */
  const loadData = async () => {
    loading.value = true
    try {
      products.value = await fetchProducts()
      pagination.value.total = filteredProducts.value.length
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载产品失败')
    } finally {
      loading.value = false
    }
  }

  /** 加载后台维护的产品分类 */
  const loadCategories = async () => {
    categoryList.value = await fetchProductCategoryNames()
  }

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
    pagination.value.total = filteredProducts.value.length
  }

  const handleSizeChange = (val: number) => {
    pagination.value.size = val
    pagination.value.current = 1
  }

  const handleCurrentChange = (val: number) => {
    pagination.value.current = val
  }

  /** 调整排序值（同步到数据库，前台按此顺序展示） */
  const handleSortChange = async (row: ProductRow, value?: number) => {
    const nextSort = Number(value ?? 0)
    const prevSort = row.sort_order ?? 0
    if (nextSort === prevSort) return
    row.sort_order = nextSort
    try {
      await updateProduct(row.id, { sort_order: nextSort })
      ElMessage.success('排序已更新')
    } catch (e: any) {
      console.error(e)
      row.sort_order = prevSort
      ElMessage.error(e?.message || '排序更新失败')
    }
  }

  /** 切换前台展示状态 */
  const handleStatusChange = async (row: ProductRow, value: string | number | boolean) => {
    const nextPublished = Boolean(value)
    const prevPublished = row.is_published !== false
    if (nextPublished === prevPublished) return
    row.is_published = nextPublished
    try {
      await updateProduct(row.id, {
        is_published: nextPublished,
        published_at: nextPublished
          ? row.published_at || new Date().toISOString()
          : row.published_at
      })
      ElMessage.success(nextPublished ? '已在前台展示' : '已下架，前台不再展示')
    } catch (e: any) {
      console.error(e)
      row.is_published = prevPublished
      ElMessage.error(e?.message || '状态更新失败')
    }
  }

  const refreshData = () => {
    loadCategories()
    loadData()
  }

  /** 正文编辑 — 跳转到独立页面 */
  const handleContentEdit = (row: ProductRow) => {
    router.push({ path: '/product/content-edit', query: { id: row.id } })
  }

  /** 下拉菜单命令 */
  const handleCommand = (cmd: string, row: ProductRow) => {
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

  /** 新增 */
  const handleAdd = () => {
    isEdit.value = false
    dialogTitle.value = '新增产品'
    resetForm()
    dialogVisible.value = true
  }

  /** 编辑 */
  const handleEdit = (row: ProductRow) => {
    isEdit.value = true
    dialogTitle.value = '编辑产品'
    Object.assign(formData, {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      category: row.category,
      slug: row.slug,
      description: row.description,
      image_url: row.image_url || '',
      tags: [...(row.tags || [])],
      sort_order: row.sort_order ?? 1,
      is_published: row.is_published !== false
    })
    dialogVisible.value = true
  }

  /** 删除 */
  const handleDelete = (row: ProductRow) => {
    ElMessageBox.confirm(`确定要删除产品「${row.title}」吗？`, '提示', {
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteProduct(row.id)
          ElMessage.success('删除成功')
          await loadData()
        } catch (e: any) {
          console.error(e)
          ElMessage.error(e?.message || '删除失败')
        }
      })
      .catch(() => {})
  }

  /** 重置表单 */
  const resetForm = () => {
    formData.id = ''
    formData.title = ''
    formData.subtitle = ''
    formData.category = ''
    formData.slug = `product-${Date.now()}`
    formData.description = ''
    formData.image_url = ''
    formData.tags = []
    formData.sort_order =
      products.value.reduce((max, p) => Math.max(max, p.sort_order ?? 0), 0) + 1
    formData.is_published = true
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

  /** 上传封面 */
  const handleCoverUpload = async (options: UploadRequestOptions) => {
    uploading.value = true
    try {
      const { url } = await uploadProductImage(options.file)
      formData.image_url = url
      ElMessage.success('封面上传成功')
      options.onSuccess?.({ url })
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '封面上传失败')
      options.onError?.(e)
    } finally {
      uploading.value = false
    }
  }

  /** 提交表单 */
  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate(async (valid) => {
      if (!valid) return
      saving.value = true
      try {
        // URL 别名统一小写并做唯一性检查
        const slug = formData.slug.trim().toLowerCase()
        const taken = await slugExists(slug, isEdit.value ? formData.id : undefined)
        if (taken) {
          ElMessage.error('URL 别名已被其他产品占用，请更换')
          return
        }
        if (isEdit.value) {
          await updateProduct(formData.id, {
            title: formData.title,
            subtitle: formData.subtitle,
            category: formData.category,
            slug,
            description: formData.description,
            image_url: formData.image_url,
            tags: formData.tags,
            sort_order: formData.sort_order,
            is_published: formData.is_published
          })
          ElMessage.success('编辑成功')
        } else {
          const stamp = Date.now()
          await createProduct({
            slug,
            code: `P${stamp}`,
            title: formData.title,
            subtitle: formData.subtitle,
            category: formData.category,
            description: formData.description,
            intro: formData.description,
            image_url: formData.image_url,
            tags: formData.tags,
            highlights: [],
            modules: [],
            scenarios: [],
            content_html: '',
            sort_order: formData.sort_order,
            is_published: formData.is_published,
            published_at: formData.is_published ? new Date().toISOString() : null
          })
          ElMessage.success('新增成功，可点击「正文编辑」完善详情')
        }
        dialogVisible.value = false
        await loadData()
      } catch (e: any) {
        console.error(e)
        if (String(e?.message || '').includes('products_slug_key')) {
          ElMessage.error('URL 别名已被其他产品占用，请更换')
        } else {
          ElMessage.error(e?.message || '保存失败')
        }
      } finally {
        saving.value = false
      }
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
  type TagType = 'primary' | 'success' | 'warning' | 'info' | 'danger'
  const categoryTagType = (category: string): TagType | undefined => {
    const types: Record<string, TagType> = {
      教育产品: 'success',
      教育: 'success',
      建站: 'warning',
      管理: 'primary',
      服务: 'info'
    }
    return types[category]
  }

  onMounted(() => {
    loadCategories()
    loadData()
  })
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

  .cover-upload-area {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .cover-preview {
    width: 120px;
    height: 72px;
    border-radius: 6px;
    border: 1px solid var(--el-border-color-lighter);
    object-fit: cover;
  }

  .cover-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: var(--el-fill-color-light);
  }

  .cover-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }

  .cover-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .cover-thumb {
    width: 64px;
    height: 40px;
    border-radius: 4px;
    cursor: zoom-in;
  }

  .cover-none {
    color: var(--el-text-color-placeholder);
    font-size: 12px;
  }

  .sort-input {
    width: 92px;

    :deep(.el-input__inner) {
      text-align: center;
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

  .slug-tip {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--el-text-color-secondary);
  }
</style>
