"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchNewsBySlug, fetchNewsList, formatNewsDate, type NewsItem } from "@/lib/news";

function NewsDetailContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  const [news, setNews] = useState<NewsItem | null>(null);
  const [related, setRelated] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const list = await fetchNewsList(20);
        if (!mounted) return;
        if (!slug) {
          // no slug: show the latest as default or mark notFound
          if (list.length > 0) {
            setNews(list[0]);
            setRelated(list.slice(1, 4));
          } else {
            setNotFound(true);
          }
          return;
        }
        const item = list.find((n) => n.slug === slug) || (await fetchNewsBySlug(slug));
        if (!mounted) return;
        if (!item) {
          setNotFound(true);
        } else {
          setNews(item);
          setRelated(list.filter((n) => n.slug !== item.slug).slice(0, 3));
        }
      } catch (e) {
        console.error("加载新闻失败:", e);
        if (mounted) setNotFound(true);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-64 w-full animate-pulse rounded-2xl bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
        </div>
      </div>
    );
  }

  if (notFound || !news) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <h1 className="mb-4 text-2xl font-bold">未找到该新闻</h1>
        <p className="mb-8 text-muted-foreground">该新闻可能已被删除或尚未发布。</p>
        <Button asChild>
          <Link href="/#news">返回首页新闻</Link>
        </Button>
      </div>
    );
  }

  const sections = Array.isArray(news.sections) ? news.sections : [];

  return (
    <div className="flex flex-col">
      <div className="border-b bg-muted/20">
        <div className="container mx-auto flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">
            首页
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/#news" className="transition-colors hover:text-primary">
            公司新闻
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="line-clamp-1 text-foreground">{news.title}</span>
        </div>
      </div>

      <article className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl">
            <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              <span>{formatNewsDate(news.published_at)}</span>
            </div>
            <h1 className="mb-6 text-3xl font-bold leading-snug tracking-tight text-balance md:text-4xl">
              {news.title}
            </h1>
            {news.summary && (
              <p className="mb-8 border-l-4 border-primary/60 pl-4 text-base leading-relaxed text-muted-foreground">
                {news.summary}
              </p>
            )}

            {news.image_url && (
              <div className="mb-10 overflow-hidden rounded-2xl border">
                <img
                  src={news.image_url}
                  alt={news.title}
                  className="h-64 w-full object-cover md:h-[360px]"
                />
              </div>
            )}

            <div className="space-y-8">
              {sections.map((section: any, index: number) => (
                <div key={index}>
                  {section.heading && (
                    <h2 className="mb-4 text-xl font-semibold tracking-tight">{section.heading}</h2>
                  )}
                  <div className="space-y-4">
                    {(section.paragraphs || []).map((paragraph: string, i: number) => (
                      <p key={i} className="text-base leading-8 text-muted-foreground">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-8">
              <Button variant="outline" asChild>
                <Link href="/#news">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  返回新闻列表
                </Link>
              </Button>
              <Button asChild>
                <Link href="/contact">
                  联系我们
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t bg-muted/20 py-16">
          <div className="container mx-auto px-4">
            <div className="mb-8">
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">
                News
              </p>
              <h2 className="text-2xl font-bold tracking-tight">更多新闻</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/news?slug=${encodeURIComponent(item.slug)}`}
                  className="group flex gap-4 rounded-xl border bg-background p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="h-24 w-32 shrink-0 overflow-hidden rounded-lg">
                    <img
                      src={item.image_url || "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80"}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="mb-2 line-clamp-2 font-semibold transition-colors group-hover:text-primary">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">{formatNewsDate(item.published_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default function NewsPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-20">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="h-4 w-40 animate-pulse rounded bg-muted" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-64 w-full animate-pulse rounded-2xl bg-muted" />
          </div>
        </div>
      }
    >
      <NewsDetailContent />
    </Suspense>
  );
}
