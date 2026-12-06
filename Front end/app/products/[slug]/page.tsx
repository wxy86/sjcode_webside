import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CTASection } from '@/components/ui/cta-section';
import { getProduct, products } from '@/lib/products';

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  return {
    title: product ? `${product.title} - 世纪源创` : '产品详情 - 世纪源创',
    description: product?.description
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);

  if (!product) {
    notFound();
  }

  const related = products.filter((item) => item.slug !== product.slug).slice(0, 3);

  return (
    <div className="flex flex-col">
      {/* 面包屑 */}
      <div className="border-b bg-muted/20">
        <div className="container mx-auto flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">
            首页
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/products" className="transition-colors hover:text-primary">
            全部产品
          </Link>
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
                <span className="text-xs font-medium text-muted-foreground">
                  产品编号 {product.code}
                </span>
              </div>
              <h1 className="mb-5 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                {product.title}
              </h1>
              <p className="mb-6 text-base leading-relaxed text-muted-foreground">
                {product.intro}
              </p>
              <div className="mb-8 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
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
              <img
                src={product.image}
                alt={product.title}
                className="h-64 w-full object-cover md:h-[380px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 核心功能 */}
      <section className="border-t bg-muted/20 py-16">
        <div className="container mx-auto px-4">
          <div className="mb-10">
            <p className="mb-2 text-sm font-medium text-primary">Core Modules</p>
            <h2 className="text-2xl font-bold tracking-tight">核心功能</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {product.modules.map((module, index) => (
              <div
                key={module.title}
                className="rounded-xl border bg-background p-6 transition-shadow hover:shadow-md"
              >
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

      {/* 产品亮点与适用场景 */}
      <section className="py-16">
        <div className="container mx-auto grid gap-12 px-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">Highlights</p>
            <h2 className="mb-6 text-2xl font-bold tracking-tight">产品亮点</h2>
            <ul className="space-y-4">
              {product.highlights.map((highlight) => (
                <li key={highlight} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-primary">Scenarios</p>
            <h2 className="mb-6 text-2xl font-bold tracking-tight">适用场景</h2>
            <div className="flex flex-wrap gap-3">
              {product.scenarios.map((scenario) => (
                <span
                  key={scenario}
                  className="rounded-full border bg-muted/40 px-4 py-2 text-sm text-foreground"
                >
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

      {/* 相关产品 */}
      <section className="border-t bg-muted/20 py-16">
        <div className="container mx-auto px-4">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="mb-2 text-sm font-medium text-primary">More Products</p>
              <h2 className="text-2xl font-bold tracking-tight">相关产品</h2>
            </div>
            <Link
              href="/products"
              className="hidden items-center text-sm text-primary transition-opacity hover:opacity-80 sm:flex"
            >
              查看全部
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/products/${item.slug}`}
                className="group overflow-hidden rounded-2xl border border-border/70 bg-background transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10"
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <h3 className="mb-2 line-clamp-1 font-semibold transition-colors group-hover:text-primary">
                    {item.title}
                  </h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CTASection
        heading="需要进一步了解这款产品？"
        description="我们的产品经理可以为您介绍功能细节、演示系统并提供实施方案建议。"
        primaryButton={{ text: '联系我们', url: '/contact', icon: <ArrowRight className="h-4 w-4" /> }}
        secondaryButton={{ text: '查看全部产品', url: '/products' }}
      />
    </div>
  );
}
