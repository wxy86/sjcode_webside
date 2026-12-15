'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import {
  Search,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  FileText,
  Download,
  Loader2,
  BookOpen,
  Inbox,
  LayoutGrid,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/auth/auth-provider';
import { fetchProducts, type Product } from '@/lib/products';
import {
  fetchPublishedHelpDocuments,
  formatFileSize,
  type HelpDocument,
} from '@/lib/help';

// ============ 数据结构 ============
interface SystemGroup {
  key: string;
  slug: string;
  name: string;
  code?: string;
  category?: string;
  docs: HelpDocument[];
}

interface TocItem {
  id: string;
  text: string;
  level: 1 | 2 | 3;
}

// ============ 工具函数 ============
const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** 清洗后台解析生成的 HTML，并按后台目录为标题生成锚点 */
function sanitizeHtml(
  raw: string,
  storedToc?: HelpDocument['toc']
): { html: string; toc: TocItem[] } {
  if (typeof window === 'undefined' || !raw) return { html: '', toc: [] };

  const doc = new DOMParser().parseFromString(
    `<div id="__help_root">${raw}</div>`,
    'text/html'
  );
  const root = doc.getElementById('__help_root');
  if (!root) return { html: '', toc: [] };

  root
    .querySelectorAll('script,style,iframe,object,embed,form,input,button,link,meta')
    .forEach((el) => el.remove());

  const elements: Element[] = [];
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  while (walker.nextNode()) elements.push(walker.currentNode as Element);

  const headings: TocItem[] = [];
  const usedIds = new Set<string>();
  for (const el of elements) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style') {
        el.removeAttribute(attr.name);
      } else if (
        (name === 'href' || name === 'src') &&
        /^\s*(javascript|data:text\/html)/i.test(attr.value)
      ) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === 'A') {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
    if (el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'H3') {
      const text = (el.textContent || '').trim();
      if (!text) continue;
      let id = el.getAttribute('id') || '';
      if (!id || usedIds.has(id)) {
        let seq = headings.length;
        while (usedIds.has(`help-sec-${seq}`)) seq += 1;
        id = `help-sec-${seq}`;
        el.setAttribute('id', id);
      }
      usedIds.add(id);
      headings.push({
        id,
        text,
        level: Number(el.tagName.slice(1)) as 1 | 2 | 3,
      });
    }
  }

  const byId = new Map(headings.map((item) => [item.id, item]));
  let toc: TocItem[];
  if (storedToc && storedToc.length) {
    // 后台自定义目录：按保存的顺序展示，并过滤掉已不存在的标题
    toc = storedToc
      .filter((item) => byId.has(item.id))
      .map((item) => {
        const heading = byId.get(item.id)!;
        return {
          id: item.id,
          text: (item.title || heading.text).trim(),
          level: heading.level,
        };
      });
  } else {
    // 兼容旧数据：自动使用 H2 / H3 生成目录
    toc = headings.filter((item) => item.level !== 1);
  }

  return { html: root.innerHTML, toc };
}

const formatDate = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
};

// ============ 主组件 ============
export default function HelpPage() {
  const { isAuthenticated, openAuth } = useAuth();
  const [authChecked, setAuthChecked] = React.useState(false);

  React.useEffect(() => {
    // 延迟一点再弹登录框，避免已登录用户刷新时（localStorage 会话尚未恢复）被误弹
    const timer = window.setTimeout(() => {
      if (!isAuthenticated && !authChecked) {
        openAuth('login');
        setAuthChecked(true);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, authChecked, openAuth]);

  const [products, setProducts] = React.useState<Product[]>([]);
  const [docs, setDocs] = React.useState<HelpDocument[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [docError, setDocError] = React.useState('');
  const [activeKey, setActiveKey] = React.useState('');
  const [activeDocId, setActiveDocId] = React.useState('');
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const [sidebarSearch, setSidebarSearch] = React.useState('');
  const [activeHeading, setActiveHeading] = React.useState('');
  const [reloadKey, setReloadKey] = React.useState(0);
  const navListRef = React.useRef<HTMLDivElement>(null);
  const tabListRef = React.useRef<HTMLDivElement>(null);
  const [tabOverflow, setTabOverflow] = React.useState({ left: 0, max: 0 });

  // 工单弹窗
  const [ticketOpen, setTicketOpen] = React.useState(false);
  const [ticketTitle, setTicketTitle] = React.useState('');
  const [ticketDesc, setTicketDesc] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    setDocError('');

    Promise.allSettled([fetchProducts(), fetchPublishedHelpDocuments()]).then(
      ([productResult, docResult]) => {
        if (!alive) return;

        if (productResult.status === 'fulfilled') {
          setProducts(productResult.value);
        } else {
          console.error('加载产品列表失败:', productResult.reason);
          setLoadError(
            productResult.reason?.message || '加载产品系统失败，请稍后重试'
          );
        }

        if (docResult.status === 'fulfilled') {
          setDocs(docResult.value);
        } else {
          console.error('加载帮助文档失败:', docResult.reason);
          setDocError(docResult.reason?.message || '帮助文档加载失败');
          setDocs([]);
        }

        setLoading(false);
      }
    );

    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // 合并「后台产品系统」与「帮助文档」，保证没有文档的产品也出现在目录里
  const systems = React.useMemo<SystemGroup[]>(() => {
    const map = new Map<string, SystemGroup>();

    const sortedProducts = [...products].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );

    for (const product of sortedProducts) {
      const key = product.slug || product.id;
      map.set(key, {
        key,
        slug: product.slug,
        name: product.title,
        code: product.code,
        category: product.category,
        docs: [],
      });
    }

    for (const doc of docs) {
      const key = doc.product_slug || doc.product_name;
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          key,
          slug: doc.product_slug,
          name: doc.product_name || '未命名产品',
          docs: [],
        });
      }
      map.get(key)!.docs.push(doc);
    }

    for (const group of Array.from(map.values())) {
      group.docs.sort(
        (a, b) =>
          (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
          a.title.localeCompare(b.title, 'zh')
      );
    }

    return Array.from(map.values());
  }, [products, docs]);

  // 保证当前产品有效
  React.useEffect(() => {
    if (!systems.length) {
      setActiveKey('');
      return;
    }
    setActiveKey((prev) => {
      if (systems.some((system) => system.key === prev)) return prev;
      // 默认优先选中「有文档」的产品，避免一进来就是空页面
      const withDocs = systems.find((system) => system.docs.length > 0);
      return (withDocs || systems[0]).key;
    });
  }, [systems]);

  const activeSystem =
    systems.find((system) => system.key === activeKey) || systems[0];

  // 默认展开当前产品
  React.useEffect(() => {
    if (!activeKey) return;
    setExpanded((prev) => (prev[activeKey] ? prev : { ...prev, [activeKey]: true }));
  }, [activeKey]);

  // 保证当前文档有效
  React.useEffect(() => {
    if (!activeSystem) {
      setActiveDocId('');
      return;
    }
    setActiveDocId((prev) =>
      activeSystem.docs.some((doc) => doc.id === prev)
        ? prev
        : activeSystem.docs[0]?.id || ''
    );
  }, [activeSystem]);

  // 选中产品或文档后，让左侧目录把当前产品滚动到顶部附近
  React.useEffect(() => {
    if (!activeKey) return;
    const container = navListRef.current;
    if (!container) return;

    const scrollActiveIntoView = () => {
      const el = container.querySelector<HTMLElement>(
        `[data-nav-key="${CSS.escape(activeKey)}"]`
      );
      if (!el) return;
      const delta =
        el.getBoundingClientRect().top - container.getBoundingClientRect().top - 4;
      if (Math.abs(delta) > 2) {
        container.scrollTop += delta;
      }
    };

    scrollActiveIntoView();
    // 展开目录有 0.18s 动画，等高度稳定后再校正一次
    const timer = window.setTimeout(scrollActiveIntoView, 260);
    return () => window.clearTimeout(timer);
  }, [activeKey, activeDocId]);

  // 顶部产品标签条同步滚动到当前产品
  React.useEffect(() => {
    if (!activeKey) return;
    const container = tabListRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(
      `[data-tab-key="${CSS.escape(activeKey)}"]`
    );
    if (!el) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (eRect.left < cRect.left) {
      container.scrollLeft += eRect.left - cRect.left - 12;
    } else if (eRect.right > cRect.right) {
      container.scrollLeft += eRect.right - cRect.right + 12;
    }
  }, [activeKey]);

  const syncTabOverflow = React.useCallback(() => {
    const el = tabListRef.current;
    if (!el) return;
    setTabOverflow({
      left: el.scrollLeft,
      max: Math.max(0, el.scrollWidth - el.clientWidth),
    });
  }, []);

  React.useEffect(() => {
    syncTabOverflow();
    window.addEventListener('resize', syncTabOverflow);
    return () => window.removeEventListener('resize', syncTabOverflow);
  }, [syncTabOverflow, systems]);

  const scrollTabs = (direction: -1 | 1) => {
    const el = tabListRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(240, el.clientWidth * 0.7),
      behavior: 'smooth',
    });
  };

  const searchTerm = sidebarSearch.trim().toLowerCase();

  const matchDoc = React.useCallback(
    (doc: HelpDocument) => {
      if (!searchTerm) return true;
      return [doc.title, doc.summary, stripHtml(doc.content_html)]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(searchTerm));
    },
    [searchTerm]
  );

  const activeDoc =
    activeSystem?.docs.find((doc) => doc.id === activeDocId) || null;

  const { html: articleHtml, toc } = React.useMemo(
    () =>
      activeDoc
        ? sanitizeHtml(activeDoc.content_html, activeDoc.toc)
        : { html: '', toc: [] },
    [activeDoc]
  );

  // 当前文档标题高亮
  React.useEffect(() => {
    setActiveHeading('');
    if (!articleHtml) return;
    const root = document.getElementById('help-article-root');
    if (!root) return;
    const headings = Array.from(
      root.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id]')
    );
    if (!headings.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );
        if (visible[0]) {
          setActiveHeading((visible[0].target as HTMLElement).id);
        }
      },
      { rootMargin: '-100px 0px -68% 0px', threshold: 0 }
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [articleHtml]);

  const selectSystem = (key: string) => {
    setActiveKey(key);
    setExpanded((prev) => ({ ...prev, [key]: true }));
    const system = systems.find((item) => item.key === key);
    if (system?.docs[0]) setActiveDocId(system.docs[0].id);
  };

  const toggleSystem = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectDoc = (system: SystemGroup, doc: HelpDocument) => {
    setActiveKey(system.key);
    setActiveDocId(doc.id);
    setExpanded((prev) => ({ ...prev, [system.key]: true }));
  };

  const scrollToSection = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // 工单提交
  const submitTicket = () => {
    if (!ticketTitle.trim()) {
      toast.error('请填写工单标题');
      return;
    }
    setTicketOpen(false);
    setTicketTitle('');
    setTicketDesc('');
    toast.success('工单已提交，我们会尽快与您联系');
  };

  const renderSystemDocs = (system: SystemGroup) => {
    const visible = system.docs.filter(matchDoc);
    if (system.docs.length === 0) {
      return (
        <p className="ml-6 mt-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground">
          暂无帮助文档
        </p>
      );
    }
    if (visible.length === 0) {
      return (
        <p className="ml-6 mt-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground">
          无匹配文档
        </p>
      );
    }
    return visible.map((doc) => {
      const isActiveDoc = activeDoc?.id === doc.id;
      return (
        <div key={doc.id} className="mt-0.5">
          <button
            onClick={() => selectDoc(system, doc)}
            className={cn(
              'flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-[13px] leading-5 transition-colors',
              isActiveDoc
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-foreground/75 hover:bg-muted/70 hover:text-foreground'
            )}
          >
            <FileText className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
            <span className="line-clamp-2">{doc.title}</span>
          </button>

          {/* 文档内标题分级：H1 ~ H3 快捷跳转 */}
          {isActiveDoc && toc.length > 0 && (
            <div className="mb-1.5 ml-[15px] border-l border-border/70 pl-2">
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(event) => scrollToSection(event, item.id)}
                  className={cn(
                    'block rounded px-2 py-1 text-xs leading-5 transition-colors',
                    item.level === 3 ? 'pl-4' : '',
                    activeHeading === item.id
                      ? 'bg-primary/10 font-medium text-primary'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  )}
                >
                  {item.text}
                </a>
              ))}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Toaster position="top-center" />

      {/* ========== 顶部标题区 ========== */}
      <section className="relative h-[33vh] min-h-[260px] flex items-center overflow-hidden">
        <div
          className="absolute inset-0 z-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/jiaoshi.jpg')" }}
        />
        <div className="absolute inset-0 z-0 bg-black/[0.35]" />
        <div className="absolute inset-x-0 bottom-0 h-32 z-0 bg-gradient-to-t from-black/50 to-transparent" />

        <div className="relative z-10 w-full container mx-auto px-4 text-center">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90 backdrop-blur-sm">
            Help Center
          </p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white drop-shadow-lg">
            帮助中心
          </h1>
          <p className="mt-3 text-white/[0.85] drop-shadow">
            按产品查找使用说明、操作手册与最佳实践
          </p>
        </div>
      </section>

      {/* ========== 产品选择标签条（后台全部产品） ========== */}
      {systems.length > 0 && (
        <section className="border-b border-border/60 bg-gradient-to-r from-muted/50 via-background to-muted/50">
          <div className="container mx-auto px-4">
            <div className="flex items-center gap-3 py-3">
              <span className="hidden items-center gap-1.5 whitespace-nowrap border-r border-border/70 pr-3 text-xs font-medium text-muted-foreground lg:inline-flex">
                <LayoutGrid className="h-3.5 w-3.5 text-primary" />
                产品系统
              </span>
              <div
                ref={tabListRef}
                onScroll={syncTabOverflow}
                className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1"
              >
                {systems.map((system) => {
                  const isActive = activeSystem?.key === system.key;
                  return (
                    <button
                      key={system.key}
                      data-tab-key={system.key}
                      onClick={() => selectSystem(system.key)}
                      className={cn(
                        'group inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-medium shadow-sm transition-all duration-200',
                        isActive
                          ? 'border-transparent bg-gradient-to-r from-primary to-sky-500 text-primary-foreground shadow-md shadow-primary/25'
                          : 'border-border/70 bg-background text-foreground/75 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/[0.06] hover:text-primary hover:shadow-md'
                      )}
                    >
                      {system.name}
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[10px] leading-none transition-colors',
                          isActive
                            ? 'bg-white/25 text-primary-foreground'
                            : system.docs.length > 0
                              ? 'bg-primary/10 text-primary'
                              : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {system.docs.length > 0 ? `${system.docs.length} 篇` : '暂无'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {tabOverflow.max > 8 && (
                <div className="hidden flex-shrink-0 items-center gap-1 md:flex">
                  <button
                    type="button"
                    aria-label="向左滚动产品"
                    onClick={() => scrollTabs(-1)}
                    disabled={tabOverflow.left <= 2}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background text-muted-foreground shadow-sm transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="向右滚动产品"
                    onClick={() => scrollTabs(1)}
                    disabled={tabOverflow.left >= tabOverflow.max - 2}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background text-muted-foreground shadow-sm transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ========== 主内容区 ========== */}
      <section className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-4 items-start">
          {/* ---------- 左侧分级快捷目录 ---------- */}
          <aside className="md:col-span-1 md:sticky md:top-[88px] bg-background rounded-xl border border-border/70 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
              <BookOpen className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">快捷目录</h3>
            </div>

            <div className="p-3">
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="搜索产品 / 文档"
                  className="pl-9 h-9 text-sm bg-background"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                />
              </div>

              <div
                ref={navListRef}
                className="max-h-[calc(100vh-300px)] min-h-[240px] overflow-y-auto pr-1 md:max-h-[calc(100vh-230px)]"
              >
                <p className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  产品系统
                </p>

                {loading && (
                  <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    正在加载…
                  </div>
                )}

                {!loading && loadError && (
                  <div className="px-2 py-8 text-center text-sm text-muted-foreground">
                    <p>{loadError}</p>
                    <button
                      onClick={() => setReloadKey((key) => key + 1)}
                      className="mt-2 text-primary hover:underline"
                    >
                      重新加载
                    </button>
                  </div>
                )}

                {!loading &&
                  !loadError &&
                  systems.map((system) => {
                    const isActiveSystem = activeSystem?.key === system.key;
                    const isOpen = searchTerm ? true : !!expanded[system.key];

                    return (
                      <div key={system.key} className="mt-0.5">
                        <button
                          data-nav-key={system.key}
                          onClick={() => {
                            if (isActiveSystem) {
                              toggleSystem(system.key);
                            } else {
                              selectSystem(system.key);
                            }
                          }}
                          className={cn(
                            'flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-left text-[13px] font-medium transition-colors',
                            isActiveSystem
                              ? 'bg-muted/70 text-foreground'
                              : 'text-foreground/80 hover:bg-muted/60'
                          )}
                        >
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
                          )}
                          <span className="flex-1 line-clamp-2">{system.name}</span>
                          {system.docs.length > 0 ? (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] leading-none text-muted-foreground">
                              {system.docs.length}
                            </span>
                          ) : (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] leading-none text-muted-foreground/70">
                              0
                            </span>
                          )}
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18 }}
                              className="ml-[15px] overflow-hidden border-l border-border/70 pl-2"
                            >
                              {renderSystemDocs(system)}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}

                {!loading && !loadError && systems.length === 0 && (
                  <div className="px-3 py-6 text-center text-sm leading-6 text-muted-foreground">
                    帮助文档正在整理中
                    <br />
                    请稍后再来查看
                  </div>
                )}
              </div>

              <div className="mt-3 rounded-lg border border-border/70 bg-muted/30 p-3">
                <p className="text-sm font-semibold text-foreground">没有找到答案？</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  直接联系我们的客服，会有人工协助您解决问题。
                </p>
                <button
                  onClick={() => setTicketOpen(true)}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-foreground hover:underline"
                >
                  联系客服
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>

          {/* ---------- 右侧帮助详情 ---------- */}
          <div
            className="md:col-span-1 bg-background rounded-xl border border-border/70 min-h-[calc(100vh-260px)]"
            style={{ overflow: 'clip' }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDoc?.id || activeSystem?.key || 'empty'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* 顶部栏 */}
                <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border/60">
                  <nav className="flex items-center gap-1.5 text-sm text-muted-foreground overflow-hidden">
                    <span className="whitespace-nowrap">帮助中心</span>
                    <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="whitespace-nowrap truncate">
                      {activeSystem?.name || '暂无产品'}
                    </span>
                    {activeDoc && (
                      <>
                        <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="text-foreground font-medium truncate">
                          {activeDoc.title}
                        </span>
                      </>
                    )}
                  </nav>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 text-xs"
                    onClick={() => setTicketOpen(true)}
                  >
                    提交工单
                  </Button>
                </div>

                {docError && !loading && (
                  <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-xs text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400">
                    {docError}
                  </div>
                )}

                {loading ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-32 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="text-sm">正在加载帮助文档…</span>
                  </div>
                ) : loadError ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-32 text-muted-foreground">
                    <p className="text-sm">{loadError}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setReloadKey((key) => key + 1)}
                    >
                      重新加载
                    </Button>
                  </div>
                ) : activeDoc ? (
                  <>
                    <div className="px-6 pt-6 pb-4">
                      <h1 className="text-3xl font-bold tracking-tight text-foreground">
                        {activeDoc.title}
                      </h1>
                      {activeDoc.summary && (
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {activeDoc.summary}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>{activeSystem?.name}</span>
                        {activeDoc.updated_at && (
                          <span>更新于 {formatDate(activeDoc.updated_at)}</span>
                        )}
                        {activeDoc.file_name && (
                          <span>
                            {activeDoc.file_name}
                            {activeDoc.file_size
                              ? ` · ${formatFileSize(activeDoc.file_size)}`
                              : ''}
                          </span>
                        )}
                        {activeDoc.file_url && (
                          <a
                            href={activeDoc.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" />
                            下载 PDF
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-10">
                      <div
                        id="help-article-root"
                        className="help-article max-w-none"
                        dangerouslySetInnerHTML={{ __html: articleHtml }}
                      />
                    </div>
                  </>
                ) : activeSystem ? (
                  <div className="flex flex-col items-center justify-center gap-3 px-6 py-28 text-center text-muted-foreground">
                    <Inbox className="h-10 w-10" />
                    <p className="text-base font-medium text-foreground/80">
                      {activeSystem.name}
                    </p>
                    <p className="text-sm">
                      该产品系统暂无帮助文档，管理员上传后会在这里展示
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => setTicketOpen(true)}
                    >
                      联系客服
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 py-32 text-muted-foreground">
                    <FileText className="h-8 w-8" />
                    <p className="text-sm">暂无帮助文档</p>
                    <p className="text-xs">管理员上传 PDF 后会自动生成帮助内容</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ========== 提交工单弹窗 ========== */}
      <Dialog open={ticketOpen} onOpenChange={setTicketOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>提交工单</DialogTitle>
            <DialogDescription>
              请描述您遇到的问题，客服会尽快与您联系。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              placeholder="工单标题（必填）"
              value={ticketTitle}
              onChange={(e) => setTicketTitle(e.target.value)}
            />
            <Textarea
              placeholder="问题描述、所在产品与联系方式"
              rows={4}
              value={ticketDesc}
              onChange={(e) => setTicketDesc(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTicketOpen(false)}>
              取消
            </Button>
            <Button onClick={submitTicket}>提交</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
