"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchNewsList, formatNewsDate, type NewsItem } from "@/lib/news";

export function NewsSection() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchNewsList(6)
      .then((data) => {
        if (mounted) setNews(data);
      })
      .catch((err) => {
        console.error("加载新闻失败:", err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section id="news" className="relative overflow-hidden bg-muted/30 py-20">
      <div className="pointer-events-none absolute -left-24 top-1/3 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
      <div className="container relative mx-auto px-4">
        <div className="mb-12 text-center">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">
            News
          </p>
          <h2 className="title-rule text-3xl font-bold tracking-tight">公司新闻</h2>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="h-44 w-full animate-pulse rounded-xl bg-muted" />
                <div className="px-2 pb-1 pt-5 space-y-3">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : news.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">暂无新闻</div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {news.map((item) => (
              <Link
                key={item.id}
                href={`/news?slug=${encodeURIComponent(item.slug)}`}
                className="group flex flex-col rounded-2xl border border-border/70 bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10"
              >
                <div className="relative h-44 w-full overflow-hidden rounded-xl">
                  <img
                    src={item.image_url || "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80"}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-slate-950/[0.45] px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                    {formatNewsDate(item.published_at)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-2 pb-1 pt-5">
                  <h3 className="line-clamp-2 text-lg font-semibold transition-colors group-hover:text-primary">
                    {item.title}
                  </h3>
                  <div className="mt-auto flex items-center justify-end pt-4">
                    <span className="inline-flex -translate-x-1 items-center text-sm font-medium text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
