'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SliderCaptchaProps {
  onSuccess?: () => void;
  onFail?: () => void;
  className?: string;
}

export function SliderCaptcha({ onSuccess, onFail, className }: SliderCaptchaProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [hasPassed, setHasPassed] = React.useState(false);
  const [sliderX, setSliderX] = React.useState(0);
  const [containerWidth, setContainerWidth] = React.useState(0);

  // Use refs to avoid stale closures in document event handlers
  const isDraggingRef = React.useRef(false);
  const hasPassedRef = React.useRef(false);
  const sliderXRef = React.useRef(0);
  const containerWidthRef = React.useRef(0);

  React.useEffect(() => {
    if (containerRef.current) {
      const w = containerRef.current.offsetWidth;
      setContainerWidth(w);
      containerWidthRef.current = w;
    }
  }, []);

  React.useEffect(() => {
    isDraggingRef.current = isDragging;
  }, [isDragging]);

  React.useEffect(() => {
    hasPassedRef.current = hasPassed;
  }, [hasPassed]);

  React.useEffect(() => {
    sliderXRef.current = sliderX;
  }, [sliderX]);

  React.useEffect(() => {
    containerWidthRef.current = containerWidth;
  }, [containerWidth]);

  const maxX = containerWidth - 48; // 48 = thumb width + padding

  const handleStart = (clientX: number) => {
    if (hasPassedRef.current) return;
    setIsDragging(true);
  };

  const handleMove = (clientX: number) => {
    if (!isDraggingRef.current || hasPassedRef.current) return;
    const slider = containerRef.current;
    if (!slider) return;
    const rect = slider.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    const cw = containerWidthRef.current;
    const mX = cw - 48;
    const newX = Math.max(0, Math.min(relativeX - 0, mX));
    setSliderX(newX);
  };

  const handleEnd = () => {
    if (!isDraggingRef.current || hasPassedRef.current) return;
    setIsDragging(false);

    const currentX = sliderXRef.current;
    const currentMaxX = containerWidthRef.current - 48;

    if (currentMaxX > 0 && currentX >= currentMaxX * 0.9) {
      setSliderX(currentMaxX);
      setHasPassed(true);
      onSuccess?.();
    } else {
      setSliderX(0);
      onFail?.();
    }
  };

  // Document-level mouse events while dragging
  React.useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX);
    const onMouseUp = () => handleEnd();

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging]);

  const progressPercent = maxX > 0 ? (sliderX / maxX) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative h-10 rounded-md border overflow-hidden select-none cursor-pointer bg-muted/50',
        className
      )}
      onMouseDown={(e) => handleStart(e.clientX)}
      onTouchStart={(e) => handleStart(e.touches[0].clientX)}
      onTouchMove={(e) => handleMove(e.touches[0].clientX)}
      onTouchEnd={handleEnd}
    >
      {/* Track background text */}
      <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground pointer-events-none">
        {hasPassed ? '验证通过' : '滑动完成验证 ›'}
      </div>

      {/* Progress fill */}
      <div
        className={cn(
          'absolute left-0 top-0 h-full transition-colors',
          hasPassed ? 'bg-green-500/20' : 'bg-primary/[0.15]'
        )}
        style={{ width: `${progressPercent}%` }}
      />

      {/* Thumb */}
      <motion.div
        className={cn(
          'absolute top-0 left-0 h-10 w-12 flex items-center justify-center shadow-sm',
          hasPassed
            ? 'bg-green-500 text-white'
            : 'bg-primary text-primary-foreground'
        )}
        style={{ x: sliderX }}
        transition={isDragging ? { type: 'spring', stiffness: 400, damping: 30 } : { duration: 0.2 }}
      >
        {hasPassed ? (
          <Check className="h-5 w-5" />
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        )}
      </motion.div>
    </div>
  );
}
