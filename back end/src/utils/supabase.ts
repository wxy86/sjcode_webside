import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

/** 从 Pinia 持久化存储中读取当前后台登录会话令牌 */
function getAdminSessionToken(): string {
  try {
    const readToken = (rawKey: string): string => {
      const raw = localStorage.getItem(rawKey)
      if (!raw) return ''
      const parsed = JSON.parse(raw) as { accessToken?: unknown }
      return typeof parsed?.accessToken === 'string' ? parsed.accessToken : ''
    }

    // pinia-plugin-persistedstate 实际存储键为 sys-v{version}-user（store persist key 为 user）
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key) continue
      if (key === 'user' || /^sys-v[^-]+-user$/.test(key)) {
        const token = readToken(key)
        if (token) return token
      }
    }
    return ''
  } catch {
    return ''
  }
}

/**
 * 后台所有 Supabase 请求统一走同源 Pages Function 代理：
 * - 浏览器端不持有 service_role key；
 * - Pages Function 校验会话后以 service_role 访问 Supabase；
 * - 普通用户只能访问自己的资料 / 改密 / 退出接口。
 */
const adminFetch: typeof fetch = (input, init) => {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url

  let url: URL
  try {
    url = new URL(rawUrl, window.location.origin)
  } catch {
    return fetch(input, init)
  }

  if (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/storage/v1/')) {
    const proxyUrl = `${window.location.origin}/api/admin/supabase${url.pathname}${url.search}`
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
    const token = getAdminSessionToken()
    if (token) headers.set('x-admin-session', token)
    headers.delete('authorization')
    headers.delete('apikey')
    return fetch(proxyUrl, { ...init, headers })
  }

  return fetch(input, init)
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: adminFetch }
})
