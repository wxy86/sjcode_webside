<!-- 新闻管理列表 -->
<template>
  <div class="page-content !mb-5">
    <ElRow justify="space-between" :gutter="10">
      <ElCol :lg="8" :md="10" :sm="14" :xs="16">
        <ElInput
          v-model="searchVal"
          :prefix-icon="Search"
          clearable
          placeholder="输入新闻标题查询"
          @keyup.enter="loadList"
        />
      </ElCol>
      <ElCol :lg="6" :md="6" :sm="10" :xs="8" style="display: flex; justify-content: end; gap: 8px">
        <ElButton @click="loadList">刷新</ElButton>
        <ElButton type="primary" @click="toAdd" v-auth="'add'">新增新闻</ElButton>
      </ElCol>
    </ElRow>

    <div class="mt-5">
      <ElTable :data="list" v-loading="loading" border stripe>
        <ElTableColumn label="封面" width="120">
          <template #default="{ row }">
            <ElImage
              v-if="row.image_url"
              :src="row.image_url"
              fit="cover"
              class="h-16 w-24 rounded"
              :preview-src-list="[row.image_url]"
              preview-teleported
            />
            <span v-else class="text-g-500 text-xs">无封面</span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="title" label="标题" min-width="260" show-overflow-tooltip />
        <ElTableColumn prop="published_at" label="发布日期" width="130" />
        <ElTableColumn label="状态" width="100">
          <template #default="{ row }">
            <ElTag :type="row.is_published ? 'success' : 'info'">
              {{ row.is_published ? '已发布' : '草稿' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="slug" label="Slug" min-width="180" show-overflow-tooltip />
        <ElTableColumn label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="toEdit(row)" v-auth="'edit'">编辑</ElButton>
            <ElButton link type="danger" @click="handleDelete(row)" v-auth="'delete'">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { Search } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { router } from '@/router'
  import { fetchNewsList, deleteNews, type NewsRow } from '@/api/news'

  defineOptions({ name: 'NewsList' })

  const searchVal = ref('')
  const list = ref<NewsRow[]>([])
  const loading = ref(false)

  const loadList = async () => {
    loading.value = true
    try {
      list.value = await fetchNewsList({ keyword: searchVal.value.trim() || undefined })
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载新闻列表失败')
    } finally {
      loading.value = false
    }
  }

  const toAdd = () => {
    router.push({ name: 'NewsPublish' })
  }

  const toEdit = (row: NewsRow) => {
    router.push({ name: 'NewsPublish', query: { id: row.id } })
  }

  const handleDelete = async (row: NewsRow) => {
    try {
      await ElMessageBox.confirm(`确定删除新闻「${row.title}」吗？`, '提示', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      })
      await deleteNews(row.id)
      ElMessage.success('删除成功')
      loadList()
    } catch (e: any) {
      if (e === 'cancel' || e === 'close') return
      console.error(e)
      ElMessage.error(e?.message || '删除失败')
    }
  }

  onMounted(() => {
    loadList()
  })
</script>
