<!-- 首页 - 访问量统计 -->
<template>
  <div class="home-page">
    <!-- 统计卡片 -->
    <ElRow :gutter="20" class="mb-5">
      <ElCol :xs="24" :sm="12" :lg="6" v-for="(card, index) in statCards" :key="index">
        <div class="art-card p-5">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 mb-2">{{ card.label }}</p>
              <h3 class="text-2xl font-bold">{{ card.value }}</h3>
            </div>
            <div
              class="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
              :style="{ background: card.bgColor, color: card.iconColor }"
            >
              <ArtSvgIcon :icon="card.icon" />
            </div>
          </div>
          <p class="text-xs mt-3" :class="card.trend > 0 ? 'text-success' : 'text-danger'">
            <ArtSvgIcon :icon="card.trend > 0 ? 'ri:arrow-up-line' : 'ri:arrow-down-line'" />
            {{ Math.abs(card.trend) }}% 较昨日
          </p>
        </div>
      </ElCol>
    </ElRow>

    <!-- 访问量折线图 -->
    <div class="art-card p-5 mb-5">
      <div class="art-card-header mb-4">
        <div class="title">
          <h4 class="text-lg font-medium">访问量趋势</h4>
          <p class="text-sm text-gray-500">近 7 天访问量统计</p>
        </div>
      </div>
      <ArtLineChart
        height="360px"
        :data="visitChartData"
        :xAxisData="chartXAxisData"
        :showAreaColor="true"
        :smooth="true"
      />
    </div>

    <!-- 访问详情表格 -->
    <ElCard class="art-table-card" style="margin-top: 0">
      <ArtTableHeader :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton type="primary" @click="refreshData" v-ripple>
              <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />
              刷新
            </ElButton>
          </ElSpace>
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
      </ArtTable>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed } from 'vue'
  import type { ColumnOption } from '@/types'

  defineOptions({ name: 'HomeConsole' })

  /** 统计卡片配置 */
  const statCards = computed(() => [
    {
      label: '总访问量',
      value: '12,856',
      icon: 'ri:eye-line',
      trend: 15,
      bgColor: 'rgba(59, 130, 246, 0.1)',
      iconColor: '#3b82f6'
    },
    {
      label: '今日访问',
      value: '1,234',
      icon: 'ri:bar-chart-line',
      trend: 8,
      bgColor: 'rgba(16, 185, 129, 0.1)',
      iconColor: '#10b981'
    },
    {
      label: '独立IP数',
      value: '856',
      icon: 'ri:global-line',
      trend: 5,
      bgColor: 'rgba(245, 158, 11, 0.1)',
      iconColor: '#f59e0b'
    },
    {
      label: '平均停留时长',
      value: '3m 42s',
      icon: 'ri:time-line',
      trend: -3,
      bgColor: 'rgba(239, 68, 68, 0.1)',
      iconColor: '#ef4444'
    }
  ])

  /** 访问量折线图数据 */
  const visitChartData = ref([820, 932, 901, 1034, 1290, 1330, 1320])

  /** 折线图 X 轴标签（近 7 天） */
  const chartXAxisData = ref([
    '周一',
    '周二',
    '周三',
    '周四',
    '周五',
    '周六',
    '周日'
  ])

  /** 访问记录模拟数据 */
  const allVisitRecords = ref(generateVisitRecords())

  /** 表格加载状态 */
  const loading = ref(false)

  /** 分页配置 */
  const pagination = ref({
    current: 1,
    size: 10,
    total: allVisitRecords.value.length
  })

  /** 表格列配置 */
  const columns: ColumnOption[] = [
    {
      prop: 'globalIndex',
      label: '序号',
      type: 'globalIndex',
      width: 80,
      align: 'center'
    },
    {
      prop: 'visitIp',
      label: '访问IP',
      minWidth: 180
    },
    {
      prop: 'visitRegion',
      label: '访问地区',
      minWidth: 200
    },
    {
      prop: 'visitTime',
      label: '访问时间',
      minWidth: 180,
      sortable: true
    }
  ]

  /** 当前页表格数据（客户端分页） */
  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    const end = start + size
    return allVisitRecords.value.slice(start, end)
  })

  /** 每页条数变化 */
  const handleSizeChange = (val: number) => {
    pagination.value.size = val
    pagination.value.current = 1
  }

  /** 当前页变化 */
  const handleCurrentChange = (val: number) => {
    pagination.value.current = val
  }

  /** 刷新数据 */
  const refreshData = () => {
    loading.value = true
    setTimeout(() => {
      allVisitRecords.value = generateVisitRecords()
      pagination.value.total = allVisitRecords.value.length
      pagination.value.current = 1
      loading.value = false
    }, 500)
  }

  /** 生成模拟访问记录 */
  function generateVisitRecords() {
    const regions = [
      '北京市 北京市',
      '上海市 上海市',
      '广东省 深圳市',
      '广东省 广州市',
      '浙江省 杭州市',
      '江苏省 南京市',
      '四川省 成都市',
      '湖北省 武汉市',
      '陕西省 西安市',
      '山东省 青岛市',
      '辽宁省 大连市',
      '福建省 厦门市'
    ]
    const ipPrefixes = ['192.168.', '10.0.', '172.16.', '114.114.', '8.8.', '123.125.', '220.181.']

    const records: Array<{
      id: number
      visitIp: string
      visitRegion: string
      visitTime: string
    }> = []

    for (let i = 1; i <= 48; i++) {
      const prefix = ipPrefixes[Math.floor(Math.random() * ipPrefixes.length)]
      const ip = `${prefix}${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
      const region = regions[Math.floor(Math.random() * regions.length)]
      const now = new Date()
      const offset = Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)
      const visitDate = new Date(now.getTime() - offset)
      const visitTime = visitDate.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
      records.push({
        id: i,
        visitIp: ip,
        visitRegion: region,
        visitTime
      })
    }

    // 按时间倒序排列
    return records.sort((a, b) => b.visitTime.localeCompare(a.visitTime))
  }
</script>

<style lang="scss" scoped>
  .home-page {
    .art-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .title {
        h4 {
          margin: 0;
          font-weight: 600;
        }

        p {
          margin: 4px 0 0;
        }
      }
    }
  }
</style>
