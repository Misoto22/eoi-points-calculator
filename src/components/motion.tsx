'use client';

import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import * as m from 'motion/react-m';
import type { ReactNode } from 'react';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Loads only the DOM animation features and honours prefers-reduced-motion */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

interface RevealProps {
  children: ReactNode;
  id?: string;
  className?: string;
  delay?: number;
}

/** Page section that rises into place the first time it enters the viewport */
export function RevealSection({ children, id, className, delay = 0 }: RevealProps) {
  return (
    <m.section
      id={id}
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.65, delay, ease: EASE_OUT }}
    >
      {children}
    </m.section>
  );
}
