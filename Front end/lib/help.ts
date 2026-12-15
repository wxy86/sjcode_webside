import { supabase } from './supabase';

export interface HelpTocItem {
  id: string;
  title: string;
  page?: number;
  level: 1 | 2 | 3;
}

export interface HelpDocument {
  id: string;
  product_slug: string;
  product_name: string;
  title: string;
  summary: string;
  file_name: string;
  file_size: number;
  file_url: string;
  content_html: string;
  toc?: HelpTocItem[];
  page_count?: number;
  sort_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

/** 读取前台展示中的帮助文档 */
export async function fetchPublishedHelpDocuments(): Promise<HelpDocument[]> {
  const { data, error } = await supabase
    .from('help_documents')
    .select('*')
    .eq('is_published', true)
    .order('product_name', { ascending: true })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as HelpDocument[];
}

/** 格式化文件大小 */
export function formatFileSize(size: number): string {
  if (!size) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}
