import { AppRouteRecord } from '@/types/router'

// 联系路由（一级菜单，无二级菜单）
export const contactRoutes: AppRouteRecord = {
  name: 'Contact',
  path: '/contact',
  component: '/index/index',
  meta: {
    title: 'menus.contact.title',
    icon: 'ri:contacts-line'
  },
  children: [
    {
      path: 'index',
      name: 'ContactIndex',
      component: '/contact/index',
      meta: {
        title: 'menus.contact.title',
        icon: 'ri:contacts-line',
        isHide: true,
        keepAlive: true
      }
    }
  ]
}
