import { Button } from '@/components/ui/button';
import { Users, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { products as allProducts } from '@/lib/products';

export default function ProductsPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative h-[33vh] min-h-[260px] flex items-center overflow-hidden">
        {/* 背景图片 */}
        <div
          className="absolute inset-0 bg-cover bg-center -z-20"
          style={{ backgroundImage: "url('/images/jiaoshi.jpg')" }}
        />
        {/* 黑色压暗 + 底部渐变 */}
        <div className="absolute inset-0 bg-black/[0.35] -z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent -z-10" />

        <div className="w-full container mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90 backdrop-blur-sm">Our Products</p>
            <h1 className="text-4xl font-bold tracking-tight text-white drop-shadow-lg sm:text-5xl md:text-6xl">
              全部产品
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/[0.85] drop-shadow">
              职业教育数字化系列产品，全面覆盖院校教学管理、学生管理、人力资源管理等各个环节，助力职业院校数字化升级。
            </p>
          </div>
        </div>
      </section>

      {/* 产品网格 */}
      <section className="py-16 bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-2">
            {allProducts.map((product) => (
              <Link
                key={product.slug}
                href={`/products/${product.slug}`}
                className="group overflow-hidden rounded-2xl border border-border/70 bg-background transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-black/0 to-black/0" />
                  <span className="absolute bottom-3 left-4 rounded-full bg-slate-950/40 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-sm">
                    产品编号 {product.code}
                  </span>
                </div>

                <div className="p-6 md:p-8">
                  <div className="flex flex-wrap gap-2 mb-4">
                    {product.tags.map((tag, i) => (
                      <span 
                        key={i}
                        className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h2 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                    {product.title}
                  </h2>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-5 line-clamp-3">
                    {product.description}
                  </p>
                  <div className="flex items-center justify-between pt-4 border-t">
                    <span className="text-xs text-muted-foreground">发布时间：{product.date}</span>
                    <span className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium transition-colors group-hover:border-primary group-hover:text-primary">
                      查看详情
                      <ArrowRight className="ml-1 h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="relative overflow-hidden rounded-3xl border border-primary/[0.15] bg-gradient-to-br from-primary/10 via-background to-cyan-500/5 p-8 text-center md:p-12">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" />
            <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="relative max-w-2xl mx-auto">
              <div className="mb-6 inline-flex rounded-2xl bg-background/80 p-3 shadow-sm ring-1 ring-primary/[0.15] backdrop-blur">
                <Users className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-3xl font-bold tracking-tight mb-4">
                需要定制化产品？
              </h2>
              <p className="text-muted-foreground mb-8">
                如果您的院校有特殊的业务需求，我们的产品经理可与您一对一沟通，量身打造最适合的数字化解决方案。
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button size="lg" asChild>
                  <Link href="/contact">
                    联系定制
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/services">
                    查看服务
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
