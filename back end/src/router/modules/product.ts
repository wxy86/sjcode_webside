import { AppRouteRecord } from '@/types/router'

// 产品路由（产品列表 + 产品分类 + 内容编辑）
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
        title: 'menus.product.list',
        icon: 'ri:shopping-bag-3-line',
        keepAlive: true
      }
    },
    {
      path: 'category',
      name: 'ProductCategory',
      component: '/system/product-category',
      meta: {
        title: 'menus.product.category',
        icon: 'ri:price-tag-3-line',
        keepAlive: true,
        roles: ['R_SUPER', 'R_ADMIN']
      }
    },
    {
      path: 'content-edit',
      name: 'ProductContentEdit',
      component: '/product/content-edit',
      meta: {
        title: '内容编辑',
        icon: 'ri:file-edit-line',
        isHide: true,
        keepAlive: false
      }
    }
  ]
}
