import { supabase } from '@/utils/supabase'

/** 联系信息（单行配置表 contact_settings） */
export interface ContactSettingsRow {
  id: string
  address: string
  business_hours: string
  email: string
  phone: string
  updated_at?: string
}

export interface ContactSettingsPayload {
  address: string
  business_hours: string
  email: string
  phone: string
}

/** 默认联系信息（与前台现有展示保持一致，读不到数据时回退） */
export const DEFAULT_CONTACT: ContactSettingsPayload = {
  address: '北京市平谷区中关村科技园区平谷园物流基地 5号-6254-220163',
  business_hours: '周一 到 周五: 9:00 - 21:00\n周末: 10:00 - 17:00',
  email: 'm13810149016@163.com',
  phone: '138-1014-9016'
}

/** 读取联系信息（无数据时返回默认值） */
export async function fetchContactSettings(): Promise<ContactSettingsRow> {
  const { data, error } = await supabase
    .from('contact_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle()
  if (error) throw error
  if (!data) return { id: 'default', ...DEFAULT_CONTACT }
  return {
    id: data.id || 'default',
    address: data.address || DEFAULT_CONTACT.address,
    business_hours: data.business_hours || DEFAULT_CONTACT.business_hours,
    email: data.email || DEFAULT_CONTACT.email,
    phone: data.phone || DEFAULT_CONTACT.phone,
    updated_at: data.updated_at
  }
}

/** 保存联系信息（upsert 单行） */
export async function saveContactSettings(
  payload: ContactSettingsPayload
): Promise<ContactSettingsRow> {
  const { data, error } = await supabase
    .from('contact_settings')
    .upsert({
      id: 'default',
      address: payload.address.trim(),
      business_hours: payload.business_hours.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single()
  if (error) throw error
  return data as ContactSettingsRow
}
