/**
 * 品牌信息状态管理
 *
 * 从 Supabase brand_settings 表读取站点品牌信息，
 * 供后台左上角 logo/名称、水印、页脚等位置统一使用。
 *
 * @module store/modules/brand
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchBrandSettings, saveBrandSettings, type BrandPayload } from '@/api/brand'
import AppConfig from '@/config'

const STORAGE_KEY = 'brand-settings-cache'

/** 读取本地缓存，避免首次渲染闪烁 */
function readCache(): BrandPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as BrandPayload) : null
  } catch {
    return null
  }
}

export const useBrandStore = defineStore('brandStore', () => {
  const cached = readCache()

  /** 品牌名称 */
  const brandName = ref<string>(cached?.brand_name || '')
  /** 品牌 logo 地址 */
  const logoUrl = ref<string>(cached?.logo_url || '')
  /** 版权信息 */
  const copyright = ref<string>(cached?.copyright || '')
  /** 备案号 */
  const icp = ref<string>(cached?.icp || '')
  /** 是否已从服务端加载 */
  const loaded = ref(false)
  /** 加载中 */
  const loading = ref(false)

  /** 从 Supabase 加载品牌配置 */
  async function load(force = false) {
    if (loaded.value && !force) return
    loading.value = true
    try {
      const data = await fetchBrandSettings()
      apply(data)
      loaded.value = true
    } catch (e) {
      console.error('加载品牌配置失败:', e)
    } finally {
      loading.value = false
    }
  }

  /** 应用配置并写入本地缓存 */
  function apply(data: BrandPayload) {
    brandName.value = data.brand_name
    logoUrl.value = data.logo_url
    copyright.value = data.copyright
    icp.value = data.icp
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // 忽略缓存写入失败
    }
    // 同步刷新浏览器标题的品牌后缀（加载/保存后立即生效）
    refreshTitle(data.brand_name)
  }

  /** 将页面标题 “xxx - 品牌名” 的品牌后缀刷新为最新品牌名 */
  function refreshTitle(brand: string) {
    if (!brand || typeof document === 'undefined') return
    const title = document.title
    const sepIndex = title.lastIndexOf(' - ')
    if (sepIndex > 0) {
      document.title = `${title.slice(0, sepIndex)} - ${brand}`
    }
  }

  /** 保存品牌配置 */
  async function save(payload: BrandPayload) {
    const data = await saveBrandSettings(payload)
    apply({
      brand_name: data.brand_name,
      logo_url: data.logo_url,
      copyright: data.copyright,
      icp: data.icp
    })
    loaded.value = true
  }

  return { brandName, logoUrl, copyright, icp, loaded, loading, load, save }
})
