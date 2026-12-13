'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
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
import { Search, ChevronRight, FileText, Download, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/auth/auth-provider';
import {
  fetchPublishedHelpDocuments,
  formatFileSize,
  type HelpDocument,
} from '@/lib/help';

// ============ 数据结构 ============
interface ProductGroup {
  key: string;
  name: string;
  slug: string;
  docs: HelpDocument[];
}

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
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

/** 清洗后台解析生成的 HTML，并生成目录锚点 */
function sanitizeHtml(raw: string): { html: string; toc: TocItem[] } {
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

  const toc: TocItem[] = [];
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
    if (el.tagName === 'H2' || el.tagName === 'H3') {
      const text = (el.textContent || '').trim();
      if (!text) continue;
      const id = `help-sec-${toc.length}`;
      el.setAttribute('id', id);
      toc.push({ id, text, level: el.tagName === 'H2' ? 2 : 3 });
    }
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
    if (!isAuthenticated && !authChecked) {
      openAuth('login');
      setAuthChecked(true);
    }
  }, [isAuthenticated, authChecked, openAuth]);

  const [docs, setDocs] = React.useState<HelpDocument[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState('');
  const [activeGroupKey, setActiveGroupKey] = React.useState('');
  const [activeDocId, setActiveDocId] = React.useState('');
  const [sidebarSearch, setSidebarSearch] = React.useState('');
  const [reloadKey, setReloadKey] = React.useState(0);

  // 工单弹窗
  const [ticketOpen, setTicketOpen] = React.useState(false);
  const [ticketTitle, setTicketTitle] = React.useState('');
  const [ticketDesc, setTicketDesc] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    fetchPublishedHelpDocuments()
      .then((data) => {
        if (!alive) return;
        setDocs(data);
        setLoading(false);
      })
      .catch((error) => {
        if (!alive) return;
        console.error('加载帮助文档失败:', error);
        setLoadError(error?.message || '加载帮助文档失败，请稍后重试');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // 按产品分组
  const groups = React.useMemo<ProductGroup[]>(() => {
    const map = new Map<string, ProductGroup>();
    for (const doc of docs) {
      const key = doc.product_slug || doc.product_name;
      if (!map.has(key)) {
        map.set(key, { key, name: doc.product_name, slug: doc.product_slug, docs: [] });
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
  }, [docs]);

  // 保证当前产品有效
  React.useEffect(() => {
    if (!groups.length) {
      setActiveGroupKey('');
      return;
    }
    setActiveGroupKey((prev) =>
      groups.some((group) => group.key === prev) ? prev : groups[0].key
    );
  }, [groups]);

  const activeGroup =
    groups.find((group) => group.key === activeGroupKey) || groups[0];

  // 保证当前文档有效
  React.useEffect(() => {
    if (!activeGroup) {
      setActiveDocId('');
      return;
    }
    setActiveDocId((prev) =>
      activeGroup.docs.some((doc) => doc.id === prev)
        ? prev
        : activeGroup.docs[0]?.id || ''
    );
  }, [activeGroup]);

  const searchTerm = sidebarSearch.trim().toLowerCase();

  const visibleDocs = React.useMemo(() => {
    if (!activeGroup) return [];
    if (!searchTerm) return activeGroup.docs;
    return activeGroup.docs.filter((doc) =>
      [doc.title, doc.summary, stripHtml(doc.content_html)]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(searchTerm))
    );
  }, [activeGroup, searchTerm]);

  const activeDoc =
    visibleDocs.find((doc) => doc.id === activeDocId) ||
    visibleDocs[0] ||
    null;

  const { html: articleHtml, toc } = React.useMemo(
    () => (activeDoc ? sanitizeHtml(activeDoc.content_html) : { html: '', toc: [] }),
    [activeDoc]
  );

  const handleProductChange = (key: string) => {
    setActiveGroupKey(key);
    setSidebarSearch('');
    const group = groups.find((item) => item.key === key);
    if (group?.docs[0]) setActiveDocId(group.docs[0].id);
  };

  const handleSelectDoc = (doc: HelpDocument) => {
    setActiveDocId(doc.id);
  };

  const scrollToSection = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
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

      {/* ========== 产品选择标签条 ========== */}
      {groups.length > 0 && (
        <section className="bg-background border-b border-border/60">
          <div className="container mx-auto px-4">
            <div className="flex items-center gap-1 overflow-x-auto py-3">
              {groups.map((group) => (
                <button
                  key={group.key}
                  onClick={() => handleProductChange(group.key)}
                  className={cn(
                    'px-3.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition-all duration-300 flex-shrink-0',
                    activeGroup?.key === group.key
                      ? 'bg-gradient-to-r from-primary to-sky-500 text-primary-foreground shadow-sm shadow-primary/25'
                      : 'text-foreground/70 hover:text-primary hover:bg-primary/10'
                  )}
                >
                  {group.name}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========== 主内容区 ========== */}
      <section className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 items-start">
          {/* ---------- 左侧文档目录 ---------- */}
          <aside className="md:col-span-1 bg-background rounded-xl border border-border/70 overflow-hidden">
            <div className="p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">文档目录</h3>

              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="搜索文档"
                  className="pl-9 h-9 text-sm bg-background"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                />
              </div>

              <ScrollArea className="h-[calc(100vh-400px)] min-h-[280px]">
                <div className="space-y-1 pr-1">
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
                    visibleDocs.map((doc) => (
                      <button
                        key={doc.id}
                        onClick={() => handleSelectDoc(doc)}
                        className={cn(
                          'w-full text-left px-3 py-2.5 rounded-lg transition-colors',
                          activeDoc?.id === doc.id
                            ? 'bg-primary/10 border border-primary/[0.15]'
                            : 'hover:bg-muted/60'
                        )}
                      >
                        <span
                          className={cn(
                            'flex items-start gap-2 text-[13px] leading-5',
                            activeDoc?.id === doc.id
                              ? 'text-primary font-medium'
                              : 'text-foreground/80'
                          )}
                        >
                          <FileText className="h-4 w-4 mt-0.5 flex-shrink-0" />
                          <span className="line-clamp-2">{doc.title}</span>
                        </span>
                        {doc.summary && (
                          <span className="mt-1 block pl-6 text-xs leading-5 text-muted-foreground line-clamp-2">
                            {doc.summary}
                          </span>
                        )}
                      </button>
                    ))}

                  {!loading && !loadError && activeGroup && visibleDocs.length === 0 && (
                    <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                      {searchTerm ? '未找到匹配的文档' : '该产品暂无帮助文档'}
                    </div>
                  )}

                  {!loading && !loadError && !activeGroup && (
                    <div className="px-3 py-6 text-center text-sm leading-6 text-muted-foreground">
                      帮助文档正在整理中
                      <br />
                      请稍后再来查看
                    </div>
                  )}
                </div>
              </ScrollArea>

              <div className="mt-4 rounded-lg border border-border/70 bg-muted/30 p-4">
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
          <div className="md:col-span-1 bg-background rounded-xl border border-border/70 overflow-hidden min-h-[calc(100vh-260px)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDoc?.id || activeGroup?.key || 'empty'}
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
                    <span className="whitespace-nowrap">
                      {activeGroup?.name || '暂无文档'}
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

                {loading ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-32 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="text-sm">正在加载帮助文档…</span>
                  </div>
                ) : loadError ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-32 text-muted-foreground">
                    <p className="text-sm">{loadError}</p>
                    <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                      重新加载
                    </Button>
                  </div>
                ) : activeDoc ? (
                  <>
                    <div className="px-6 pt-6 pb-4">
                      <h1 className="text-3xl font-bold tracking-tight text-foreground">
                        {activeDoc.title}
                      </h1>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>{activeGroup?.name}</span>
                        {activeDoc.updated_at && (
                          <span>更新于 {formatDate(activeDoc.updated_at)}</span>
                        )}
                        {activeDoc.file_name && (
                          <span>
                            {activeDoc.file_name}
                            {activeDoc.file_size ? ` · ${formatFileSize(activeDoc.file_size)}` : ''}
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
                      <div className="rounded-xl border border-border/70 bg-muted/20 p-6">
                        {toc.length >= 2 && (
                          <div className="mb-6 rounded-lg border border-border/70 bg-background p-4">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              本页目录
                            </p>
                            <ul className="space-y-1.5">
                              {toc.map((item) => (
                                <li key={item.id} className={item.level === 3 ? 'pl-4' : ''}>
                                  <a
                                    href={`#${item.id}`}
                                    onClick={(event) => scrollToSection(event, item.id)}
                                    className="text-sm text-foreground/80 hover:text-primary"
                                  >
                                    {item.text}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div
                          className="help-article max-w-none"
                          dangerouslySetInnerHTML={{ __html: articleHtml }}
                        />
                      </div>
                    </div>
                  </>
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
