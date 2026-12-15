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
        <ElButton type="primary" :loading="saving" @click="handleSave">保存并发布到前台</ElButton>
      </div>
    </div>

    <!-- 加载中 -->
    <ElCard v-if="loading" class="editor-card" shadow="never">
      <div v-loading="loading" class="loading-box" />
    </ElCard>

    <!-- 富文本编辑器 -->
    <ElCard v-else-if="product" class="editor-card" shadow="never">
      <div class="editor-tip">
        <ArtSvgIcon icon="ri:information-line" class="mr-1" />
        正文内容会同步显示在前台产品详情页的「产品介绍」中。
        {{ initialized ? '当前已载入该产品前台已有的文案，可直接修改。' : '' }}
      </div>
      <ArtWangEditor
        v-model="editContent"
        height="calc(100vh - 260px)"
        placeholder="请输入产品详细介绍..."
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
  import { useRoute, useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import {
    fetchProductById,
    updateProduct,
    buildProductContentHtml,
    type ProductRow
  } from '@/api/products'

  defineOptions({ name: 'ProductContentEdit' })

  const route = useRoute()
  const router = useRouter()

  const loading = ref(true)
  const saving = ref(false)
  /** 当前编辑的产品 */
  const product = ref<ProductRow | null>(null)
  /** 编辑内容 */
  const editContent = ref('')
  /** 是否由前台已有文案初始化 */
  const initialized = ref(false)

  /** 加载产品正文 */
  const loadDetail = async () => {
    const id = route.query.id as string
    if (!id) {
      loading.value = false
      ElMessage.error('缺少产品参数')
      return
    }
    loading.value = true
    try {
      const data = await fetchProductById(id)
      if (!data) {
        ElMessage.error('产品不存在或已删除')
        return
      }
      product.value = data
      const html = (data.content_html || '').trim()
      if (html) {
        editContent.value = html
        initialized.value = false
      } else {
        // 正文为空时，先接收前台已有的文案，便于直接编辑
        editContent.value = buildProductContentHtml(data)
        initialized.value = true
      }
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载产品正文失败')
    } finally {
      loading.value = false
    }
  }

  /** 保存正文 */
  const handleSave = async () => {
    if (!product.value) return
    saving.value = true
    try {
      await updateProduct(product.value.id, { content_html: editContent.value })
      ElMessage.success('正文保存成功，已同步到前台')
      router.push('/product/index')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '保存失败')
    } finally {
      saving.value = false
    }
  }

  /** 返回 */
  const goBack = () => {
    router.push('/product/index')
  }

  onMounted(() => {
    loadDetail()
  })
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

  .editor-tip {
    display: flex;
    align-items: center;
    padding: 10px 16px;
    font-size: 13px;
    color: var(--el-color-primary);
    background-color: var(--el-color-primary-light-9);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .loading-box {
    height: 320px;
  }
</style>
