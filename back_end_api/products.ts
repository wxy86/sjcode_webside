import { supabase } from '@/utils/supabase'

export interface ProductModule {
  title: string
  description: string
}

export interface ProductRow {
  id: string
  slug: string
  code: string
  title: string
  subtitle: string
  category: string
  description: string
  intro: string
  image_url: string
  tags: string[]
  highlights: string[]
  modules: ProductModule[]
  scenarios: string[]
  content_html: string
  sort_order: number
  is_published: boolean
  published_at: string | null
  created_at?: string
  updated_at?: string
}

export interface ProductPayload {
  slug: string
  code: string
  title: string
  subtitle: string
  category: string
  description: string
  intro: string
  image_url: string
  tags: string[]
  highlights: string[]
  modules: ProductModule[]
  scenarios: string[]
  content_html?: string
  sort_order: number
  is_published: boolean
  published_at: string | null
}

export async function fetchProducts(params?: { keyword?: string }) {
  let query = supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (params?.keyword) {
    const kw = `%${params.keyword}%`
    query = query.or(`title.ilike.${kw},code.ilike.${kw},category.ilike.${kw}`)
  }
  const { data, error } = await query
  if (error) throw error
  return (data || []) as ProductRow[]
}

export async function fetchProductById(id: string) {
  const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as ProductRow | null
}

export async function createProduct(payload: ProductPayload) {
  const { data, error } = await supabase.from('products').insert(payload).select().single()
  if (error) throw error
  return data as ProductRow
}

export async function updateProduct(id: string, payload: Partial<ProductPayload>) {
  const { data, error } = await supabase.from('products').update(payload).eq('id', id).select().single()
  if (error) throw error
  return data as ProductRow
}

export async function deleteProduct(id: string) {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw error
}

/** 检查 URL 别名是否已被其他产品占用（用于表单校验） */
export async function slugExists(slug: string, excludeId?: string) {
  let query = supabase.from('products').select('id').eq('slug', slug).limit(1)
  if (excludeId) query = query.neq('id', excludeId)
  const { data, error } = await query
  if (error) throw error
  return (data || []).length > 0
}

/** HTML 转义 */
function escapeHtml(value?: string | null) {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * 根据产品现有文案生成富文本正文
 * 用于后台正文编辑器首次打开时接收前台已有的内容
 */
export function buildProductContentHtml(product: Partial<ProductRow>): string {
  const parts: string[] = []

  const body = (product.intro || product.description || '').trim()
  if (body) {
    parts.push(`<p>${escapeHtml(body)}</p>`)
  }

  const modules = Array.isArray(product.modules) ? product.modules : []
  if (modules.length > 0) {
    parts.push('<h2>核心功能</h2>')
    parts.push(
      `<ul>${modules
        .map((m) => `<li><strong>${escapeHtml(m.title)}</strong>：${escapeHtml(m.description)}</li>`)
        .join('')}</ul>`
    )
  }

  const highlights = Array.isArray(product.highlights) ? product.highlights : []
  if (highlights.length > 0) {
    parts.push('<h2>产品亮点</h2>')
    parts.push(`<ul>${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`)
  }

  const scenarios = Array.isArray(product.scenarios) ? product.scenarios : []
  if (scenarios.length > 0) {
    parts.push('<h2>适用场景</h2>')
    parts.push(`<p>${scenarios.map((s) => escapeHtml(s)).join('、')}</p>`)
  }

  return parts.join('')
}

export async function uploadProductImage(file: File) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const { error } = await supabase.storage.from('product-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false
  })
  if (error) throw error
  const { data } = supabase.storage.from('product-images').getPublicUrl(path)
  return { url: data.publicUrl, path }
}
