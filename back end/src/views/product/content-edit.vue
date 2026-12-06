<!-- 产品正文编辑页面 -->
<template>
  <div class="content-edit-page art-full-height">
    <!-- 面包屑 + 标题 + 操作按钮 -->
    <div class="content-header">
      <div class="content-header-left">
        <ElButton link @click="goBack" class="back-btn">
          <ArtSvgIcon icon="ri:arrow-left-line" class="mr-1" />
          返回
        </ElButton>
        <ElBreadcrumb separator="/">
          <ElBreadcrumbItem>产品管理</ElBreadcrumbItem>
          <ElBreadcrumbItem>正文编辑</ElBreadcrumbItem>
        </ElBreadcrumb>
      </div>
      <h2 class="content-title">{{ product?.title || '加载中...' }}</h2>
      <div class="content-header-right">
        <ElButton @click="goBack">取消</ElButton>
        <ElButton type="primary" @click="handleSave">保存</ElButton>
      </div>
    </div>

    <!-- 富文本编辑器 -->
    <ElCard class="editor-card" shadow="never" v-if="product">
      <ArtWangEditor
        v-model="editContent"
        height="calc(100vh - 220px)"
        placeholder="平台详细介绍..."
      />
    </ElCard>

    <!-- 无数据提示 -->
    <ElCard v-else class="editor-card" shadow="never">
      <ElEmpty description="未找到产品信息" />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { useProductData } from '@/hooks/useProductData'

  defineOptions({ name: 'ProductContentEdit' })

  const router = useRouter()
  const { getCurrentEdit, products } = useProductData()

  /** 当前编辑的产品 */
  const product = ref(getCurrentEdit())
  /** 编辑内容 */
  const editContent = ref('')

  onMounted(() => {
    if (product.value) {
      editContent.value = product.value.content || ''
    }
  })

  /** 保存 */
  const handleSave = () => {
    if (!product.value) return
    const idx = products.value.findIndex((p) => p.id === product.value!.id)
    if (idx !== -1) {
      products.value[idx].content = editContent.value
    }
    ElMessage.success('正文保存成功')
    router.push('/product/index')
  }

  /** 返回 */
  const goBack = () => {
    router.push('/product/index')
  }
</script>

<style lang="scss" scoped>
  .content-edit-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .content-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 4px;

    &-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    &-right {
      display: flex;
      gap: 8px;
    }
  }

  .back-btn {
    padding: 0;
  }

  .content-title {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    flex: 1;
    text-align: center;
  }

  .editor-card {
    flex: 1;

    :deep(.el-card__body) {
      padding: 0;
    }
  }
</style>
