import { supabase } from '@/utils/supabase'

/** 帮助文档目录项 */
export interface HelpTocItem {
  id: string
  title: string
  page: number
  level: 1 | 2 | 3
}

/** 帮助文档数据行 */
export interface HelpDocumentRow {
  id: string
  product_slug: string
  product_name: string
  title: string
  summary: string
  file_name: string
  file_size: number
  file_url: string
  content_html: string
  toc: HelpTocItem[]
  page_count: number
  sort_order: number
  is_published: boolean
  created_at?: string
  updated_at?: string
}

/** 帮助文档新增/编辑载荷 */
export interface HelpDocumentPayload {
  product_slug: string
  product_name: string
  title: string
  summary: string
  file_name: string
  file_size: number
  file_url: string
  content_html: string
  toc: HelpTocItem[]
  page_count: number
  sort_order: number
  is_published: boolean
}

const BUCKET = 'help-documents'

/** 正文图片桶（富文本编辑器上传图片使用，公开可读） */
const IMAGE_BUCKET = 'help-images'

/** 允许上传的图片类型 */
const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/** 图片大小上限：5MB（与桶限制保持一致） */
const IMAGE_MAX_SIZE = 5 * 1024 * 1024

/** 上传正文图片（富文本编辑器插图），返回公开访问地址 */
export async function uploadHelpImage(file: File): Promise<string> {
  if (!IMAGE_MIME_TYPES.includes(file.type)) {
    throw new Error('仅支持 JPG、PNG、WebP、GIF 格式的图片')
  }
  if (file.size > IMAGE_MAX_SIZE) {
    throw new Error('图片大小不能超过 5MB')
  }

  const ext = (file.name.split('.').pop() || file.type.split('/')[1] || 'png').toLowerCase()
  const path = `images/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type
  })
  if (error) throw error

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

/** 列表查询字段（不包含体积较大的正文） */
const LIST_FIELDS =
  'id,product_slug,product_name,title,summary,file_name,file_size,file_url,sort_order,is_published,created_at,updated_at'

/** 读取帮助文档列表 */
export async function fetchHelpDocuments(params?: {
  keyword?: string
  productSlug?: string
}): Promise<HelpDocumentRow[]> {
  let query = supabase
    .from('help_documents')
    .select(LIST_FIELDS)
    .order('product_name', { ascending: true })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (params?.productSlug) {
    query = query.eq('product_slug', params.productSlug)
  }
  if (params?.keyword) {
    const kw = `%${params.keyword}%`
    query = query.or(`product_name.ilike.${kw},title.ilike.${kw},summary.ilike.${kw}`)
  }

  const { data, error } = await query
  if (error) throw error
  return (data || []) as unknown as HelpDocumentRow[]
}

/** 读取单篇帮助文档（含 HTML 正文） */
export async function fetchHelpDocumentById(id: string): Promise<HelpDocumentRow | null> {
  const { data, error } = await supabase
    .from('help_documents')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return (data as HelpDocumentRow) || null
}

/** 新增帮助文档 */
export async function createHelpDocument(payload: HelpDocumentPayload): Promise<HelpDocumentRow> {
  const { data, error } = await supabase
    .from('help_documents')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  return data as HelpDocumentRow
}

/** 更新帮助文档 */
export async function updateHelpDocument(
  id: string,
  payload: Partial<HelpDocumentPayload>
): Promise<HelpDocumentRow> {
  const { data, error } = await supabase
    .from('help_documents')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data as HelpDocumentRow
}

/** 删除帮助文档（连同存储中的 PDF 一起删除） */
export async function deleteHelpDocument(row: HelpDocumentRow): Promise<void> {
  const { error } = await supabase.from('help_documents').delete().eq('id', row.id)
  if (error) throw error

  // 文件删除失败不影响数据库记录已删除，仅记录日志
  await deleteHelpPdfByUrl(row.file_url)
}

/** 按存储路径删除 PDF（用于取消编辑时清理未保存的上传） */
export async function deleteHelpPdfByPath(path: string): Promise<void> {
  if (!path) return
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) console.warn('删除帮助 PDF 失败:', error)
}

/** 按公开地址删除 PDF */
export async function deleteHelpPdfByUrl(fileUrl: string): Promise<void> {
  const path = getStoragePath(fileUrl)
  if (path) await deleteHelpPdfByPath(path)
}

/** 上传 PDF 到 Supabase Storage，返回公开地址 */
export async function uploadHelpPdf(file: File): Promise<{ url: string; path: string }> {
  const ext = (file.name.split('.').pop() || 'pdf').toLowerCase()
  const path = `pdf/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: 'application/pdf'
  })
  if (error) throw error
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

/** 从公开地址中解析出存储路径 */
export function getStoragePath(fileUrl: string): string | null {
  if (!fileUrl) return null
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const index = fileUrl.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(fileUrl.slice(index + marker.length))
}
