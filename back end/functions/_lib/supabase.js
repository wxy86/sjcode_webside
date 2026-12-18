export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

export function getSupabaseConfig(env) {
  return {
    baseUrl: String(env.SUPABASE_URL || '').replace(/\/+$/, ''),
    serviceKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
  }
}

export function serviceHeaders(serviceKey, extra = {}) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    ...extra,
  }
}

export async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function getAdminSession(request, env) {
  const { baseUrl, serviceKey } = getSupabaseConfig(env)
  if (!baseUrl || !serviceKey) {
    console.error('[admin-auth] 缺少 SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY')
    return null
  }

  const token = String(request.headers.get('x-admin-session') || '').trim()
  if (!/^[0-9a-f]{64}$/.test(token)) return null

  try {
    const tokenHash = await sha256Hex(token)
    const now = encodeURIComponent(new Date().toISOString())
    const sessionUrl =
      `${baseUrl}/rest/v1/app_sessions?token_hash=eq.${encodeURIComponent(tokenHash)}` +
      `&expires_at=gt.${now}&select=user_id,expires_at&limit=1`

    const sessionRes = await fetch(sessionUrl, {
      headers: serviceHeaders(serviceKey, { Accept: 'application/json' }),
    })
    if (!sessionRes.ok) return null
    const sessions = await sessionRes.json().catch(() => [])
    if (!Array.isArray(sessions) || sessions.length === 0) return null

    const userUrl =
      `${baseUrl}/rest/v1/app_users?id=eq.${encodeURIComponent(sessions[0].user_id)}` +
      '&select=id,nickname,real_name,email,role,status,avatar_url,phone,gender,address,bio,last_login_at,created_at,updated_at&limit=1'

    const userRes = await fetch(userUrl, {
      headers: serviceHeaders(serviceKey, { Accept: 'application/json' }),
    })
    if (!userRes.ok) return null
    const users = await userRes.json().catch(() => [])
    const user = Array.isArray(users) ? users[0] : null
    if (!user || user.status === 'banned' || user.status === 'abnormal') return null

    return { token, user, expiresAt: sessions[0].expires_at }
  } catch (err) {
    console.error('[admin-auth] 校验会话失败', err?.message)
    return null
  }
}
