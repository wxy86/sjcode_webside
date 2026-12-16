import { AppRouteRecord } from '@/types/router'
import { homeRoutes } from './home'
import { productRoutes } from './product'
import { serviceRoutes } from './service'
import { helpCenterRoutes } from './help-center'
import { contactRoutes } from './contact'
import { systemRoutes } from './system'
import { userCenterRoutes } from './user-center'

/**
 * 导出所有模块化路由
 */
export const routeModules: AppRouteRecord[] = [
  homeRoutes,
  productRoutes,
  serviceRoutes,
  helpCenterRoutes,
  contactRoutes,
  systemRoutes,
  userCenterRoutes
]
