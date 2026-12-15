import { supabase } from '@/utils/supabase'

export interface BannerRow {
  id: string
  title: string
  subtitle: string
  image_url: string
  link_url: string
  sort_order: number
  is_enabled: boolean
  created_at?: string
  updated_at?: string
}

export interface BannerPayload {
  title: string
  subtitle: string
  image_url: string
  link_url: string
  sort_order: number
  is_enabled: boolean
}

export async function fetchBanners(params?: { keyword?: string }) {
  let query = supabase
    .from('banners')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (params?.keyword) {
    query = query.ilike('title', `%${params.keyword}%`)
  }
  const { data, error } = await query
  if (error) throw error
  return (data || []) as BannerRow[]
}

export async function createBanner(payload: BannerPayload) {
  const { data, error } = await supabase.from('banners').insert(payload).select().single()
  if (error) throw error
  return data as BannerRow
}

export async function updateBanner(id: string, payload: Partial<BannerPayload>) {
  const { data, error } = await supabase.from('banners').update(payload).eq('id', id).select().single()
  if (error) throw error
  return data as BannerRow
}

export async function deleteBanner(id: string) {
  const { error } = await supabase.from('banners').delete().eq('id', id)
  if (error) throw error
}

export async function uploadBannerImage(file: File) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const { error } = await supabase.storage.from('banner-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false
  })
  if (error) throw error
  const { data } = supabase.storage.from('banner-images').getPublicUrl(path)
  return { url: data.publicUrl, path }
}
