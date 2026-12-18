import { supabase } from '@/utils/supabase'

export type AppUserRole = 'super' | 'admin' | 'user'
export type AppUserStatus = 'online' | 'offline' | 'abnormal' | 'banned'

export interface AppUser {
  id: string
  nickname: string
  real_name: string
  email: string
  role: AppUserRole
  status: AppUserStatus
  avatar_url: string
  phone: string
  gender: string
  address: string
  bio: string
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export interface UpdateProfilePayload {
  nickname: string
  real_name?: string
  phone?: string
  gender?: string
  address?: string
  bio?: string
  avatar_url?: string
  email?: string
}

/** 调用 Supabase RPC，统一把数据库错误转换为 Error */
export async function callAuthRpc<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(name, params)
  if (error) throw new Error(error.message || '请求失败，请稍后重试')
  return data as T
}

/** 数据库角色 → 后台路由角色码 */
export function toRouteRoles(role: AppUserRole): string[] {
  if (role === 'super') return ['R_SUPER']
  if (role === 'admin') return ['R_ADMIN']
  return ['R_USER']
}

/** 数据库用户 → 后台登录态用户信息 */
export function toUserInfo(user: AppUser): Api.Auth.UserInfo {
  return {
    userId: user.id,
    userName: user.nickname,
    nickName: user.nickname,
    realName: user.real_name || '',
    email: user.email,
    avatar: user.avatar_url || '',
    avatarUrl: user.avatar_url || '',
    phone: user.phone || '',
    gender: user.gender || '',
    address: user.address || '',
    bio: user.bio || '',
    role: user.role,
    status: user.status,
    roles: toRouteRoles(user.role),
    buttons: []
  }
}

/**
 * 登录（支持昵称或邮箱）
 * 后台登录由同源 Pages Function 调用数据库签发随机会话令牌，浏览器端不直接调用登录 RPC。
 */
export async function fetchLogin(params: Api.Auth.LoginParams): Promise<Api.Auth.LoginResponse> {
  let response: Response
  try {
    response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account: params.userName,
        password: params.password
      })
    })
  } catch {
    throw new Error('登录服务暂时不可用，请稍后重试')
  }

  let data: {
    token?: string
    refreshToken?: string
    expires_at?: string
    user?: AppUser
    message?: string
  } | null = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok || !data?.token || !data?.user?.id) {
    throw new Error(data?.message || '登录失败，请稍后重试')
  }

  return {
    token: data.token,
    refreshToken: data.refreshToken || data.token,
    user: toUserInfo(data.user)
  }
}

/**
 * 获取用户信息
 * 代理层会忽略前端传入的 p_user_id，强制使用当前会话对应的用户。
 */
export async function fetchGetUserInfo(userId: string): Promise<Api.Auth.UserInfo> {
  if (!userId) throw new Error('登录已失效，请重新登录')
  const user = await callAuthRpc<AppUser>('auth_get_profile', { p_user_id: userId })
  return toUserInfo(user)
}

/**
 * 退出登录（注销服务端会话并将无其他会话的账号置为离线）
 */
export async function fetchLogout(token: string): Promise<void> {
  if (!token) return
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { 'x-admin-session': token }
    })
  } catch {
    // 退出登录失败不阻塞本地清理
  }
}

/**
 * 修改个人资料
 */
export async function updateProfile(
  userId: string,
  payload: UpdateProfilePayload
): Promise<Api.Auth.UserInfo> {
  const user = await callAuthRpc<AppUser>('auth_update_profile', {
    p_user_id: userId,
    p_nickname: payload.nickname,
    p_real_name: payload.real_name ?? '',
    p_phone: payload.phone ?? '',
    p_gender: payload.gender ?? '',
    p_address: payload.address ?? '',
    p_bio: payload.bio ?? '',
    p_avatar_url: payload.avatar_url ?? '',
    p_email: payload.email ?? null
  })
  return toUserInfo(user)
}

/**
 * 修改密码
 */
export async function changePassword(
  userId: string,
  oldPassword: string,
  newPassword: string
): Promise<void> {
  await callAuthRpc('auth_change_password', {
    p_user_id: userId,
    p_old_password: oldPassword,
    p_new_password: newPassword
  })
}
