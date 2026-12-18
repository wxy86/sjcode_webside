import { getSupabaseConfig, json, serviceHeaders } from '../../_lib/supabase.js'

export async function onRequestPost({ request, env }) {
  const { baseUrl, serviceKey } = getSupabaseConfig(env)
  if (!baseUrl || !serviceKey) {
    console.error('[admin-login] 缺少 SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY')
    return json({ message: '登录服务未配置，请联系管理员' }, 500)
  }

  const contentType = String(request.headers.get('content-type') || '').toLowerCase()
  if (!contentType.includes('application/json')) {
    return json({ message: '请求格式不正确' }, 415)
  }

  let body
  try {
    const raw = await request.text()
    if (raw.length > 8 * 1024) {
      return json({ message: '请求内容过大' }, 413)
    }
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return json({ message: '请求格式不正确' }, 400)
  }

  const account = String(body?.account || '').trim()
  const password = String(body?.password || '')
  if (!account || !password) {
    return json({ message: '请输入账号和密码' }, 400)
  }
  if (account.length > 200 || password.length > 200) {
    return json({ message: '账号或密码过长' }, 400)
  }

  let upstream
  try {
    upstream = await fetch(`${baseUrl}/rest/v1/rpc/auth_login_session`, {
      method: 'POST',
      headers: serviceHeaders(serviceKey, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_account: account, p_password: password }),
    })
  } catch (err) {
    console.error('[admin-login] 调用 Supabase 失败', err?.message)
    return json({ message: '登录服务暂时不可用，请稍后重试' }, 502)
  }

  let data = null
  try {
    data = await upstream.json()
  } catch {
    data = null
  }

  if (!upstream.ok) {
    console.warn('[admin-login] 登录失败', upstream.status, data?.message || '')
    return json(
      { message: data?.message || '账号或密码错误' },
      upstream.status === 400 ? 401 : 502
    )
  }

  if (!data?.user?.id || !data?.token) {
    return json({ message: '登录失败，请稍后重试' }, 502)
  }

  return json({
    token: data.token,
    refreshToken: data.token,
    expires_at: data.expires_at,
    user: data.user,
  })
}

export async function onRequest() {
  return json({ message: 'Method Not Allowed' }, 405, { Allow: 'POST' })
}
