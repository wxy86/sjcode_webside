/**
 * useMenuActivePath - 菜单激活路径计算
 *
 * 将当前路由映射为菜单中可见项的路径，用于菜单高亮。
 * 隐藏页面（如「帮助/产品/服务/联系」的列表页与「正文编辑」页）
 * 不会直接出现在菜单里，这里会回退到菜单中可见的祖先路径，
 * 保证「当前在哪个界面，侧栏对应按钮就是选中态」。
 *
 * @module useMenuActivePath
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useMenuStore } from '@/store/modules/menu'
import type { AppRouteRecord } from '@/types/router'

/**
 * 收集菜单中可见项的路径（含目录型菜单）
 */
const collectVisiblePaths = (items: AppRouteRecord[] | undefined, paths: Set<string>) => {
  if (!Array.isArray(items)) return
  items.forEach((item) => {
    if (item.meta?.isHide) return
    if (item.path) paths.add(item.path)
    if (item.children?.length) collectVisiblePaths(item.children, paths)
  })
}

/**
 * 获取当前菜单激活路径
 * @returns 当前激活的菜单项路径（可直接作为 el-menu 的 default-active）
 */
export function useMenuActivePath() {
  const route = useRoute()
  const menuStore = useMenuStore()

  /** 菜单中可见项的路径集合 */
  const visiblePaths = computed(() => {
    const paths = new Set<string>()
    collectVisiblePaths(menuStore.menuList, paths)
    return paths
  })

  return computed(() => {
    // 路由显式声明了激活路径（如隐藏的发布页要高亮其列表菜单）
    const explicitPath = route.meta.activePath
    if (explicitPath) return String(explicitPath)

    // 从最内层路由向外找第一个出现在菜单里的路径
    const matched = route.matched
    for (let i = matched.length - 1; i >= 0; i--) {
      const path = matched[i]?.path
      if (path && visiblePaths.value.has(path)) return path
    }

    return String(route.path)
  })
}
