'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/mode-toggle';
import { Menu, X, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/components/auth/auth-provider';
import { fetchBrandSettings, type BrandSettings } from '@/lib/brand';

const navigation = [
  { name: '首页', href: '/' },
  { name: '产品', href: '/products' },
  { name: '服务', href: '/services' },
  { name: '帮助', href: '/help', requireAuth: true },
  { name: '联系我们', href: '/contact' },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [brand, setBrand] = React.useState<BrandSettings | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, openAuth, logout } = useAuth();

  // 加载品牌配置（logo + 名称）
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

  // Handle scroll effect
  React.useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 10;
      if (isScrolled !== scrolled) {
        setScrolled(isScrolled);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [scrolled]);

  const handleNavClick = (e: React.MouseEvent, item: typeof navigation[0]) => {
    if (item.requireAuth && !isAuthenticated) {
      e.preventDefault();
      openAuth('login');
      setMobileMenuOpen(false);
      return;
    }
    // If authenticated, let default Link behavior handle it
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-300',
        scrolled
          ? 'border-b border-border/70 bg-background/[0.85] backdrop-blur-xl shadow-[0_6px_24px_-12px_rgba(15,23,42,0.25)] supports-[backdrop-filter]:bg-background/70'
          : 'border-b border-border/40 bg-background/70 backdrop-blur-md'
      )}
    >
      <nav className="container flex h-20 items-center justify-between">
        <Link
          href="/"
          aria-label={brand?.brand_name || '世纪源创'}
          className="flex items-center group"
        >
          {/* 品牌名称不再以文字展示，直接展示后台「品牌管理」中的 logo 图片 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brand?.logo_url || '/logo.png'}
            alt={brand?.brand_name || '世纪源创'}
            className="h-20 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:flex md:gap-x-1">
          {navigation.map((item) => {
            const isAuthRequired = item.requireAuth && !isAuthenticated;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className={cn(
                  'relative px-3 py-2 text-sm font-medium transition-colors rounded-lg',
                  pathname === item.href
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent/60'
                )}
              >
                {pathname === item.href && (
                  <motion.span
                    className="absolute inset-0 rounded-lg bg-primary/10 ring-1 ring-inset ring-primary/[0.15] z-[-1]"
                    layoutId="navbar-active"
                    transition={{ type: 'spring', duration: 0.6 }}
                  />
                )}
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <ModeToggle />

          {/* Auth button area */}
          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Hi, {user?.nickname || '👋'}
              </span>
              <Button variant="outline" size="sm" onClick={logout}>
                退出
              </Button>
            </div>
          ) : null}

          {!isAuthenticated && (
            <Button
              className="hidden md:inline-flex group"
              onClick={() => openAuth('login')}
            >
              登录
              <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          )}

          <button
            type="button"
            className="md:hidden rounded-md p-1.5 hover:bg-accent/50 transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span className="sr-only">Toggle menu</span>
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <motion.div
          className="md:hidden"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="space-y-1 px-4 pb-5 pt-3">
            {navigation.map((item, index) => (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
              >
                <Link
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  className={cn(
                    'flex items-center py-2.5 text-base font-medium transition-colors rounded-md px-3',
                    pathname === item.href
                      ? 'text-primary bg-primary/10'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                  )}
                >
                  {item.name}
                </Link>
              </motion.div>
            ))}
            {isAuthenticated ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: navigation.length * 0.05 }}
              >
                <Button variant="outline" className="mt-2 w-full" onClick={logout}>
                  退出登录
                </Button>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: navigation.length * 0.05 }}
              >
                <Button
                  className="mt-4 w-full group"
                  onClick={() => {
                    openAuth('login');
                    setMobileMenuOpen(false);
                  }}
                >
                  登录
                  <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </header>
  );
}
