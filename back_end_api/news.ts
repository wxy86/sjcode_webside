import { supabase } from '@/utils/supabase'

export interface NewsSection {
  heading?: string
  paragraphs: string[]
}

export interface NewsRow {
  id: string
  slug: string
  title: string
  summary: string
  image_url: string
  published_at: string
  sections: NewsSection[]
  content_html?: string
  is_published: boolean
  created_at?: string
  updated_at?: string
}

export interface NewsPayload {
  slug: string
  title: string
  summary: string
  image_url: string
  published_at: string
  sections: NewsSection[]
  content_html?: string
  is_published: boolean
}

export async function fetchNewsList(params?: { keyword?: string }) {
  let query = supabase.from('news').select('*').order('published_at', { ascending: false }).order('created_at', { ascending: false })
  if (params?.keyword) {
    query = query.ilike('title', `%${params.keyword}%`)
  }
  const { data, error } = await query
  if (error) throw error
  return (data || []) as NewsRow[]
}

export async function fetchNewsById(id: string) {
  const { data, error } = await supabase.from('news').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as NewsRow | null
}

export async function createNews(payload: NewsPayload) {
  const { data, error } = await supabase.from('news').insert(payload).select().single()
  if (error) throw error
  return data as NewsRow
}

export async function updateNews(id: string, payload: Partial<NewsPayload>) {
  const { data, error } = await supabase.from('news').update(payload).eq('id', id).select().single()
  if (error) throw error
  return data as NewsRow
}

export async function deleteNews(id: string) {
  const { error } = await supabase.from('news').delete().eq('id', id)
  if (error) throw error
}

export async function uploadNewsImage(file: File) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `news/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const { error } = await supabase.storage.from('news-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false
  })
  if (error) throw error
  const { data } = supabase.storage.from('news-images').getPublicUrl(path)
  return { url: data.publicUrl, path }
}
