/**
 * Supabase 保活 Worker：
 * - 每天 04:00 UTC（北京时间 12:00）定时访问一次 Supabase REST 接口，避免免费项目 7 天无访问被冻结。
 * - 也提供 GET 接口用于手动触发 / 查看上次执行结果。
 */
async function pingSupabase(env) {
  const baseUrl = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = env.SUPABASE_ANON_KEY || '';
  if (!baseUrl || !anonKey) {
    throw new Error('缺少 SUPABASE_URL 或 SUPABASE_ANON_KEY');
  }

  const startedAt = Date.now();
  const response = await fetch(`${baseUrl}/rest/v1/contact_settings?select=id&limit=1`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Supabase 返回 ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = await response.json().catch(() => null);
  return {
    ok: true,
    status: response.status,
    duration_ms: Date.now() - startedAt,
    rows: Array.isArray(data) ? data.length : 0,
    pinged_at: new Date().toISOString(),
  };
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      pingSupabase(env)
        .then((result) => console.log('[keepalive] ok', JSON.stringify(result)))
        .catch((err) => {
          console.error('[keepalive] failed', err.message);
          throw err;
        })
    );
  },

  async fetch(_request, env) {
    try {
      const result = await pingSupabase(env);
      console.log('[keepalive] manual ok', JSON.stringify(result));
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, message: err.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  },
};
