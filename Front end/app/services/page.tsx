import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Palette,
  Code2,
  Server,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  Users,
  Clock,
  Shield
} from 'lucide-react';
import { ServiceCard, ServicesGrid } from '@/components/ui/service-card';

const services = [
  {
    title: '定制设计',
    description: '我们有优秀的UI、前端等设计师，如果您的产品需要定制化的外观皮肤，我们可以做到为您量身打造符合您需求的外观。',
    features: [
      '品牌视觉设计与定制化主题',
      'UI 界面设计与交互原型',
      '响应式布局与适配优化',
      '动效设计与用户体验优化'
    ]
  },
  {
    title: '定制开发',
    description: '如果您的企业有定制化的需求，您可以随时与我们的产品经理进行沟通，为您的企业量身打造产品。',
    features: [
      '需求分析与产品方案设计',
      '系统架构设计与技术选型',
      '全栈定制开发（Web + 移动端）',
      '接口对接与第三方系统集成'
    ]
  },
  {
    title: '运维服务',
    description: '提供免费部署、调试、备份等服务，并在合约期内提供免费的系统升级服务，为客户打造一个安全省心的使用环境。',
    features: [
      '免费部署与环境调试',
      '定期数据备份与容灾方案',
      '合约期内免费系统升级',
      '7x24 安全监控与应急响应'
    ]
  },
  {
    title: '用户培训',
    description: '我们的产品经理会详细的为每个用户做使用前的培训，使用中出现疑问您也可以随时向我们的客服询问。',
    features: [
      '产品经理一对一操作培训',
      '完整使用手册与视频教程',
      '在线客服随时答疑解惑',
      '定期回访与进阶培训'
    ]
  }
];

const bigIcons = [Palette, Code2, Server, BookOpen];

// 服务优势
const advantages = [
  { icon: Users, title: '专业团队', desc: '资深产品、设计、研发团队，丰富的职业教育行业经验' },
  { icon: Clock, title: '快速响应', desc: '高效的沟通机制，需求快速响应，问题快速闭环' },
  { icon: Shield, title: '安全可靠', desc: '稳定的技术架构，完善的数据安全机制，放心使用' },
  { icon: CheckCircle2, title: '长期服务', desc: '合作不是终点，持续的运维与升级，共同成长' }
];

export default function ServicesPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative h-[33vh] min-h-[260px] flex items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center -z-20"
          style={{ backgroundImage: "url('/images/jiaoshi.jpg')" }}
        />
        <div className="absolute inset-0 bg-black/[0.35] -z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent -z-10" />

        <div className="w-full container mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90 backdrop-blur-sm">Our Services</p>
            <h1 className="text-4xl font-bold tracking-tight text-white drop-shadow-lg sm:text-5xl md:text-6xl">
              我们的服务
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-white/[0.85] drop-shadow">
              从需求沟通到设计开发，从部署上线到运维培训，提供一站式的数字化服务，让院校客户省心放心。
            </p>
          </div>
        </div>
      </section>

      {/* Services Grid using template component */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <ServicesGrid
            title="服务内容"
            subtitle="What We Offer"
            description="四项核心服务贯穿产品全生命周期，按需组合，灵活搭配。"
          >
            {services.map((service, index) => {
              const IconComp = bigIcons[index] || Palette;
              return (
                <ServiceCard
                  key={index}
                  title={service.title}
                  description={service.description}
                  icon={<IconComp className="h-6 w-6" />}
                />
              );
            })}
          </ServicesGrid>
        </div>
      </section>

      {/* 服务详情 - Features Section */}
      <section className="relative overflow-hidden py-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 soft-glow" />
        <div className="container relative mx-auto px-4">
          <div className="mb-12 text-center">
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">Service Details</p>
            <h2 className="title-rule mb-4 text-3xl font-bold tracking-tight">服务内容详解</h2>
            <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">
              每一项服务都提供标准化的交付流程与内容，确保服务质量一致可靠。
            </p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2">
            {services.map((service, index) => {
              const IconComp = bigIcons[index] || Palette;
              return (
                <div
                  key={index}
                  className="group rounded-2xl border border-border/70 bg-background p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 md:p-8"
                >
                  <div className="flex items-start gap-4 mb-6">
                    <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/[0.15] to-cyan-500/10 text-primary ring-1 ring-inset ring-primary/10 transition-transform duration-300 group-hover:scale-105">
                      <IconComp className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-1">{service.title}</h3>
                      <p className="text-muted-foreground text-sm">{service.description}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {service.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-foreground/90">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 服务优势 */}
      <section className="relative overflow-hidden bg-muted/30 py-20">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />
        <div className="container relative mx-auto px-4">
          <div className="mb-12 text-center">
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">Why Choose Us</p>
            <h2 className="title-rule mb-4 text-3xl font-bold tracking-tight">我们的服务优势</h2>
            <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">
              专注职业教育数字化，以专业的能力与诚挚的态度服务每一位客户。
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {advantages.map((item, index) => {
              const IconComp = item.icon;
              return (
                <div
                  key={index}
                  className="group rounded-2xl border border-border/70 bg-background p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10"
                >
                  <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary/[0.15] to-cyan-500/10 text-primary ring-1 ring-inset ring-primary/10 transition-transform duration-300 group-hover:scale-105">
                    <IconComp className="h-7 w-7" />
                  </div>
                  <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              );
            })}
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
                需要专属服务方案？
              </h2>
              <p className="text-muted-foreground mb-8">
                我们的服务支持按需组合，产品经理将根据您的实际需求量身制定服务方案与报价。
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button size="lg" asChild>
                  <Link href="/contact">
                    咨询服务
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/products">
                    查看产品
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
