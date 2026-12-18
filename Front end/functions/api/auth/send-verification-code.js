import { WorkerMailer } from 'worker-mailer';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_MS = 60 * 1000;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_PER_WINDOW = 20;
const DEFAULT_FROM_NAME = '世纪源创';

// Workers 实例可能被回收，这里的限流仅作为单实例内的最佳努力防护
const lastSentByEmail = new Map();
const sendingByEmail = new Set();
const ipRequests = new Map();

function sendJson(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function cleanupRateLimits(now) {
  for (const [key, ts] of lastSentByEmail) {
    if (now - ts > COOLDOWN_MS) lastSentByEmail.delete(key);
  }
  for (const [ip, entry] of ipRequests) {
    if (now - entry.start > IP_WINDOW_MS) ipRequests.delete(ip);
  }
}

function checkIpLimit(ip, now) {
  const entry = ipRequests.get(ip);
  if (!entry || now - entry.start > IP_WINDOW_MS) {
    ipRequests.set(ip, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= IP_MAX_PER_WINDOW) return false;
  entry.count += 1;
  return true;
}

function isSmtpConfigured(env) {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

async function callSupabaseSendCode(env, email, purpose) {
  const baseUrl = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!baseUrl || !serviceKey) {
    throw new Error('服务端未配置 Supabase 环境变量');
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/rest/v1/rpc/auth_send_verification_code`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_email: email,
        p_purpose: purpose,
      }),
    });
  } catch {
    throw new Error('生成验证码失败，请稍后重试');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && (data.message || data.error_description || data.error)) ||
      '生成验证码失败，请稍后重试';
    throw new Error(message);
  }

  if (!data || !data.ok || !data.code) {
    throw new Error('生成验证码失败，请稍后重试');
  }

  return {
    code: String(data.code),
    expiresIn: Number(data.expires_in) || 600,
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildVerificationEmail({ code, purpose }) {
  const isRegister = purpose === 'register';
  const action = isRegister ? '注册账号' : '重置密码';
  const subject = isRegister ? '【世纪源创】注册验证码' : '【世纪源创】找回密码验证码';
  const safeCode = escapeHtml(code);

  const text = [
    '您好！',
    '',
    `您正在${action}，本次验证码为：${code}`,
    '',
    '验证码 10 分钟内有效，请勿泄露给他人。',
    '如非本人操作，请忽略本邮件。',
    '',
    DEFAULT_FROM_NAME,
  ].join('\n');

  const html = `
  <div style="margin:0;padding:24px;background:#f5f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei',Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e9f2;">
      <div style="height:4px;background:linear-gradient(90deg,#2563eb,#0ea5e9,#22d3ee);"></div>
      <div style="padding:32px 28px;">
        <div style="font-size:18px;font-weight:700;color:#0f172a;margin-bottom:24px;">${DEFAULT_FROM_NAME}</div>
        <p style="margin:0 0 12px;font-size:15px;color:#334155;line-height:1.8;">您好！</p>
        <p style="margin:0 0 20px;font-size:15px;color:#334155;line-height:1.8;">您正在${action}，本次验证码为：</p>
        <div style="margin:0 0 20px;padding:16px 20px;border-radius:12px;background:#eff6ff;text-align:center;">
          <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#2563eb;">${safeCode}</span>
        </div>
        <p style="margin:0 0 8px;font-size:13px;color:#64748b;line-height:1.8;">验证码 10 分钟内有效，请勿泄露给他人。</p>
        <p style="margin:0;font-size:13px;color:#64748b;line-height:1.8;">如非本人操作，请忽略本邮件。</p>
      </div>
      <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #eef2f7;font-size:12px;color:#94a3b8;">
        本邮件由系统自动发送，请勿直接回复。
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

async function sendVerificationMail(env, { to, code, purpose }) {
  if (!isSmtpConfigured(env)) {
    throw new Error('SMTP_NOT_CONFIGURED');
  }

  const port = Number(env.SMTP_PORT || 465);
  const secureRaw = String(env.SMTP_SECURE ?? 'true').toLowerCase();
  const secure = secureRaw !== 'false' && port !== 587 && port !== 25;
  const { subject, text, html } = buildVerificationEmail({ code, purpose });

  await WorkerMailer.send(
    {
      host: env.SMTP_HOST,
      port,
      secure,
      startTls: !secure,
      credentials: {
        username: env.SMTP_USER,
        password: env.SMTP_PASS,
      },
      authType: ['plain', 'login'],
      name: env.SMTP_HELO_NAME || 'sjcode-website.pages.dev',
    },
    {
      from: { name: env.SMTP_FROM_NAME || DEFAULT_FROM_NAME, email: env.SMTP_USER },
      to,
      subject,
      text,
      html,
    }
  );
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const contentType = String(request.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return sendJson({ ok: false, message: '请求格式不正确，请使用 application/json' }, 415);
  }

  if (!isSmtpConfigured(env)) {
    console.error('[mail] SMTP 未配置：请检查 Pages 项目的 SMTP_* 环境变量');
    return sendJson({ ok: false, message: '邮件服务未配置，请联系管理员' }, 500);
  }

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 16 * 1024) {
      return sendJson({ ok: false, message: '请求内容过大' }, 413);
    }
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return sendJson({ ok: false, message: '请求格式不正确' }, 400);
  }

  const email = String(body?.email || '').trim().toLowerCase();
  const purpose = String(body?.purpose || '').trim();

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return sendJson({ ok: false, message: '请输入有效的邮箱地址' }, 400);
  }
  if (purpose !== 'register' && purpose !== 'reset_password') {
    return sendJson({ ok: false, message: '不支持的验证码用途' }, 400);
  }

  const now = Date.now();
  cleanupRateLimits(now);

  const rateKey = `${purpose}:${email}`;
  const lastSent = lastSentByEmail.get(rateKey);
  if (lastSent && now - lastSent < COOLDOWN_MS) {
    const retryAfter = Math.ceil((COOLDOWN_MS - (now - lastSent)) / 1000);
    return sendJson(
      { ok: false, message: `发送过于频繁，请 ${retryAfter} 秒后再试`, retry_after: retryAfter },
      429,
      { 'Retry-After': String(retryAfter) }
    );
  }

  if (sendingByEmail.has(rateKey)) {
    return sendJson({ ok: false, message: '验证码正在发送中，请稍候' }, 429);
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!checkIpLimit(ip, now)) {
    return sendJson({ ok: false, message: '当前操作过于频繁，请稍后再试' }, 429);
  }

  sendingByEmail.add(rateKey);
  try {
    let generated;
    try {
      generated = await callSupabaseSendCode(env, email, purpose);
    } catch (err) {
      console.error('[auth] 生成验证码失败:', err.message);
      return sendJson({ ok: false, message: err.message || '生成验证码失败' }, 400);
    }

    try {
      await sendVerificationMail(env, {
        to: email,
        code: generated.code,
        purpose,
      });
    } catch (err) {
      console.error('[mail] 发送验证码邮件失败:', err.code || err.message);
      return sendJson({ ok: false, message: '验证码邮件发送失败，请稍后重试' }, 502);
    }

    lastSentByEmail.set(rateKey, Date.now());
    return sendJson({
      ok: true,
      expires_in: generated.expiresIn,
      message: '验证码已发送至您的邮箱，请查收（含垃圾邮件箱）',
    });
  } finally {
    sendingByEmail.delete(rateKey);
  }
}

export async function onRequest() {
  return sendJson({ ok: false, message: 'Method Not Allowed' }, 405, { Allow: 'POST' });
}
