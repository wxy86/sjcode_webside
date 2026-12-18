import { supabase } from './supabase';

export type AuthUserRole = 'super' | 'admin' | 'user';
export type AuthUserStatus = 'online' | 'offline' | 'abnormal' | 'banned';
export type VerificationPurpose = 'register' | 'reset_password';

export interface AuthUser {
  id: string;
  nickname: string;
  real_name: string;
  email: string;
  role: AuthUserRole;
  status: AuthUserStatus;
  avatar_url: string;
  phone: string;
  gender: string;
  address: string;
  bio: string;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SendCodeResult {
  ok: boolean;
  expires_in?: number;
  message?: string;
}

async function callRpc<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw new Error(error.message || '请求失败，请稍后重试');
  return data as T;
}

/** 发送邮箱验证码（注册 / 找回密码）：由服务端通过 SMTP 发信，验证码不返回前端 */
export async function sendVerificationCode(
  email: string,
  purpose: VerificationPurpose
): Promise<SendCodeResult> {
  const response = await fetch('/api/auth/send-verification-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, purpose }),
  });

  let data: (SendCodeResult & { message?: string }) | null = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.ok) {
    throw new Error(data?.message || '发送验证码失败，请稍后重试');
  }
  return data;
}

/** 校验找回密码验证码（不消费验证码） */
export function verifyResetCode(email: string, code: string) {
  return callRpc<{ ok: boolean }>('auth_verify_code', {
    p_email: email,
    p_purpose: 'reset_password',
    p_code: code,
  });
}

/** 注册账号（注册成功后自动建立登录会话） */
export async function registerAccount(payload: {
  nickname: string;
  email: string;
  password: string;
  code: string;
}): Promise<{ user: AuthUser; token: string }> {
  const user = await callRpc<AuthUser>('auth_register', {
    p_nickname: payload.nickname,
    p_email: payload.email,
    p_password: payload.password,
    p_code: payload.code,
  });
  const session = await loginAccount(payload.email, payload.password);
  return { user: session.user || user, token: session.token };
}

/** 登录（支持昵称或邮箱），返回用户信息与随机会话令牌 */
export async function loginAccount(
  account: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  const session = await callRpc<{ user: AuthUser; token: string }>('auth_login_session', {
    p_account: account,
    p_password: password,
  });
  if (!session?.user?.id || !session?.token) {
    throw new Error('登录失败，请稍后重试');
  }
  return { user: session.user, token: session.token };
}

/** 通过会话令牌获取用户资料 */
export function getProfile(token: string) {
  return callRpc<AuthUser>('auth_get_profile_session', { p_token: token });
}

/** 通过会话令牌退出登录 */
export function logoutAccount(token: string) {
  return callRpc<{ ok: boolean }>('auth_logout_session', { p_token: token });
}

/** 重置密码（忘记密码） */
export function resetPassword(email: string, code: string, password: string) {
  return callRpc<{ ok: boolean }>('auth_reset_password', {
    p_email: email,
    p_code: code,
    p_password: password,
  });
}
