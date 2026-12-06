import { AppRouteRecord } from '@/types/router'
import { homeRoutes } from './home'
import { productRoutes } from './product'
import { helpCenterRoutes } from './help-center'
import { contactRoutes } from './contact'
import { newsRoutes } from './news'
import { systemRoutes } from './system'

/**
 * 导出所有模块化路由
 */
export const routeModules: AppRouteRecord[] = [
  homeRoutes,
  productRoutes,
  newsRoutes,
  helpCenterRoutes,
  contactRoutes,
  systemRoutes
]
