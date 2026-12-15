'use client';

import Link from 'next/link';
import { Mail, MapPin, Phone, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';
import * as React from 'react';
import { fetchBrandSettings, DEFAULT_BRAND, type BrandSettings } from '@/lib/brand';

export function Footer() {
  const currentYear = new Date().getFullYear();
  const [brand, setBrand] = React.useState<BrandSettings>(DEFAULT_BRAND);

  React.useEffect(() => {
    let mounted = true;
    fetchBrandSettings()
      .then((data) => {
        if (mounted) setBrand(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-300">
      {/* 装饰光晕 */}
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.06]" />
      <div className="pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="container relative py-16">
        {/* Main Footer Content */}
        <motion.div 
          className="grid grid-cols-1 gap-10 md:grid-cols-4"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <motion.div variants={itemVariants}>
            <h3 className="text-xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              {/* 与后台「品牌管理」的品牌名称（brand_name）关联 */}
              {brand.brand_name}
            </h3>
            <p className="mt-4 text-slate-400">
              数字化 — 助力职业教育过程管理
            </p>
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3 text-sm text-slate-400">
                <Building2 className="h-4 w-4 text-sky-400" />
                <span>{brand.brand_name}</span>
              </div>
            </div>
          </motion.div>
          
          <motion.div variants={itemVariants}>
            <h3 className="text-lg font-semibold text-white">产品</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link href="/products" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>教务管理系统</span>
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>实习易</span>
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>德育系统</span>
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>院长助手</span>
                </Link>
              </li>
            </ul>
          </motion.div>
          
          <motion.div variants={itemVariants}>
            <h3 className="text-lg font-semibold text-white">快速导航</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link href="/" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>首页</span>
                </Link>
              </li>
              <li>
                <Link href="/services" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>服务</span>
                </Link>
              </li>
              <li>
                <Link href="/help" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>帮助</span>
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1 group">
                  <span className="w-1 h-1 rounded-full bg-sky-400 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>联系我们</span>
                </Link>
              </li>
            </ul>
          </motion.div>
          
          <motion.div variants={itemVariants}>
            <h3 className="text-lg font-semibold text-white">联系方式</h3>
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3 text-sm text-slate-400">
                <Mail className="h-4 w-4 text-sky-400 flex-shrink-0" />
                <span>请通过联系页面咨询</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-400">
                <Phone className="h-4 w-4 text-sky-400 flex-shrink-0" />
                <span>商务合作请留言</span>
              </div>
              <div className="flex items-start gap-3 text-sm text-slate-400">
                <MapPin className="h-4 w-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>北京世纪源创数字科技有限公司</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
        
        {/* Copyright */}
        <div className="mt-16 border-t border-white/10 pt-8 text-center">
          <p className="text-sm text-slate-500">
            © {currentYear} {brand.copyright}  {brand.icp}
          </p>
        </div>
      </div>
    </footer>
  );
}
