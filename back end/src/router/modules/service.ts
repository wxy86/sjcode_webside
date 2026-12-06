import { AppRouteRecord } from '@/types/router'

// 服务路由（一级菜单，无二级菜单）
export const serviceRoutes: AppRouteRecord = {
  name: 'Service',
  path: '/service',
  component: '/index/index',
  meta: {
    title: 'menus.service.title',
    icon: 'ri:customer-service-2-line'
  },
  children: [
    {
      path: 'index',
      name: 'ServiceIndex',
      component: '/service/index',
      meta: {
        title: 'menus.service.title',
        icon: 'ri:customer-service-2-line',
        isHide: true,
        keepAlive: true
      }
    }
  ]
}
