import { getSupabaseConfig, json, serviceHeaders } from '../../_lib/supabase.js'

export async function onRequestPost({ request, env }) {
  const token = String(request.headers.get('x-admin-session') || '').trim()
  const { baseUrl, serviceKey } = getSupabaseConfig(env)
  if (token && baseUrl && serviceKey) {
    try {
      await fetch(`${baseUrl}/rest/v1/rpc/auth_logout_session`, {
        method: 'POST',
        headers: serviceHeaders(serviceKey, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ p_token: token }),
      })
    } catch (err) {
      console.warn('[admin-logout] 注销会话失败', err?.message)
    }
  }
  return json({ ok: true })
}

export async function onRequest() {
  return json({ message: 'Method Not Allowed' }, 405, { Allow: 'POST' })
}
