import { AppRouteRecord } from '@/types/router'

// 帮助路由（一级菜单，无二级菜单）
export const helpCenterRoutes: AppRouteRecord = {
  name: 'HelpCenter',
  path: '/help-center',
  component: '/index/index',
  meta: {
    title: 'menus.helpCenter.title',
    icon: 'ri:question-line'
  },
  children: [
    {
      path: 'index',
      name: 'HelpCenterIndex',
      component: '/help-center/index',
      meta: {
        title: 'menus.helpCenter.title',
        icon: 'ri:question-line',
        isHide: true,
        keepAlive: true
      }
    },
    {
      path: 'content-edit',
      name: 'HelpCenterContentEdit',
      component: '/help-center/content-edit',
      meta: {
        title: '正文编辑',
        icon: 'ri:file-edit-line',
        isHide: true,
        keepAlive: false
      }
    }
  ]
}
