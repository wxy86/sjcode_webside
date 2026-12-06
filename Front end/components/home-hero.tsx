"use client";

import { useEffect, useState } from "react";
import { HeroSection } from "@/components/hero-section";
import { fetchBanners, type BannerItem } from "@/lib/banners";
import { ChevronRight } from "lucide-react";

const defaultSlides = [
  {
    image: "/images/xuexiao.jpg",
    title: "高等教育过程管理专家",
    description:
      "世纪源创，专注于高等教育过程管理产品研发与服务，覆盖教学教务、学生管理、校务办公等核心场景",
  },
  {
    image: "/images/tushuguan.jpg",
    title: "教务系统 · 智慧排课与考务一体化",
    description:
      "覆盖教学计划、智能排课、考试管理、成绩分析全流程，让教务工作更高效、更精准、更轻松。",
  },
  {
    image: "/images/caochang.jpg",
    title: "课程档案 · 全过程数字化归档与追溯",
    description:
      "课程档案智能管理系统，实现课程资料自动归档、教学过程全程留痕、一键检索随时调用，让教学档案管理规范有序。",
  },
];

export function HomeHero() {
  const [slides, setSlides] = useState(defaultSlides);

  useEffect(() => {
    let mounted = true;
    fetchBanners()
      .then((data: BannerItem[]) => {
        if (!mounted) return;
        if (data && data.length > 0) {
          setSlides(
            data.map((b) => ({
              image: b.image_url || "/images/xuexiao.jpg",
              title: b.title,
              description: b.subtitle || "",
            }))
          );
        }
      })
      .catch((err) => {
        console.error("加载焦点图失败:", err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <HeroSection
      badge={{
        text: "职业教育数字化系列产品",
        action: {
          text: "查看产品",
          href: "/products",
        },
      }}
      slides={slides}
      actions={[
        {
          text: "所有产品",
          href: "/products",
          variant: "default",
          icon: <ChevronRight className="h-4 w-4" />,
        },
        {
          text: "联系我们",
          href: "/contact",
          variant: "outline",
        },
      ]}
    />
  );
}
