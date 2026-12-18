/**
 * 通过 SMTP 发送验证码邮件（163 邮箱等）。
 * 所有配置来自环境变量，不要在代码中硬编码邮箱授权码。
 */
const nodemailer = require('nodemailer');

const DEFAULT_FROM_NAME = '世纪源创';

function getSmtpConfig() {
  const port = Number(process.env.SMTP_PORT || 465);
  const secureRaw = String(process.env.SMTP_SECURE ?? 'true').toLowerCase();
  return {
    host: process.env.SMTP_HOST || '',
    port,
    secure: secureRaw !== 'false' && port !== 587 && port !== 25,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    fromName: process.env.SMTP_FROM_NAME || DEFAULT_FROM_NAME,
  };
}

function isSmtpConfigured() {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

let cachedTransporter = null;
let cachedKey = '';

function getTransporter() {
  const cfg = getSmtpConfig();
  const key = [cfg.host, cfg.port, cfg.secure, cfg.user, cfg.pass].join('|');
  if (cachedTransporter && cachedKey === key) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
    tls: {
      servername: cfg.host,
      rejectUnauthorized: true,
    },
  });
  cachedKey = key;
  return cachedTransporter;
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

async function sendVerificationMail({ to, code, purpose }) {
  if (!isSmtpConfigured()) {
    throw new Error('SMTP_NOT_CONFIGURED');
  }

  const cfg = getSmtpConfig();
  const { subject, text, html } = buildVerificationEmail({ code, purpose });
  const transporter = getTransporter();

  const info = await transporter.sendMail({
    from: { name: cfg.fromName, address: cfg.user },
    to,
    subject,
    text,
    html,
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
  };
}

module.exports = {
  getSmtpConfig,
  isSmtpConfigured,
  sendVerificationMail,
};
