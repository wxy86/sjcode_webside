import { supabase } from '@/utils/supabase'

export interface MessageRow {
  id: string
  name: string
  organization: string
  phone: string
  email: string
  demand_type: string
  message: string
  status: 'new' | 'replied' | 'closed'
  reply_content: string | null
  replied_at: string | null
  created_at: string
  updated_at: string
}

export interface MessagePayload {
  name: string
  organization?: string
  phone: string
  email: string
  demand_type: string
  message: string
}

/** 查询留言列表（按创建时间倒序） */
export async function fetchMessages(params?: { status?: string }) {
  let query = supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: false })
  if (params?.status && params.status !== 'all') {
    query = query.eq('status', params.status)
  }
  const { data, error } = await query
  if (error) throw error
  return (data || []) as MessageRow[]
}

/** 按 id 查询单条留言 */
export async function fetchMessageById(id: string) {
  const { data, error } = await supabase.from('messages').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as MessageRow | null
}

/** 新增留言 */
export async function createMessage(payload: MessagePayload) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      name: payload.name.trim(),
      organization: (payload.organization || '').trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      demand_type: payload.demand_type,
      message: payload.message.trim()
    })
    .select('*')
    .single()
  if (error) throw error
  return data as MessageRow
}

/** 编辑留言 */
export async function updateMessage(id: string, payload: MessagePayload) {
  const { data, error } = await supabase
    .from('messages')
    .update({
      name: payload.name.trim(),
      organization: (payload.organization || '').trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      demand_type: payload.demand_type,
      message: payload.message.trim()
    })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data as MessageRow
}

/** 更新留言状态 */
export async function updateMessageStatus(id: string, status: MessageRow['status']) {
  const { data, error } = await supabase
    .from('messages')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data as MessageRow
}

/** 保存回复内容（同时把状态标记为已回复） */
export async function replyMessage(id: string, replyContent: string) {
  const { data, error } = await supabase
    .from('messages')
    .update({ reply_content: replyContent.trim(), replied_at: new Date().toISOString(), status: 'replied' })
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw error
  return data as MessageRow
}

/** 删除留言 */
export async function deleteMessage(id: string) {
  const { error } = await supabase.from('messages').delete().eq('id', id)
  if (error) throw error
}
