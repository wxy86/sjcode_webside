import { AppRouteRecord } from '@/types/router'

export const newsRoutes: AppRouteRecord = {
  // 相对路径：作为「首页」的二级菜单挂载，菜单路径校验要求非一级菜单不能以 / 开头
  path: 'news',
  name: 'News',
  meta: {
    title: '公司新闻',
    icon: 'ri:newspaper-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'list',
      name: 'NewsList',
      component: '/news/list/index',
      meta: {
        title: '新闻管理',
        icon: 'ri:list-check',
        keepAlive: true,
        authList: [
          { title: '新增', authMark: 'add' },
          { title: '编辑', authMark: 'edit' },
          { title: '删除', authMark: 'delete' }
        ]
      }
    },
    {
      path: 'publish',
      name: 'NewsPublish',
      component: '/news/publish/index',
      meta: {
        title: '发布新闻',
        icon: 'ri:add-circle-line',
        keepAlive: true,
        isHide: true,
        activePath: '/home/news/list'
      }
    }
  ]
}
