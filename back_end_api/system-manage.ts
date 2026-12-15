import request from '@/utils/http'
import { AppRouteRecord } from '@/types/router'
import { supabase } from '@/utils/supabase'
import type { AppUser, AppUserRole, AppUserStatus } from './auth'
import { toRouteRoles } from './auth'

export type { AppUserRole, AppUserStatus }

export interface AppUserPayload {
  nickname: string
  email: string
  password?: string
  role: AppUserRole
  status: AppUserStatus
  phone?: string
  gender?: string
  address?: string
  bio?: string
  avatar_url?: string
  real_name?: string
}

async function callRpc<T>(name: string, params: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, params)
  if (error) throw new Error(error.message || '请求失败，请稍后重试')
  return data as T
}

function formatDateTime(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function toUserListItem(user: AppUser): Api.SystemManage.UserListItem {
  return {
    id: user.id,
    avatar: user.avatar_url || '',
    status: user.status,
    userName: user.nickname,
    userGender: user.gender || '',
    nickName: user.nickname,
    realName: user.real_name || '',
    userPhone: user.phone || '',
    userEmail: user.email,
    userRoles: toRouteRoles(user.role),
    role: user.role,
    address: user.address || '',
    bio: user.bio || '',
    createBy: '系统',
    createTime: formatDateTime(user.created_at),
    updateBy: '',
    updateTime: formatDateTime(user.updated_at),
    lastLoginAt: formatDateTime(user.last_login_at)
  }
}

// 获取用户列表（Supabase RPC，operatorId 为当前登录管理员的用户 ID）
export async function fetchGetUserList(
  params: Api.SystemManage.UserSearchParams,
  operatorId: string = ''
): Promise<Api.SystemManage.UserList> {
  const result = await callRpc<{
    records: AppUser[]
    current: number
    size: number
    total: number
  }>('admin_list_users', {
    p_nickname: params.userName || '',
    p_email: params.userEmail || '',
    p_status: params.status || '',
    p_current: Number(params.current) || 1,
    p_size: Number(params.size) || 10,
    p_operator_id: operatorId
  })

  return {
    records: (result?.records || []).map(toUserListItem),
    current: result?.current || 1,
    size: result?.size || 10,
    total: Number(result?.total) || 0
  }
}

// 新增用户
export async function createUser(payload: AppUserPayload, operatorId: string) {
  const user = await callRpc<AppUser>('admin_create_user', {
    p_nickname: payload.nickname,
    p_email: payload.email,
    p_password: payload.password || '',
    p_role: payload.role,
    p_status: payload.status,
    p_phone: payload.phone || '',
    p_gender: payload.gender || '',
    p_address: payload.address || '',
    p_bio: payload.bio || '',
    p_avatar_url: payload.avatar_url || '',
    p_real_name: payload.real_name || '',
    p_operator_id: operatorId
  })
  return toUserListItem(user)
}

// 编辑用户
export async function updateUser(
  id: string,
  payload: AppUserPayload,
  operatorId: string
) {
  const user = await callRpc<AppUser>('admin_update_user', {
    p_id: id,
    p_nickname: payload.nickname,
    p_email: payload.email,
    p_role: payload.role,
    p_status: payload.status,
    p_phone: payload.phone || '',
    p_gender: payload.gender || '',
    p_address: payload.address || '',
    p_bio: payload.bio || '',
    p_avatar_url: payload.avatar_url || '',
    p_password: payload.password || null,
    p_real_name: payload.real_name || '',
    p_operator_id: operatorId
  })
  return toUserListItem(user)
}

// 删除用户
export async function deleteUser(id: string, operatorId: string) {
  return callRpc<{ ok: boolean }>('admin_delete_user', {
    p_id: id,
    p_operator_id: operatorId
  })
}

// 重置用户密码
export async function resetUserPassword(id: string, password: string, operatorId: string) {
  return callRpc<{ ok: boolean }>('admin_reset_password', {
    p_id: id,
    p_password: password,
    p_operator_id: operatorId
  })
}

// 获取角色列表（保留原有接口壳，供角色管理页使用）
export function fetchGetRoleList(params: Api.SystemManage.RoleSearchParams) {
  return request.get<Api.SystemManage.RoleList>({
    url: '/api/role/list',
    params
  })
}

// 获取菜单列表
export function fetchGetMenuList() {
  return request.get<AppRouteRecord[]>({
    url: '/api/v3/system/menus'
  })
}
