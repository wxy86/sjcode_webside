<!-- 产品分类管理页面 -->
<template>
  <div class="product-category-page art-full-height">
    <ElAlert
      v-if="localMode"
      class="mode-alert"
      type="warning"
      :closable="false"
      show-icon
      title="未检测到 product_categories 数据表，当前分类保存在本机浏览器。执行 migrations/20261212_create_product_categories.sql 后刷新页面即可云端同步。"
    />

    <ElCard class="art-table-card" shadow="never">
      <ArtTableHeader :loading="loading" @refresh="loadList">
        <template #left>
          <ElButton type="primary" @click="handleAdd" v-ripple>
            <ArtSvgIcon icon="ri:add-line" class="mr-1" />
            新增分类
          </ElButton>
        </template>
      </ArtTableHeader>

      <ArtTable
        rowKey="id"
        :show-table-header="false"
        :loading="loading"
        :data="list"
        :columns="columns"
      >
        <template #status="{ row }">
          <ElTag :type="row.is_enabled ? 'success' : 'info'" size="small" effect="light">
            {{ row.is_enabled ? '启用' : '停用' }}
          </ElTag>
        </template>

        <template #operation="{ row }">
          <ElSpace>
            <ElButton link type="primary" @click="handleEdit(row)">编辑</ElButton>
            <ElButton link type="danger" @click="handleDelete(row)">删除</ElButton>
          </ElSpace>
        </template>
      </ArtTable>
    </ElCard>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="460px"
      destroy-on-close
      @close="handleDialogClose"
    >
      <ElForm ref="formRef" :model="formData" :rules="rules" label-width="90px">
        <ElFormItem label="分类名称" prop="name">
          <ElInput v-model="formData.name" placeholder="请输入分类名称" maxlength="20" show-word-limit />
        </ElFormItem>
        <ElFormItem label="排序" prop="sort_order">
          <ElInputNumber
            v-model="formData.sort_order"
            :min="0"
            :max="999"
            controls-position="right"
            style="width: 160px"
          />
          <span class="ml-2 text-xs text-g-700">数字越小越靠前</span>
        </ElFormItem>
        <ElFormItem label="启用状态">
          <ElSwitch v-model="formData.is_enabled" active-text="启用" inactive-text="停用" />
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
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import {
    fetchProductCategories,
    createProductCategory,
    updateProductCategory,
    deleteProductCategory,
    isLocalCategoryMode,
    type ProductCategoryRow
  } from '@/api/product-categories'

  defineOptions({ name: 'ProductCategory' })

  const loading = ref(false)
  const saving = ref(false)
  const localMode = ref(false)
  const list = ref<ProductCategoryRow[]>([])

  const columns: ColumnOption[] = [
    { type: 'globalIndex', label: '序号', width: 70, align: 'center' },
    { prop: 'name', label: '分类名称', minWidth: 180 },
    { prop: 'sort_order', label: '排序', width: 100, align: 'center' },
    {
      prop: 'is_enabled',
      label: '状态',
      width: 100,
      align: 'center',
      useSlot: true,
      slotName: 'status'
    },
    {
      prop: 'operation',
      label: '操作',
      width: 140,
      align: 'center',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  const dialogVisible = ref(false)
  const dialogTitle = ref('新增分类')
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()

  const formData = reactive({
    id: '',
    name: '',
    sort_order: 0,
    is_enabled: true
  })

  const rules = {
    name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
  }

  /** 加载分类列表 */
  const loadList = async () => {
    loading.value = true
    try {
      list.value = await fetchProductCategories()
      localMode.value = isLocalCategoryMode()
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载产品分类失败')
    } finally {
      loading.value = false
    }
  }

  /** 新增 */
  const handleAdd = () => {
    isEdit.value = false
    dialogTitle.value = '新增分类'
    resetForm()
    dialogVisible.value = true
  }

  /** 编辑 */
  const handleEdit = (row: ProductCategoryRow) => {
    isEdit.value = true
    dialogTitle.value = '编辑分类'
    Object.assign(formData, {
      id: row.id,
      name: row.name,
      sort_order: row.sort_order ?? 0,
      is_enabled: row.is_enabled !== false
    })
    dialogVisible.value = true
  }

  /** 删除 */
  const handleDelete = (row: ProductCategoryRow) => {
    ElMessageBox.confirm(`确定要删除分类「${row.name}」吗？`, '提示', {
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteProductCategory(row.id)
          ElMessage.success('删除成功')
          await loadList()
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
    formData.name = ''
    formData.sort_order = 0
    formData.is_enabled = true
  }

  /** 提交表单 */
  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate(async (valid) => {
      if (!valid) return

      const name = formData.name.trim()
      if (!name) {
        ElMessage.error('请输入分类名称')
        return
      }
      const duplicated = list.value.some(
        (item) => item.id !== formData.id && item.name === name
      )
      if (duplicated) {
        ElMessage.error('分类名称已存在')
        return
      }

      saving.value = true
      try {
        const payload = {
          name,
          sort_order: formData.sort_order ?? 0,
          is_enabled: formData.is_enabled
        }
        if (isEdit.value) {
          await updateProductCategory(formData.id, payload)
          ElMessage.success('编辑成功')
        } else {
          await createProductCategory(payload)
          ElMessage.success('新增成功')
        }
        dialogVisible.value = false
        await loadList()
      } catch (e: any) {
        console.error(e)
        const message = String(e?.message || '')
        ElMessage.error(
          message.includes('duplicate key') || message.includes('已存在')
            ? '分类名称已存在'
            : message || '保存失败'
        )
      } finally {
        saving.value = false
      }
    })
  }

  /** 弹窗关闭 */
  const handleDialogClose = () => {
    formRef.value?.resetFields()
    resetForm()
  }

  onMounted(() => {
    loadList()
  })
</script>

<style lang="scss" scoped>
  .product-category-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .mode-alert {
    margin-bottom: 0;
  }
</style>
