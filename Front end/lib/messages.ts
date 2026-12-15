import { supabase } from './supabase';

export type MessageInsertPayload = {
  name: string;
  organization: string;
  phone: string;
  email: string;
  demand_type: string;
  message: string;
};

export async function submitMessage(payload: MessageInsertPayload) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      name: payload.name.trim(),
      organization: payload.organization.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      demand_type: payload.demand_type,
      message: payload.message.trim(),
    })
    .select('id')
    .single();

  if (error) throw error;
  return data;
}
