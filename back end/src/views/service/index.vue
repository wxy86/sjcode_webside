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
          <ElTag :type="row.status === 1 ? 'success' : 'info'" size="small">
            {{ row.status === 1 ? '已上线' : '已下线' }}
          </ElTag>
        </template>
        <template #operation="{ row }">
          <ElButton type="primary" link size="small" @click="handleEdit(row)">编辑</ElButton>
          <ElButton type="danger" link size="small" @click="handleDelete(row)">删除</ElButton>
        </template>
      </ArtTable>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { ColumnOption } from '@/types'

  defineOptions({ name: 'Service' })

  /** 服务数据（对应前端 /services 页面） */
  const allServices = ref(generateServices())
  const loading = ref(false)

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
      slot: 'features'
    },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      align: 'center',
      slot: 'status'
    },
    {
      prop: 'operation',
      label: '操作',
      width: 140,
      align: 'center',
      fixed: 'right',
      slot: 'operation'
    }
  ]

  const refreshData = () => {
    loading.value = true
    setTimeout(() => {
      allServices.value = generateServices()
      loading.value = false
    }, 500)
  }

  const handleAdd = () => ElMessage.info('新增服务功能开发中')
  const handleEdit = (row: any) => ElMessage.info(`编辑服务：${row.title}`)
  const handleDelete = (row: any) => {
    ElMessageBox.confirm(`确定要删除服务「${row.title}」吗？`, '提示', {
      type: 'warning'
    }).then(() => {
      allServices.value = allServices.value.filter((s) => s.id !== row.id)
      ElMessage.success('删除成功')
    }).catch(() => {})
  }

  /** 生成服务数据（对应前端 4 项服务） */
  function generateServices() {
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
</style>
