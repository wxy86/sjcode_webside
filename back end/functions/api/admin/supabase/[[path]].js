import { getAdminSession, getSupabaseConfig, json, serviceHeaders } from '../../../_lib/supabase.js'

const PROXY_PREFIX = '/api/admin/supabase/'
const SELF_RPC_NAMES = new Set([
  'auth_get_profile',
  'auth_update_profile',
  'auth_change_password',
  'auth_logout',
])

const DROP_REQUEST_HEADERS = new Set([
  'host',
  'authorization',
  'apikey',
  'x-admin-session',
  'cookie',
  'connection',
  'content-length',
  'accept-encoding',
  'cf-connecting-ip',
  'cf-ipcountry',
  'cf-ray',
  'cf-visitor',
  'x-forwarded-for',
  'x-forwarded-proto',
  'x-real-ip',
])

const DROP_RESPONSE_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
])

export async function onRequest(context) {
  const { request, env } = context
  const session = await getAdminSession(request, env)
  if (!session) {
    return json({ message: '登录已失效，请重新登录', code: 'PGRST301' }, 401)
  }

  const requestUrl = new URL(request.url)
  if (!requestUrl.pathname.startsWith(PROXY_PREFIX)) {
    return json({ message: 'API Not Found' }, 404)
  }

  const subPath = requestUrl.pathname.slice(PROXY_PREFIX.length)
  if (
    !/^(rest|storage)\/v1\//.test(subPath) ||
    subPath.includes('..') ||
    /%2e/i.test(subPath)
  ) {
    return json({ message: 'API Not Found' }, 404)
  }

  const isRpc = subPath.startsWith('rest/v1/rpc/')
  const rpcName = isRpc ? subPath.slice('rest/v1/rpc/'.length).split('/')[0] : ''
  const isAdmin = session.user.role === 'super' || session.user.role === 'admin'
  const method = request.method.toUpperCase()

  // RPC 统一走 POST（仅 POST 才会在服务端强制覆盖 p_user_id / p_operator_id）
  if (isRpc && (method === 'GET' || method === 'HEAD')) {
    return json({ message: 'Method Not Allowed' }, 405)
  }

  // 普通用户仅允许调用自己的资料 / 改密 / 退出接口，其余后台数据接口一律拒绝
  if (!isAdmin && !(isRpc && SELF_RPC_NAMES.has(rpcName))) {
    return json({ message: '没有管理员权限' }, 403)
  }

  const { baseUrl, serviceKey } = getSupabaseConfig(env)
  if (!baseUrl || !serviceKey) {
    console.error('[admin-proxy] 缺少 SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY')
    return json({ message: '服务端未配置 Supabase 环境变量' }, 500)
  }

  let body

  if (method !== 'GET' && method !== 'HEAD') {
    if (isRpc) {
      const raw = await request.arrayBuffer()
      if (raw.byteLength > 0) {
        try {
          const payload = JSON.parse(new TextDecoder().decode(raw))
          if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
            // 强制使用当前会话用户，防止伪造 p_user_id / p_operator_id
            if ('p_user_id' in payload) {
              payload.p_user_id = session.user.id
            }
            if ('p_operator_id' in payload) {
              payload.p_operator_id = session.user.id
            }
            body = new TextEncoder().encode(JSON.stringify(payload))
          } else {
            body = new Uint8Array(raw)
          }
        } catch {
          body = new Uint8Array(raw)
        }
      }
    } else {
      body = request.body
    }
  }

  const headers = new Headers()
  request.headers.forEach((value, key) => {
    if (!DROP_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value)
    }
  })
  const authHeaders = serviceHeaders(serviceKey)
  headers.set('apikey', authHeaders.apikey)
  headers.set('Authorization', authHeaders.Authorization)

  const targetUrl = `${baseUrl}/${subPath}${requestUrl.search}`

  let upstream
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers,
      body,
      redirect: 'manual',
    })
  } catch (err) {
    console.error('[admin-proxy] 请求 Supabase 失败', method, subPath, err?.message)
    return json({ message: '数据服务暂时不可用，请稍后重试' }, 502)
  }

  const responseHeaders = new Headers()
  upstream.headers.forEach((value, key) => {
    if (!DROP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value)
    }
  })

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  })
}
