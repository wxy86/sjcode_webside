import { supabase } from './supabase';

export type MessageInsertPayload = {
  name: string;
  organization: string;
  phone: string;
  email: string;
  demand_type: string;
  message: string;
};

/** 提交咨询留言（匿名仅允许通过受限 RPC 插入，不可直接读写 messages 表） */
export async function submitMessage(payload: MessageInsertPayload) {
  const { data, error } = await supabase.rpc('submit_message', {
    p_name: payload.name.trim(),
    p_organization: payload.organization.trim(),
    p_phone: payload.phone.trim(),
    p_email: payload.email.trim(),
    p_demand_type: payload.demand_type,
    p_message: payload.message.trim(),
  });

  if (error) throw error;
  return { id: data as string };
}
