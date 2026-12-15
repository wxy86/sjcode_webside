import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const url = env.match(/VITE_SUPABASE_URL=(.*)/)[1].trim();
const key = env.match(/VITE_SUPABASE_ANON_KEY=(.*)/)[1].trim();
const supabase = createClient(url, key);

const src = fs.readFileSync('../Front end/lib/products.ts', 'utf8');
const m = src.match(/export const products\s*:\s*Product\[\]\s*=\s*(\[[\s\S]*?\n\]);/);
const products = new Function('return ' + m[1])();

const rows = products.map((p, i) => ({
  slug: p.slug,
  code: p.code,
  title: p.title,
  subtitle: '',
  category: '教育产品',
  description: p.description,
  intro: p.intro,
  image_url: p.image,
  tags: p.tags,
  highlights: p.highlights,
  modules: p.modules,
  scenarios: p.scenarios,
  content_html: '',
  sort_order: i + 1,
  is_published: true,
  published_at: p.date.replace('年','-').replace('月','-').replace('日','')
}));

const { data, error } = await supabase.from('products').upsert(rows, { onConflict: 'slug' }).select('id,slug,title');
if (error) { console.error(error); process.exit(1); }
console.log('inserted', data.length);
