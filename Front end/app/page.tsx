import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  ClipboardList,
  Users,
  BarChart3,
  ArrowRight,
  Briefcase,
  Code2,
  Palette,
  Server,
  BookOpen,
  Settings,
  FileCheck,
  UserCog,
  Wrench,
  School
} from "lucide-react";
import Link from "next/link";
import { HomeHero } from "@/components/home-hero";
import { ServiceCard, ServicesGrid } from "@/components/ui/service-card";
import { ProjectCard } from "@/components/ui/project-card";
import { CTASection } from "@/components/ui/cta-section";
import { NewsSection } from "@/components/news/news-section";

export default function Home() {
  // 首页产品（4个精选）
  const featuredProducts = [
    {
      title: "教务管理系统",
      description: "教务系统通常都是院校教学信息化的核心系统，无论是教学计划、排课、考试、成绩管理等教学活动都离不开教务系统。",
      icon: <GraduationCap className="h-6 w-6" />,
      image: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80",
      tags: ["排课", "考务", "成绩", "评价"],
      href: "/products/academic-affairs"
    },
    {
      title: "院长助手",
      description: "该系统通过对其它各子系统的数据采集，通过数据分析比对，得出相对客观的关于学院运行状况的评价数据，管理者通过这些数据直观了解学校运行情况。",
      icon: <BarChart3 className="h-6 w-6" />,
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
      tags: ["数据分析", "统计", "学院概况"]
    },
    {
      title: "实习易",
      description: "该系统为实习的全过程管理所设计，注重实习过程可回溯、实习结果可统计。通过企业端、教师端和学生端三个手机端，实现实习生在实习单位的全面实时管理。",
      icon: <Briefcase className="h-6 w-6" />,
      image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80",
      tags: ["实习管理", "过程管理", "统计"]
    },
    {
      title: "德育系统",
      description: "该系统主要为教师与管理者更好的对在校学生的在校表现情况进行管控而设计。通过设置加分减分指标，实现学生德育评价的全过程数字化管理和科学化评价。",
      icon: <Users className="h-6 w-6" />,
      image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
      tags: ["德育评价", "学生管理", "考核"]
    }
  ];

  // 我们的服务（4项）
  const services = [
    {
      title: "定制设计",
      description: "我们有优秀的UI、前端等设计师，如果您的产品需要定制化的外观皮肤，我们可以做到为您量身打造符合您需求的外观。",
      icon: <Palette className="h-6 w-6" />
    },
    {
      title: "定制开发",
      description: "如果您的企业有定制化的需求，您可以随时与我们的产品经理进行沟通，为您的企业量身打造产品。",
      icon: <Code2 className="h-6 w-6" />
    },
    {
      title: "运维服务",
      description: "提供免费部署、调试、备份等服务，并在合约期内提供免费的系统升级服务，为客户打造一个安全省心的使用环境。",
      icon: <Server className="h-6 w-6" />
    },
    {
      title: "用户培训",
      description: "我们的产品经理会详细的为每个用户做使用前的培训，使用中出现疑问您也可以随时向我们的客服询问。",
      icon: <BookOpen className="h-6 w-6" />
    }
  ];

  // 产品系列（Hero下方展示的系列产品）
  const productSeries = [
    { name: "师德师风系统", icon: <UserCog className="h-5 w-5" /> },
    { name: "实习易系统", icon: <Briefcase className="h-5 w-5" /> },
    { name: "学生德育系统", icon: <Users className="h-5 w-5" /> },
    { name: "院长助手过程管理系统", icon: <Settings className="h-5 w-5" /> },
    { name: "校园报修管理系统", icon: <Wrench className="h-5 w-5" /> },
    { name: "教务管理系统", icon: <GraduationCap className="h-5 w-5" /> },
    { name: "考务管理系统", icon: <ClipboardList className="h-5 w-5" /> },
    { name: "作业系统", icon: <FileCheck className="h-5 w-5" /> },
    { name: "校友系统", icon: <School className="h-5 w-5" /> }
  ];

  return (
    <div className="flex flex-col">
      {/* Hero Section - 动态读取 Supabase 焦点图 */}
      <HomeHero />

      {/* 产品系列标签 */}
      <section className="relative overflow-hidden bg-gradient-to-b from-muted/40 to-background py-12">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />
        <div className="container relative mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-3 md:gap-4">
            {productSeries.map((item, i) => (
              <div
                key={i}
                className="group flex cursor-default items-center gap-2.5 rounded-full border border-border/70 bg-card/80 px-3.5 py-2 text-sm font-medium shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                  {item.icon}
                </span>
                <span className="transition-colors group-hover:text-primary">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 公司新闻 - 动态读取 Supabase */}
      <NewsSection />

      {/* 我们的产品 */}
      <section className="relative overflow-hidden py-20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 soft-glow" />
        <div className="container relative mx-auto px-4">
          <div className="mb-12 text-center">
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">Our Products</p>
            <h2 className="title-rule mb-3 text-3xl font-bold tracking-tight">我们的产品</h2>
            <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">
              职业教育数字化系列产品，全面覆盖院校教学与管理各个环节
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-2">
            {featuredProducts.map((product, index) => (
              <ProjectCard
                key={index}
                title={product.title}
                description={product.description}
                image={product.image}
                tags={product.tags}
                demoUrl={product.href}
              />
            ))}
          </div>
          <div className="mt-12 text-center">
            <Button variant="outline" size="lg" asChild>
              <Link href="/products">
                查看所有产品
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 我们的服务 */}
      <section className="relative overflow-hidden bg-muted/50">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" />
        <div className="container relative mx-auto px-4">
          <ServicesGrid
            title="我们的服务"
            subtitle="Our Services"
            description="提供全方位的数字化服务，从定制设计到运维保障，为客户打造省心的使用体验。"
          >
            {services.map((service, index) => (
              <ServiceCard
                key={index}
                title={service.title}
                description={service.description}
                icon={service.icon}
              />
            ))}
          </ServicesGrid>
        </div>
      </section>

      {/* CTA Section */}
      <CTASection
        icon={<GraduationCap className="h-12 w-12 text-primary" />}
        heading="开启职业教育数字化之旅"
        description="无论您需要教务管理、实习管理、德育评价还是其他数字化系统，我们都能为您的院校提供量身定制的解决方案。"
        primaryButton={{
          text: "联系我们",
          url: "/contact",
          icon: <ArrowRight className="h-4 w-4" />,
        }}
        secondaryButton={{
          text: "查看产品",
          url: "/products",
        }}
      />
    </div>
  );
}
