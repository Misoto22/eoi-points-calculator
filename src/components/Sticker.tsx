'use client';

import { useEffect, useRef, useState } from 'react';
import { Calculator, CalendarDays, ChartNoAxesColumn, Globe, Plane, Stamp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, useInView, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

interface Face { icon: LucideIcon; tile: string; tilt: number }

const SETS: Record<'score' | 'travel', Face[]> = {
  score: [
    { icon: Calculator, tile: 'from-[#6ea2ff] to-[#2b5cf0]', tilt: -8 },
    { icon: ChartNoAxesColumn, tile: 'from-[#6fdc9b] to-[#17a35c]', tilt: 6 },
    { icon: CalendarDays, tile: 'from-[#ffb978] to-[#f0722b]', tilt: -4 },
  ],
  travel: [
    { icon: Plane, tile: 'from-[#a58bfa] to-[#6539d9]', tilt: 7 },
    { icon: Globe, tile: 'from-[#6fd6ee] to-[#1a8fc4]', tilt: -6 },
    { icon: Stamp, tile: 'from-[#ff9db4] to-[#e2456f]', tilt: 5 },
  ],
};

const FACE_MS = 2600;

/** Icon sticker set inline in the headline, sized in em; flips through its set */
export default function Sticker({ set, offset = 0 }: { set: keyof typeof SETS; offset?: number }) {
  const faces = SETS[set];
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  // Off screen the flipping would only cost battery
  const inView = useInView(ref);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced || !inView) return;
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      setIndex((i) => i + 1);
      interval = setInterval(() => setIndex((i) => i + 1), FACE_MS);
    }, FACE_MS + offset);
    return () => { clearTimeout(start); clearInterval(interval); };
  }, [reduced, offset, inView]);

  const { icon: Icon, tile, tilt } = faces[index % faces.length];
  return (
    <span ref={ref} className="relative inline-block size-[0.78em] align-[-0.08em]" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.span
          key={index}
          className={`absolute inset-0 grid place-items-center rounded-[0.22em] border-[0.055em] border-white bg-linear-to-b text-white shadow-[0_0.06em_0.18em_rgb(0_0_0/0.2)] ${tile}`}
          style={{ rotate: tilt }}
          initial={{ opacity: 0, scale: 0.4, y: '35%' }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.4, y: '-35%' }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
        >
          <Icon className="size-[0.42em]" strokeWidth={2.4} />
        </m.span>
      </AnimatePresence>
    </span>
  );
}
