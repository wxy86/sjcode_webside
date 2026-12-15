import { supabase } from './supabase';

/** 联系信息（与后台「联系管理 → 联系信息」同一张表 contact_settings） */
export interface ContactSettings {
  address: string;
  business_hours: string;
  email: string;
  phone: string;
}

/** 默认联系信息（与后台保持一致，读不到数据时回退） */
export const DEFAULT_CONTACT: ContactSettings = {
  address: '北京市平谷区中关村科技园区平谷园物流基地 5号-6254-220163',
  business_hours: '周一 到 周五: 9:00 - 21:00\n周末: 10:00 - 17:00',
  email: 'm13810149016@163.com',
  phone: '138-1014-9016'
};

/** 读取联系信息，失败时返回默认值 */
export async function fetchContactSettings(): Promise<ContactSettings> {
  try {
    const { data, error } = await supabase
      .from('contact_settings')
      .select('address, business_hours, email, phone')
      .eq('id', 'default')
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ...DEFAULT_CONTACT };
    return {
      address: data.address || DEFAULT_CONTACT.address,
      business_hours: data.business_hours || DEFAULT_CONTACT.business_hours,
      email: data.email || DEFAULT_CONTACT.email,
      phone: data.phone || DEFAULT_CONTACT.phone
    };
  } catch (e) {
    console.error('加载联系信息失败:', e);
    return { ...DEFAULT_CONTACT };
  }
}
