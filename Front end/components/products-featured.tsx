'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { ProjectCard } from '@/components/ui/project-card';
import { fetchProducts, type Product } from '@/lib/products';

/** 首页静态兜底产品（Supabase 暂无数据时显示） */
const FALLBACK = [
  {
    title: '教务管理系统',
    description:
      '教务系统通常都是院校教学信息化的核心系统，无论是教学计划、排课、考试、成绩管理等教学活动都离不开教务系统。',
    image:
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80',
    tags: ['排课', '考务', '成绩', '评价'],
    href: '/products/detail?slug=academic-affairs'
  },
  {
    title: '院长助手',
    description:
      '该系统通过对其它各子系统的数据采集，通过数据分析比对，得出相对客观的关于学院运行状况的评价数据，管理者通过这些数据直观了解学校运行情况。',
    image:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    tags: ['数据分析', '统计', '学院概况'],
    href: '/products'
  },
  {
    title: '实习易',
    description:
      '该系统为实习的全过程管理所设计，注重实习过程可回溯、实习结果可统计。通过企业端、教师端和学生端三个手机端，实现实习生在实习单位的全面实时管理。',
    image:
      'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
    tags: ['实习管理', '过程管理', '统计'],
    href: '/products'
  },
  {
    title: '德育系统',
    description:
      '该系统主要为教师与管理者更好的对在校学生的在校表现情况进行管控而设计。通过设置加分减分指标，实现学生德育评价的全过程数字化管理和科学化评价。',
    image:
      'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80',
    tags: ['德育评价', '学生管理', '考核'],
    href: '/products'
  }
];

/**
 * 首页「我们的产品」区块
 * 动态读取 Supabase products 表（后台产品管理维护），无数据时回退到静态内容
 */
export function ProductsFeatured() {
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchProducts()
      .then((data) => {
        if (mounted) setProducts(data.slice(0, 4));
      })
      .catch((e) => {
        console.error('加载产品失败:', e);
        if (mounted) setProducts([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const list =
    products && products.length > 0
      ? products.map((p) => ({
          title: p.title,
          description: [p.subtitle, p.description || p.intro || '']
            .filter(Boolean)
            .join(' — '),
          image: p.image_url || FALLBACK[0].image,
          tags: (p.tags || []).slice(0, 4),
          href: `/products/detail?slug=${encodeURIComponent(p.slug)}`
        }))
      : FALLBACK;

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-2">
      {list.map((product, index) => (
        <ProjectCard
          key={`${product.title}-${index}`}
          title={product.title}
          description={product.description}
          image={product.image}
          tags={product.tags}
          demoUrl={product.href}
        />
      ))}
    </div>
  );
}

/** 首页产品标签中的图标（保留原有展示风格） */
export const ProductIcon = GraduationCap;
