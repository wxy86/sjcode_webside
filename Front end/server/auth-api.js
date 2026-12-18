/**
 * 前台认证相关 API（由 static-server.js 托管）：
 * POST /api/auth/send-verification-code
 * 服务端生成验证码并通过 SMTP 发信，验证码不会返回给浏览器。
 */
const { isSmtpConfigured, sendVerificationMail } = require('./mailer');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_MS = 60 * 1000;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_PER_WINDOW = 20;

const lastSentByEmail = new Map();
const sendingByEmail = new Set();
const ipRequests = new Map();

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('请求内容过大'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (size === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('请求格式不正确'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => reject(err));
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

async function callSupabaseSendCode(email, purpose) {
  const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!baseUrl || !anonKey) {
    throw new Error('服务端未配置 Supabase 环境变量');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch(`${baseUrl}/rest/v1/rpc/auth_send_verification_code`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_email: email,
        p_purpose: purpose,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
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

async function handleSendVerificationCode(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, message: 'Method Not Allowed' }, { Allow: 'POST' });
  }

  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return sendJson(res, 415, { ok: false, message: '请求格式不正确，请使用 application/json' });
  }

  if (!isSmtpConfigured()) {
    console.error('[mail] SMTP 未配置：请检查 Front end/.env.local 中的 SMTP_* 变量');
    return sendJson(res, 500, { ok: false, message: '邮件服务未配置，请联系管理员' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, message: err.message || '请求格式不正确' });
  }

  const email = String(body?.email || '').trim().toLowerCase();
  const purpose = String(body?.purpose || '').trim();

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return sendJson(res, 400, { ok: false, message: '请输入有效的邮箱地址' });
  }
  if (purpose !== 'register' && purpose !== 'reset_password') {
    return sendJson(res, 400, { ok: false, message: '不支持的验证码用途' });
  }

  const now = Date.now();
  cleanupRateLimits(now);

  const rateKey = `${purpose}:${email}`;
  const lastSent = lastSentByEmail.get(rateKey);
  if (lastSent && now - lastSent < COOLDOWN_MS) {
    const retryAfter = Math.ceil((COOLDOWN_MS - (now - lastSent)) / 1000);
    return sendJson(
      res,
      429,
      { ok: false, message: `发送过于频繁，请 ${retryAfter} 秒后再试`, retry_after: retryAfter },
      { 'Retry-After': String(retryAfter) }
    );
  }

  if (sendingByEmail.has(rateKey)) {
    return sendJson(res, 429, { ok: false, message: '验证码正在发送中，请稍候' });
  }

  const ip = req.socket?.remoteAddress || 'unknown';
  if (!checkIpLimit(ip, now)) {
    return sendJson(res, 429, { ok: false, message: '当前操作过于频繁，请稍后再试' });
  }

  sendingByEmail.add(rateKey);
  try {
    let generated;
    try {
      generated = await callSupabaseSendCode(email, purpose);
    } catch (err) {
      console.error('[auth] 生成验证码失败:', err.message);
      return sendJson(res, 400, { ok: false, message: err.message || '生成验证码失败' });
    }

    try {
      await sendVerificationMail({
        to: email,
        code: generated.code,
        purpose,
      });
    } catch (err) {
      console.error('[mail] 发送验证码邮件失败:', err.code || err.message);
      return sendJson(res, 502, { ok: false, message: '验证码邮件发送失败，请稍后重试' });
    }

    lastSentByEmail.set(rateKey, Date.now());
    return sendJson(res, 200, {
      ok: true,
      expires_in: generated.expiresIn,
      message: '验证码已发送至您的邮箱，请查收（含垃圾邮件箱）',
    });
  } finally {
    sendingByEmail.delete(rateKey);
  }
}

/**
 * 返回 true 表示已处理（包括 404 的 /api 请求），false 则继续走静态文件服务。
 */
async function handleAuthApi(req, res, pathname) {
  if (pathname === '/api/auth/send-verification-code') {
    await handleSendVerificationCode(req, res);
    return true;
  }
  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { ok: false, message: 'API Not Found' });
    return true;
  }
  return false;
}

module.exports = { handleAuthApi };
