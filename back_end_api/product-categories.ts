import { supabase } from '@/utils/supabase'

/** 产品分类数据行 */
export interface ProductCategoryRow {
  id: string
  name: string
  sort_order: number
  is_enabled: boolean
  created_at?: string
  updated_at?: string
}

/** 产品分类新增/编辑载荷 */
export interface ProductCategoryPayload {
  name: string
  sort_order: number
  is_enabled: boolean
}

/** 默认分类（数据表尚未创建时使用，与云端分类保持一致） */
export const DEFAULT_PRODUCT_CATEGORIES = [
  '教学管理',
  '学生管理',
  '人事管理',
  '行政办公',
  '数据分析',
  '后勤服务',
  '其他'
]

const LOCAL_STORAGE_KEY = 'product-categories-local'

/**
 * 数据表不存在时是否降级到本机存储。
 * 页面刷新后会重新尝试连接数据库，因此建表后无需改代码。
 */
let localMode = false

/** 当前是否处于本机存储模式 */
export function isLocalCategoryMode(): boolean {
  return localMode
}

/** 判断是否为「表不存在」错误 */
export function isMissingTableError(error: unknown): boolean {
  const err = error as { code?: string; message?: string } | null
  const code = err?.code || ''
  const message = String(err?.message || '')
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes("Could not find the table") ||
    message.includes('relation "public.product_categories" does not exist')
  )
}

/** 生成本地 ID */
function createLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** 读取本地分类（首次使用时写入默认分类） */
function readLocalCategories(): ProductCategoryRow[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as ProductCategoryRow[]
  } catch {
    // 忽略解析失败，回退到默认数据
  }
  const defaults: ProductCategoryRow[] = DEFAULT_PRODUCT_CATEGORIES.map((name, index) => ({
    id: createLocalId(),
    name,
    sort_order: index + 1,
    is_enabled: true
  }))
  writeLocalCategories(defaults)
  return defaults
}

/** 写入本地分类 */
function writeLocalCategories(rows: ProductCategoryRow[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rows))
  } catch {
    // 忽略本地存储写入失败
  }
}

/** 排序：先按 sort_order，再按创建时间 */
function sortCategories(rows: ProductCategoryRow[]): ProductCategoryRow[] {
  return [...rows].sort((a, b) => {
    const sortDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0)
    if (sortDiff !== 0) return sortDiff
    return String(a.created_at || '').localeCompare(String(b.created_at || ''))
  })
}

/** 读取产品分类列表 */
export async function fetchProductCategories(): Promise<ProductCategoryRow[]> {
  if (localMode) return sortCategories(readLocalCategories())

  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) {
    if (isMissingTableError(error)) {
      localMode = true
      return sortCategories(readLocalCategories())
    }
    throw error
  }

  localMode = false
  return (data || []) as ProductCategoryRow[]
}

/** 读取启用中的分类名称，供产品表单下拉使用 */
export async function fetchProductCategoryNames(): Promise<string[]> {
  try {
    const rows = await fetchProductCategories()
    const names = sortCategories(rows)
      .filter((item) => item.is_enabled !== false)
      .map((item) => item.name)
    return names.length > 0 ? names : [...DEFAULT_PRODUCT_CATEGORIES]
  } catch (error) {
    console.error('加载产品分类失败:', error)
    return [...DEFAULT_PRODUCT_CATEGORIES]
  }
}

/** 新增分类 */
export async function createProductCategory(
  payload: ProductCategoryPayload
): Promise<ProductCategoryRow> {
  if (localMode) return createLocalCategory(payload)

  const { data, error } = await supabase
    .from('product_categories')
    .insert(payload)
    .select()
    .single()

  if (error) {
    if (isMissingTableError(error)) {
      localMode = true
      return createLocalCategory(payload)
    }
    throw error
  }
  if (data) return data as ProductCategoryRow
  // PostgREST 在部分配置下不会返回数据，重新拉取一次
  const rows = await fetchProductCategories()
  const created = rows.find((item) => item.name === payload.name)
  if (!created) throw new Error('新增分类失败')
  return created
}

/** 编辑分类 */
export async function updateProductCategory(
  id: string,
  payload: Partial<ProductCategoryPayload>
): Promise<ProductCategoryRow> {
  if (localMode) return updateLocalCategory(id, payload)

  const { data, error } = await supabase
    .from('product_categories')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (isMissingTableError(error)) {
      localMode = true
      return updateLocalCategory(id, payload)
    }
    throw error
  }
  return data as ProductCategoryRow
}

/** 删除分类 */
export async function deleteProductCategory(id: string): Promise<void> {
  if (localMode) {
    deleteLocalCategory(id)
    return
  }

  const { error } = await supabase.from('product_categories').delete().eq('id', id)
  if (error) {
    if (isMissingTableError(error)) {
      localMode = true
      deleteLocalCategory(id)
      return
    }
    throw error
  }
}

/** 本地新增 */
function createLocalCategory(payload: ProductCategoryPayload): ProductCategoryRow {
  const rows = readLocalCategories()
  if (rows.some((item) => item.name === payload.name)) {
    throw new Error('分类名称已存在')
  }
  const row: ProductCategoryRow = {
    id: createLocalId(),
    name: payload.name,
    sort_order: payload.sort_order,
    is_enabled: payload.is_enabled,
    created_at: new Date().toISOString()
  }
  rows.push(row)
  writeLocalCategories(rows)
  return row
}

/** 本地编辑 */
function updateLocalCategory(
  id: string,
  payload: Partial<ProductCategoryPayload>
): ProductCategoryRow {
  const rows = readLocalCategories()
  const index = rows.findIndex((item) => item.id === id)
  if (index === -1) throw new Error('分类不存在')
  if (payload.name && rows.some((item) => item.id !== id && item.name === payload.name)) {
    throw new Error('分类名称已存在')
  }
  const updated: ProductCategoryRow = {
    ...rows[index],
    ...payload,
    updated_at: new Date().toISOString()
  }
  rows[index] = updated
  writeLocalCategories(rows)
  return updated
}

/** 本地删除 */
function deleteLocalCategory(id: string): void {
  const rows = readLocalCategories().filter((item) => item.id !== id)
  writeLocalCategories(rows)
}
