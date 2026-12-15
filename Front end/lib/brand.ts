import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/** 品牌配置（与后台「品牌管理」同一张表） */
export interface BrandSettings {
  brand_name: string;
  logo_url: string;
  copyright: string;
  icp: string;
}

/** 默认品牌配置（与后台保持一致） */
export const DEFAULT_BRAND: BrandSettings = {
  brand_name: '世纪源创',
  logo_url: '',
  copyright: '北京世纪源创数字科技有限公司',
  icp: '京ICP备2022016630'
};

/** 读取品牌配置，失败时返回默认值 */
export async function fetchBrandSettings(): Promise<BrandSettings> {
  try {
    const { data, error } = await supabase
      .from('brand_settings')
      .select('brand_name, logo_url, copyright, icp')
      .eq('id', 'default')
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ...DEFAULT_BRAND };
    return {
      brand_name: data.brand_name || DEFAULT_BRAND.brand_name,
      logo_url: data.logo_url || '',
      copyright: data.copyright || DEFAULT_BRAND.copyright,
      icp: data.icp || DEFAULT_BRAND.icp
    };
  } catch (e) {
    console.error('加载品牌配置失败:', e);
    return { ...DEFAULT_BRAND };
  }
}
