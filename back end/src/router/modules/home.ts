import { AppRouteRecord } from '@/types/router'
import { newsRoutes } from './news'

// 首页路由（含首页概览 + 首页焦点管理）
export const homeRoutes: AppRouteRecord = {
  name: 'Home',
  path: '/home',
  component: '/index/index',
  redirect: '/home/index',
  meta: {
    title: 'menus.home.title',
    icon: 'ri:home-smile-2-line'
  },
  children: [
    {
      path: 'index',
      name: 'HomeIndex',
      component: '/home/index',
      meta: {
        title: 'menus.home.dashboard',
        icon: 'ri:dashboard-line',
        keepAlive: true,
        fixedTab: true
      }
    },
    {
      path: 'focus',
      name: 'HomeFocus',
      component: '/home/focus',
      meta: {
        title: 'menus.home.focus',
        icon: 'ri:star-line',
        keepAlive: true
      }
    },
    // 公司新闻收进首页下拉，与前台导航顺序保持一致（首页 / 产品 / 服务 / 帮助 / 联系）
    newsRoutes
  ]
}
