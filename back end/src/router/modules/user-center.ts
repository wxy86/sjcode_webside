import { AppRouteRecord } from '@/types/router'

// 个人中心路由（隐藏路由，所有已登录用户可访问）
export const userCenterRoutes: AppRouteRecord = {
  name: 'UserCenter',
  path: '/system/user-center',
  component: '/index/index',
  redirect: '/system/user-center/index',
  meta: {
    title: 'menus.system.userCenter',
    icon: 'ri:user-3-line',
    isHide: true
  },
  children: [
    {
      path: 'index',
      name: 'UserCenterIndex',
      component: '/system/user-center/index',
      meta: {
        title: 'menus.system.userCenter',
        icon: 'ri:user-3-line',
        isHide: true,
        keepAlive: true
      }
    }
  ]
}
