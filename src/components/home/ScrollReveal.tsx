'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  threshold?: number;
}

/**
 * Lightweight client scroll-reveal wrapper for below-the-fold Home page sections and cards.
 * Uses IntersectionObserver (triggerOnce) with immediate visibility for reduced-motion,
 * low-data mode, or elements already within/above the viewport.
 */
export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  threshold = 0.12,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowData =
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-low-data') === 'true';

    if (prefersReducedMotion || isLowData || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const revealIfInOrAboveViewport = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.95) {
        setIsVisible(true);
        return true;
      }
      return false;
    };

    if (revealIfInOrAboveViewport()) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(el);

    const handleScrollFallback = () => {
      if (revealIfInOrAboveViewport()) {
        observer.disconnect();
        window.removeEventListener('scroll', handleScrollFallback);
      }
    };
    window.addEventListener('scroll', handleScrollFallback, { passive: true });

    const safetyTimer = window.setTimeout(() => {
      setIsVisible(true);
      observer.disconnect();
    }, 8000);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollFallback);
      window.clearTimeout(safetyTimer);
    };
  }, [threshold]);

  return (
    <div
      ref={ref}
      style={delayMs > 0 && isVisible ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`transition-all duration-500 ease-out motion-reduce:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}
