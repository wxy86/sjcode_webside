"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface HeroAction {
  text: string;
  href: string;
  icon?: React.ReactNode;
  variant?: "default" | "outline" | "secondary" | "destructive" | "ghost" | "link";
}

interface HeroSlide {
  image: string;
  title: string;
  description: string;
}

interface HeroProps {
  badge?: {
    text: string;
    action: {
      text: string;
      href: string;
    };
  };
  slides: HeroSlide[];
  actions: HeroAction[];
}

export function HeroSection({
  badge,
  slides,
  actions,
}: HeroProps) {
  const [current, setCurrent] = React.useState(0);
  const [isTransitioning, setIsTransitioning] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const total = slides.length;

  const goToSlide = React.useCallback((index: number) => {
    setIsTransitioning(true);
    setCurrent((index + total) % total);
    // 重置过渡状态
    setTimeout(() => setIsTransitioning(false), 700);
  }, [total]);

  const nextSlide = React.useCallback(() => {
    goToSlide(current + 1);
  }, [current, goToSlide]);

  const prevSlide = React.useCallback(() => {
    goToSlide(current - 1);
  }, [current, goToSlide]);

  // 自动播放 - 5秒切换
  React.useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      goToSlide(current + 1);
    }, 5000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [current, goToSlide]);

  // 键盘左右切换
  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [nextSlide, prevSlide]);

  const slide = slides[current];

  return (
    <section
      className={cn(
        "relative text-white",
        "h-[calc(100vh-4rem)] min-h-[480px] flex items-center",
        "px-4",
        "overflow-hidden group"
      )}
    >
      {/* 背景图片轮播 */}
      {slides.map((s, i) => (
        <div
          key={i}
          className={cn(
            "absolute inset-0 bg-cover bg-center transition-opacity duration-700",
            i === current ? "opacity-100" : "opacity-0"
          )}
          style={{ backgroundImage: `url('${s.image}')` }}
        />
      ))}

      {/* 黑色压暗 + 底部渐变 */}
      <div className="absolute inset-0 bg-black/[0.35]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent" />

      {/* 左切换按钮 */}
      <button
        onClick={prevSlide}
        aria-label="上一张"
        className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/40 text-white hover:bg-white/40 hover:scale-110 transition-all duration-300"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      {/* 右切换按钮 */}
      <button
        onClick={nextSlide}
        aria-label="下一张"
        className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/40 text-white hover:bg-white/40 hover:scale-110 transition-all duration-300"
      >
        <ChevronRight className="h-6 w-6" />
      </button>

      {/* 内容区 - 切换时淡入 */}
      <div
        key={current}
        className={cn(
          "relative z-10 mx-auto max-w-5xl flex flex-col gap-10 pt-8 transition-all duration-500",
          isTransitioning ? "opacity-0 translate-y-4" : "opacity-100 translate-y-0"
        )}
      >
        <div className="flex flex-col items-center gap-6 text-center sm:gap-8">
          {/* Badge */}
          {badge && (
            <Badge variant="outline" className="gap-2 bg-white/10 border-white/30 text-white backdrop-blur-sm">
              <span className="text-white/80">{badge.text}</span>
              <a href={badge.action.href} className="flex items-center gap-1 text-white hover:text-white/80">
                {badge.action.text}
                <ArrowRight className="h-3 w-3" />
              </a>
            </Badge>
          )}

          {/* Title */}
          <h1 className="hero-title text-white text-4xl font-bold leading-tight sm:text-6xl sm:leading-tight md:text-7xl md:leading-tight">
            {slide.title}
          </h1>

          {/* Description */}
          <p className="hero-desc max-w-[600px] font-medium text-white sm:text-xl">
            {slide.description}
          </p>

          {/* Actions */}
          <div className="flex flex-wrap justify-center gap-4">
            {actions.map((action, index) => (
              <Button
                key={index}
                variant={action.variant === "default" ? "default" : "outline"}
                size="lg"
                className={cn(
                  action.variant === "outline"
                    ? "bg-transparent border-white/60 text-white hover:bg-white/10 hover:border-white"
                    : ""
                )}
                asChild
              >
                <a href={action.href} className="flex items-center gap-2">
                  {action.icon}
                  {action.text}
                </a>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* 底部指示器 */}
      <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => goToSlide(i)}
            aria-label={`切换到第 ${i + 1} 张`}
            className={cn(
              "rounded-full transition-all duration-300",
              i === current
                ? "w-8 h-2 bg-white"
                : "w-2 h-2 bg-white/50 hover:bg-white/80"
            )}
          />
        ))}
      </div>

      {/* 向下滚动箭头 - 轻微跳动 */}
      <button
        onClick={() => {
          window.scrollBy({ top: window.innerHeight, behavior: "smooth" });
        }}
        aria-label="向下滚动"
        className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 text-white/80 hover:text-white transition-colors"
        style={{ animation: "hero-bounce 2s ease-in-out infinite" }}
      >
        <ChevronDown className="h-7 w-7" />
      </button>

      <style jsx>{`
        .hero-title {
          text-shadow:
            0 1px 0 rgba(0, 0, 0, 0.14),
            0 2px 4px rgba(0, 0, 0, 0.36),
            0 6px 16px rgba(0, 0, 0, 0.34),
            0 12px 32px rgba(0, 0, 0, 0.24);
        }

        .hero-desc {
          text-shadow:
            0 1px 2px rgba(0, 0, 0, 0.46),
            0 2px 8px rgba(0, 0, 0, 0.36),
            0 6px 18px rgba(0, 0, 0, 0.22);
        }

        @keyframes hero-bounce {
          0%, 100% { transform: translate(-50%, 0); }
          50% { transform: translate(-50%, 8px); }
        }
      `}</style>
    </section>
  );
}
