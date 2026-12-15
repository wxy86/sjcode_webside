'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CTASection } from '@/components/ui/cta-section';
import { fetchProductBySlug, fetchProducts, type Product } from '@/lib/products';

function ProductDetailContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get('slug');
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const list = await fetchProducts();
        if (!mounted) return;
        if (!slug) {
          if (list.length > 0) {
            setProduct(list[0]);
            setRelated(list.slice(1, 4));
          } else {
            setNotFound(true);
          }
          return;
        }
        const item = list.find((p) => p.slug === slug) || (await fetchProductBySlug(slug));
        if (!mounted) return;
        if (!item) {
          setNotFound(true);
        } else {
          setProduct(item);
          setRelated(list.filter((p) => p.slug !== item.slug).slice(0, 3));
        }
      } catch (e) {
        console.error('加载产品失败:', e);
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
        <div className="grid gap-10 md:grid-cols-2">
          <div className="space-y-4">
            <div className="h-4 w-40 animate-pulse rounded bg-muted" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-24 w-full animate-pulse rounded bg-muted" />
          </div>
          <div className="h-72 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <h1 className="mb-4 text-2xl font-bold">未找到该产品</h1>
        <p className="mb-8 text-muted-foreground">该产品可能已下架或链接无效。</p>
        <Button asChild>
          <Link href="/products">返回全部产品</Link>
        </Button>
      </div>
    );
  }

  const modules = Array.isArray(product.modules) ? product.modules : [];
  const highlights = Array.isArray(product.highlights) ? product.highlights : [];
  const scenarios = Array.isArray(product.scenarios) ? product.scenarios : [];
  const tags = Array.isArray(product.tags) ? product.tags : [];

  return (
    <div className="flex flex-col">
      {/* 面包屑 */}
      <div className="border-b bg-muted/20">
        <div className="container mx-auto flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">首页</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/products" className="transition-colors hover:text-primary">全部产品</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="line-clamp-1 text-foreground">{product.title}</span>
        </div>
      </div>

      {/* 产品概要 */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <p className="text-sm font-medium text-primary">Our Products</p>
                {product.code && (
                  <span className="text-xs font-medium text-muted-foreground">产品编号 {product.code}</span>
                )}
              </div>
              <h1 className="mb-5 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                {product.title}
              </h1>
              {product.subtitle && (
                <p className="mb-4 text-lg font-medium text-primary">{product.subtitle}</p>
              )}
              <p className="mb-6 text-base leading-relaxed text-muted-foreground">
                {product.intro || product.description}
              </p>
              {tags.length > 0 && (
                <div className="mb-8 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href="/contact">
                    咨询详情
                    <MessageSquare className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/products">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    返回全部产品
                  </Link>
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border bg-muted">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.title}
                  className="h-64 w-full object-cover md:h-[380px]"
                />
              ) : (
                <div className="flex h-64 items-center justify-center text-muted-foreground md:h-[380px]">暂无图片</div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 富文本正文（后台编辑） */}
      {product.content_html && (
        <section className="border-t py-14">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-4xl">
              <div className="mb-8">
                <p className="mb-2 text-sm font-medium text-primary">Product Detail</p>
                <h2 className="text-2xl font-bold tracking-tight">产品介绍</h2>
              </div>
              <div
                className="prose prose-slate max-w-none prose-headings:scroll-mt-24 prose-img:rounded-xl"
                dangerouslySetInnerHTML={{ __html: product.content_html }}
              />
            </div>
          </div>
        </section>
      )}

      {/* 核心功能 */}
      {modules.length > 0 && (
        <section className="border-t bg-muted/20 py-16">
          <div className="container mx-auto px-4">
            <div className="mb-10">
              <p className="mb-2 text-sm font-medium text-primary">Core Modules</p>
              <h2 className="text-2xl font-bold tracking-tight">核心功能</h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {modules.map((module, index) => (
                <div key={`${module.title}-${index}`} className="rounded-xl border bg-background p-6 transition-shadow hover:shadow-md">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-lg font-semibold">{module.title}</h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{module.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 产品亮点与适用场景 */}
      {(highlights.length > 0 || scenarios.length > 0) && (
        <section className="py-16">
          <div className="container mx-auto grid gap-12 px-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-primary">Highlights</p>
              <h2 className="mb-6 text-2xl font-bold tracking-tight">产品亮点</h2>
              {highlights.length > 0 ? (
                <ul className="space-y-4">
                  {highlights.map((highlight, i) => (
                    <li key={`${highlight}-${i}`} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">暂无亮点信息</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-primary">Scenarios</p>
              <h2 className="mb-6 text-2xl font-bold tracking-tight">适用场景</h2>
              <div className="flex flex-wrap gap-3">
                {scenarios.map((scenario, i) => (
                  <span key={`${scenario}-${i}`} className="rounded-full border bg-muted/40 px-4 py-2 text-sm text-foreground">
                    {scenario}
                  </span>
                ))}
              </div>
              <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
                如您的院校有特殊的业务需求，我们的产品经理可结合实际情况提供定制化配置与实施建议。
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 相关产品 */}
      {related.length > 0 && (
        <section className="border-t bg-muted/20 py-16">
          <div className="container mx-auto px-4">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <p className="mb-2 text-sm font-medium text-primary">More Products</p>
                <h2 className="text-2xl font-bold tracking-tight">相关产品</h2>
              </div>
              <Link href="/products" className="hidden items-center text-sm text-primary transition-opacity hover:opacity-80 sm:flex">
                查看全部
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/detail?slug=${encodeURIComponent(item.slug)}`}
                  className="group overflow-hidden rounded-2xl border border-border/70 bg-background transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10"
                >
                  <div className="relative h-40 overflow-hidden bg-muted">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : null}
                  </div>
                  <div className="p-5">
                    <h3 className="mb-2 line-clamp-1 font-semibold transition-colors group-hover:text-primary">{item.title}</h3>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CTASection
        heading="需要进一步了解这款产品？"
        description="我们的产品经理可以为您介绍功能细节、演示系统并提供实施方案建议。"
        primaryButton={{ text: '联系我们', url: '/contact', icon: <ArrowRight className="h-4 w-4" /> }}
        secondaryButton={{ text: '查看全部产品', url: '/products' }}
      />
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-20">
          <div className="h-64 animate-pulse rounded-2xl bg-muted" />
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
