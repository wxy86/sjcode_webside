import { supabase } from '@/utils/supabase'

/** 访问日志行（public.visit_logs） */
export interface VisitLogRow {
  id: string
  visit_ip: string
  visit_region: string
  visitor_nickname: string
  visit_path: string
  user_agent: string
  stay_seconds: number
  visited_at: string
  created_at?: string
}

/** 首页访问量统计（RPC get_visit_stats） */
export interface VisitStats {
  total_visits: number
  today_visits: number
  yesterday_visits: number
  unique_ips: number
  today_unique_ips: number
  yesterday_unique_ips: number
  avg_stay_seconds: number
  today_avg_stay_seconds: number
  yesterday_avg_stay_seconds: number
}

/** 访问量趋势点（RPC get_visit_trend） */
export interface VisitTrendPoint {
  day: string
  visits: number
}

/** 访问详情分页结果 */
export interface VisitLogPage {
  rows: VisitLogRow[]
  total: number
}

const EMPTY_STATS: VisitStats = {
  total_visits: 0,
  today_visits: 0,
  yesterday_visits: 0,
  unique_ips: 0,
  today_unique_ips: 0,
  yesterday_unique_ips: 0,
  avg_stay_seconds: 0,
  today_avg_stay_seconds: 0,
  yesterday_avg_stay_seconds: 0
}

/** 读取首页访问量统计 */
export async function fetchVisitStats(): Promise<VisitStats> {
  const { data, error } = await supabase.rpc('get_visit_stats')
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  if (!row) return { ...EMPTY_STATS }
  return {
    total_visits: Number(row.total_visits) || 0,
    today_visits: Number(row.today_visits) || 0,
    yesterday_visits: Number(row.yesterday_visits) || 0,
    unique_ips: Number(row.unique_ips) || 0,
    today_unique_ips: Number(row.today_unique_ips) || 0,
    yesterday_unique_ips: Number(row.yesterday_unique_ips) || 0,
    avg_stay_seconds: Number(row.avg_stay_seconds) || 0,
    today_avg_stay_seconds: Number(row.today_avg_stay_seconds) || 0,
    yesterday_avg_stay_seconds: Number(row.yesterday_avg_stay_seconds) || 0
  }
}

/** 读取近 N 天访问量趋势（默认 7 天，无访问日期补 0） */
export async function fetchVisitTrend(days = 7): Promise<VisitTrendPoint[]> {
  const { data, error } = await supabase.rpc('get_visit_trend', { p_days: days })
  if (error) throw error
  return ((data || []) as Array<{ day: string; visits: number | string }>).map((item) => ({
    day: item.day,
    visits: Number(item.visits) || 0
  }))
}

/** 分页读取访问详情（按访问时间倒序） */
export async function fetchVisitLogs(params?: {
  current?: number
  size?: number
}): Promise<VisitLogPage> {
  const current = Math.max(1, params?.current || 1)
  const size = Math.max(1, params?.size || 10)
  const from = (current - 1) * size
  const to = from + size - 1

  const { data, error, count } = await supabase
    .from('visit_logs')
    .select(
      'id,visit_ip,visit_region,visitor_nickname,visit_path,user_agent,stay_seconds,visited_at,created_at',
      {
        count: 'exact'
      }
    )
    .order('visited_at', { ascending: false })
    .range(from, to)
  if (error) throw error
  return {
    rows: (data || []) as unknown as VisitLogRow[],
    total: count || 0
  }
}
