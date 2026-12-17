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
          <p
            class="text-xs mt-3"
            :class="
              card.trend > 0 ? 'text-success' : card.trend < 0 ? 'text-danger' : 'text-gray-400'
            "
          >
            <ArtSvgIcon
              :icon="
                card.trend > 0
                  ? 'ri:arrow-up-line'
                  : card.trend < 0
                    ? 'ri:arrow-down-line'
                    : 'ri:subtract-line'
              "
            />
            {{ card.trend === 0 ? '与昨日持平' : `${Math.abs(card.trend)}% 较昨日` }}
          </p>
        </div>
      </ElCol>
    </ElRow>

    <!-- 访问量折线图 -->
    <div class="art-card p-5 mb-5">
      <div class="art-card-header mb-4">
        <div class="title">
          <h4 class="text-lg font-medium">访问量趋势</h4>
          <p class="text-sm text-gray-500">近 {{ trendRange }} 天访问量统计</p>
        </div>
        <ElTabs v-model="trendRange" class="trend-tabs" @tab-change="handleTrendRangeChange">
          <ElTabPane label="七日" :name="7" />
          <ElTabPane label="30天" :name="30" />
          <ElTabPane label="90天" :name="90" />
        </ElTabs>
      </div>
      <ArtLineChart
        height="360px"
        :loading="trendLoading"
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
            <ElButton type="primary" :loading="loading" @click="refreshData" v-ripple>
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
  import { ref, computed, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import {
    fetchVisitLogs,
    fetchVisitStats,
    fetchVisitTrend,
    type VisitStats,
    type VisitTrendPoint
  } from '@/api/visits'

  defineOptions({ name: 'HomeConsole' })

  interface VisitRecord {
    id: string
    visitIp: string
    visitRegion: string
    visitorNickname: string
    visitPath: string
    visitTime: string
  }

  /** 统计原始数据 */
  const stats = ref<VisitStats>({
    total_visits: 0,
    today_visits: 0,
    yesterday_visits: 0,
    unique_ips: 0,
    today_unique_ips: 0,
    yesterday_unique_ips: 0,
    avg_stay_seconds: 0,
    today_avg_stay_seconds: 0,
    yesterday_avg_stay_seconds: 0
  })

  /** 趋势时间范围（7 / 30 / 90 天） */
  const trendRange = ref<number>(7)

  /** 趋势加载状态 */
  const trendLoading = ref(false)

  /** 近 N 天趋势数据 */
  const trendPoints = ref<VisitTrendPoint[]>([])

  /** 计算环比变化百分比（昨日为 0 时：今日有访问记 100%，否则 0%） */
  const calcTrend = (current: number, previous: number) => {
    if (!previous) return current > 0 ? 100 : 0
    return Math.round(((current - previous) / previous) * 100)
  }

  /** 数字千分位格式化 */
  const formatNumber = (value: number) => Number(value || 0).toLocaleString('zh-CN')

  /** 停留时长格式化 */
  const formatDuration = (seconds: number) => {
    const total = Math.max(0, Math.round(Number(seconds) || 0))
    if (total <= 0) return '0s'
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const restSeconds = total % 60
    if (hours > 0) return `${hours}h ${minutes}m`
    if (minutes > 0) return `${minutes}m ${restSeconds}s`
    return `${restSeconds}s`
  }

  /** 统计卡片配置（来自真实访问日志统计） */
  const statCards = computed(() => {
    const s = stats.value
    const visitTrend = calcTrend(s.today_visits, s.yesterday_visits)
    const ipTrend = calcTrend(s.today_unique_ips, s.yesterday_unique_ips)
    const stayTrend = calcTrend(s.today_avg_stay_seconds, s.yesterday_avg_stay_seconds)
    return [
      {
        label: '总访问量',
        value: formatNumber(s.total_visits),
        icon: 'ri:eye-line',
        trend: visitTrend,
        bgColor: 'rgba(59, 130, 246, 0.1)',
        iconColor: '#3b82f6'
      },
      {
        label: '今日访问',
        value: formatNumber(s.today_visits),
        icon: 'ri:bar-chart-line',
        trend: visitTrend,
        bgColor: 'rgba(16, 185, 129, 0.1)',
        iconColor: '#10b981'
      },
      {
        label: '独立IP数',
        value: formatNumber(s.unique_ips),
        icon: 'ri:global-line',
        trend: ipTrend,
        bgColor: 'rgba(245, 158, 11, 0.1)',
        iconColor: '#f59e0b'
      },
      {
        label: '平均停留时长',
        value: formatDuration(s.avg_stay_seconds),
        icon: 'ri:time-line',
        trend: stayTrend,
        bgColor: 'rgba(239, 68, 68, 0.1)',
        iconColor: '#ef4444'
      }
    ]
  })

  /** 访问量折线图数据（近 7 天） */
  const visitChartData = computed(() => trendPoints.value.map((item) => item.visits))

  /** 折线图 X 轴标签（MM-DD） */
  const chartXAxisData = computed(() => trendPoints.value.map((item) => item.day.slice(5)))

  /** 访问详情列表 */
  const allVisitRecords = ref<VisitRecord[]>([])

  /** 表格加载状态 */
  const loading = ref(false)

  /** 分页配置 */
  const pagination = ref({
    current: 1,
    size: 10,
    total: 0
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
      minWidth: 180
    },
    {
      prop: 'visitorNickname',
      label: '用户昵称',
      minWidth: 140
    },
    {
      prop: 'visitTime',
      label: '访问时间',
      minWidth: 180,
      sortable: true
    }
  ]

  /** 当前页表格数据（服务端分页） */
  const tableData = computed(() => allVisitRecords.value)

  /** 时间格式化：YYYY-MM-DD HH:mm:ss */
  const formatDateTime = (value: string) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value || ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  }

  /** 读取访问详情列表 */
  const loadLogs = async () => {
    loading.value = true
    try {
      const page = await fetchVisitLogs({
        current: pagination.value.current,
        size: pagination.value.size
      })
      allVisitRecords.value = page.rows.map((row) => ({
        id: row.id,
        visitIp: row.visit_ip || '未知',
        visitRegion: row.visit_region || '未知',
        visitorNickname: row.visitor_nickname || '游客',
        visitPath: row.visit_path || '/',
        visitTime: formatDateTime(row.visited_at)
      }))
      pagination.value.total = page.total
    } finally {
      loading.value = false
    }
  }

  /** 读取统计数据 */
  const loadStats = async () => {
    stats.value = await fetchVisitStats()
  }

  /** 趋势请求序号：切换时间范围时丢弃过期响应 */
  let trendRequestSeq = 0

  /** 读取当前时间范围的访问量趋势 */
  const loadTrend = async () => {
    const seq = ++trendRequestSeq
    trendLoading.value = true
    try {
      const trendData = await fetchVisitTrend(trendRange.value)
      if (seq !== trendRequestSeq) return
      trendPoints.value = trendData
    } catch (error) {
      if (seq !== trendRequestSeq) return
      console.error('访问趋势加载失败:', error)
      ElMessage.error('访问趋势加载失败，请稍后重试')
    } finally {
      if (seq === trendRequestSeq) trendLoading.value = false
    }
  }

  /** 切换趋势时间范围 */
  const handleTrendRangeChange = () => {
    void loadTrend()
  }

  /** 首次加载数据 */
  const loadAll = async () => {
    loading.value = true
    try {
      await Promise.all([loadStats(), loadTrend(), loadLogs()])
    } catch (error) {
      console.error('访问数据加载失败:', error)
      ElMessage.error('访问数据加载失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }

  /** 每页条数变化 */
  const handleSizeChange = async (val: number) => {
    pagination.value.size = val
    pagination.value.current = 1
    await loadLogs()
  }

  /** 当前页变化 */
  const handleCurrentChange = async (val: number) => {
    pagination.value.current = val
    await loadLogs()
  }

  /** 刷新数据 */
  const refreshData = async () => {
    await loadAll()
  }

  onMounted(() => {
    void loadAll()
  })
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

      .trend-tabs {
        :deep(.el-tabs__header) {
          margin: 0;
        }

        :deep(.el-tabs__nav-wrap::after) {
          display: none;
        }

        :deep(.el-tabs__item) {
          height: 32px;
          line-height: 32px;
          padding: 0 14px;
          font-size: 13px;
        }
      }
    }
  }
</style>
