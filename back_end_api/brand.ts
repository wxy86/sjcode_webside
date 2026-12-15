import { supabase } from '@/utils/supabase'

/** 品牌设置（单行配置表） */
export interface BrandRow {
  id: string
  brand_name: string
  logo_url: string
  copyright: string
  icp: string
  updated_at?: string
}

export interface BrandPayload {
  brand_name: string
  logo_url: string
  copyright: string
  icp: string
}

/** 默认品牌配置（与前台现有展示保持一致） */
export const DEFAULT_BRAND: BrandPayload = {
  brand_name: '世纪源创',
  logo_url: '',
  copyright: '北京世纪源创数字科技有限公司',
  icp: '京ICP备2022016630'
}

/** 读取品牌配置（无数据时返回默认值） */
export async function fetchBrandSettings(): Promise<BrandPayload> {
  const { data, error } = await supabase
    .from('brand_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle()
  if (error) throw error
  if (!data) return { ...DEFAULT_BRAND }
  return {
    brand_name: data.brand_name || DEFAULT_BRAND.brand_name,
    logo_url: data.logo_url || '',
    copyright: data.copyright || DEFAULT_BRAND.copyright,
    icp: data.icp || DEFAULT_BRAND.icp
  }
}

/** 保存品牌配置（upsert 单行） */
export async function saveBrandSettings(payload: BrandPayload): Promise<BrandPayload> {
  const { data, error } = await supabase
    .from('brand_settings')
    .upsert({ id: 'default', ...payload, updated_at: new Date().toISOString() })
    .select()
    .single()
  if (error) throw error
  return data as BrandRow
}

/** 上传品牌 logo 到 storage */
export async function uploadBrandLogo(file: File) {
  const ext = (file.name.split('.').pop() || 'png').toLowerCase()
  const path = `logo/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const { error } = await supabase.storage.from('brand-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false
  })
  if (error) throw error
  const { data } = supabase.storage.from('brand-images').getPublicUrl(path)
  return { url: data.publicUrl, path }
}
