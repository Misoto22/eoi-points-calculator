'use client';

import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { useAnimatedNumber } from '@/hooks/useAnimatedNumber';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Loads only the DOM animation features and honours prefers-reduced-motion */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

// Layout effect in the browser (hide before the first paint), no-op warning-free on the server
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface RevealProps {
  children: ReactNode;
  as?: 'div' | 'ul' | 'ol' | 'tbody' | 'section';
  className?: string;
  onMouseLeave?: () => void;
}

/**
 * Plays the entrance of its `.reveal-item` / `.reveal-line` descendants once,
 * when it first scrolls into view (see globals.css). The animations are plain
 * CSS on transform and opacity, so scrolling never waits for JavaScript. The
 * server and the first render output everything visible; only elements still
 * below the fold are then hidden.
 */
export function Reveal({ children, as: Tag = 'div', className, onMouseLeave }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<'wait' | 'in' | undefined>(undefined);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setState('wait');
    const io = new IntersectionObserver(
      ([entry]) => {
        // Also counts when an anchor jump has already carried the page past it
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        setState('in');
        io.disconnect();
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref as never} className={className} data-reveal={state} onMouseLeave={onMouseLeave}>
      {children}
    </Tag>
  );
}

/** Position of a `.reveal-item` in its group's stagger */
export function order(i: number): CSSProperties {
  return { '--i': i } as CSSProperties;
}

/** Number that rolls to each new value */
export function Roll({ value }: { value: number }) {
  return <>{useAnimatedNumber(value)}</>;
}

/** Replays a short entrance whenever `id` changes, for text that swaps in place */
export function Swap({ id, children, className = '' }: { id: string | number; children: ReactNode; className?: string }) {
  return (
    <span key={id} className={`swap ${className}`}>
      {children}
    </span>
  );
}
