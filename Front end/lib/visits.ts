import { supabase } from './supabase';

export type VisitLocation = {
  ip: string;
  region: string;
};

let locationPromise: Promise<VisitLocation> | null = null;

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** 解析当前访客 IP 与地区（优先中文接口，失败时回退英文接口，最后回退“未知”） */
export async function resolveVisitLocation(): Promise<VisitLocation> {
  if (locationPromise) return locationPromise;

  locationPromise = (async () => {
    try {
      const data = await fetchJsonWithTimeout('https://api.vore.top/api/IPdata');
      const ip = data?.ipinfo?.text;
      if (data?.code === 200 && typeof ip === 'string' && ip) {
        const parts = [data?.ipdata?.info1, data?.ipdata?.info2, data?.ipdata?.info3]
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim());
        // 避免“北京市 北京市”这类省市重复
        const uniqueParts = parts.filter((item, index) => parts.indexOf(item) === index);
        return {
          ip,
          region: uniqueParts.length > 0 ? uniqueParts.join(' ') : '未知',
        };
      }
    } catch {
      // 忽略，继续尝试备用接口
    }

    try {
      const data = await fetchJsonWithTimeout('https://ipwho.is/');
      if (data?.success && typeof data?.ip === 'string' && data.ip) {
        const parts = [data.country, data.region, data.city].filter(
          (item): item is string => typeof item === 'string' && item.trim().length > 0
        );
        return {
          ip: data.ip,
          region: parts.length > 0 ? parts.join(' ') : '未知',
        };
      }
    } catch {
      // 忽略，走未知兜底
    }

    return { ip: '未知', region: '未知' };
  })();

  return locationPromise;
}

/** 读取当前已登录注册用户的昵称（未登录返回空字符串） */
export function getCurrentVisitorNickname(): string {
  if (typeof window === 'undefined') return '';
  try {
    const stored = window.localStorage.getItem('auth_user');
    if (!stored) return '';
    const user = JSON.parse(stored);
    if (!user || typeof user !== 'object' || !user.id) return '';
    const nickname =
      (typeof user.nickname === 'string' && user.nickname.trim()) ||
      (typeof user.real_name === 'string' && user.real_name.trim()) ||
      (typeof user.email === 'string' && user.email.trim()) ||
      '';
    return nickname.slice(0, 100);
  } catch {
    return '';
  }
}

/** 记录一次页面访问，返回访问记录 id */
export async function recordVisit(path: string): Promise<string | null> {
  try {
    const location = await resolveVisitLocation();
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 400) : '';
    const { data, error } = await supabase.rpc('record_visit', {
      p_visit_ip: location.ip,
      p_visit_region: location.region,
      p_visitor_nickname: getCurrentVisitorNickname(),
      p_visit_path: path || '/',
      p_user_agent: userAgent,
    });
    if (error) throw error;
    return (data as string) || null;
  } catch (error) {
    console.warn('记录访问失败:', error);
    return null;
  }
}

function clampSeconds(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  return Math.min(86400, Math.round(seconds));
}

/** 更新访问停留时长（路由切换 / 页面隐藏时调用） */
export async function updateVisitStay(id: string, seconds: number): Promise<void> {
  try {
    const { error } = await supabase.rpc('update_visit_stay', {
      p_id: id,
      p_seconds: clampSeconds(seconds),
    });
    if (error) throw error;
  } catch (error) {
    console.warn('更新访问停留时长失败:', error);
  }
}

/** 页面卸载时以 keepalive 方式补写停留时长，避免请求被浏览器取消 */
export function flushVisitStay(id: string, seconds: number): void {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return;
  try {
    fetch(`${url}/rest/v1/rpc/update_visit_stay`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_id: id, p_seconds: clampSeconds(seconds) }),
    }).catch(() => {});
  } catch {
    // 忽略卸载阶段的上报异常
  }
}
