/**
 * 品牌信息组合式函数
 *
 * 统一提供品牌名称（品牌管理配置优先，未配置时回退到系统配置名称），
 * 供后台左上角、登录页、浏览器标题等位置复用。
 *
 * @module hooks/core/useBrand
 */
import AppConfig from '@/config'
import { useBrandStore } from '@/store/modules/brand'
import { computed } from 'vue'

export function useBrand() {
  const brandStore = useBrandStore()

  /** 品牌名称（回退到 AppConfig.systemInfo.name） */
  const brandName = computed(
    () => brandStore.brandName || AppConfig.systemInfo.name
  )

  /** 品牌 logo（空字符串表示使用默认 logo） */
  const brandLogo = computed(() => brandStore.logoUrl)

  return { brandStore, brandName, brandLogo }
}
