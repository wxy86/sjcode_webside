import { AppRouteRecord } from '@/types/router'

// 产品路由（含产品列表 + 正文编辑）
export const productRoutes: AppRouteRecord = {
  name: 'Product',
  path: '/product',
  component: '/index/index',
  redirect: '/product/index',
  meta: {
    title: 'menus.product.title',
    icon: 'ri:shopping-bag-3-line'
  },
  children: [
    {
      path: 'index',
      name: 'ProductIndex',
      component: '/product/index',
      meta: {
        title: 'menus.product.title',
        icon: 'ri:shopping-bag-3-line',
        isHide: true,
        keepAlive: true
      }
    },
    {
      path: 'content-edit',
      name: 'ProductContentEdit',
      component: '/product/content-edit',
      meta: {
        title: '正文编辑',
        icon: 'ri:file-edit-line',
        isHide: true,
        keepAlive: false
      }
    }
  ]
}
