'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { flushVisitStay, recordVisit, updateVisitStay } from '@/lib/visits';

/**
 * 前台访问统计上报组件：每次页面访问写入一条 visit_logs 记录，
 * 离开页面或隐藏标签页时补写停留时长，供后台首页访问量统计与访问详情使用。
 */
export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    let disposed = false;
    let visitId: string | null = null;
    const startedAt = Date.now();

    recordVisit(pathname || '/').then((id) => {
      if (!id) return;
      if (disposed) {
        // 页面/路由在定位请求完成前已离开，直接补写停留时长
        flushVisitStay(id, (Date.now() - startedAt) / 1000);
      } else {
        visitId = id;
      }
    });

    const flush = (keepalive: boolean) => {
      if (!visitId) return;
      const seconds = (Date.now() - startedAt) / 1000;
      if (keepalive) flushVisitStay(visitId, seconds);
      else void updateVisitStay(visitId, seconds);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush(true);
    };
    const handlePageHide = () => flush(true);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      disposed = true;
      flush(false);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [pathname]);

  return null;
}
