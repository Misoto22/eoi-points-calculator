'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useAnimatedNumber } from '@/hooks/useAnimatedNumber';
import { EASE_OUT } from './motion';

const DELTA_VISIBLE_MS = 1400;

/** Rolling score with a brief "+10" / "−5" badge whenever it changes */
export default function ScoreNumber({ value }: { value: number }) {
  const display = useAnimatedNumber(value);
  const [previous, setPrevious] = useState(value);
  const [delta, setDelta] = useState<{ amount: number; id: number } | null>(null);

  // Derived during render (not in an effect) so the badge starts with the roll
  if (previous !== value) {
    setPrevious(value);
    setDelta({ amount: value - previous, id: (delta?.id ?? 0) + 1 });
  }

  useEffect(() => {
    if (!delta) return;
    const timer = setTimeout(() => setDelta(null), DELTA_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [delta]);

  return (
    <span className="relative inline-block" aria-hidden="true">
      <span className="font-display text-7xl leading-none font-medium tracking-[-0.04em] tabular-nums">{display}</span>
      <AnimatePresence>
        {delta && (
          <m.span
            key={delta.id}
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className={`absolute -top-1 left-full ml-2 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
              delta.amount > 0 ? 'bg-success-soft text-success-soft-foreground' : 'bg-danger-soft text-danger-soft-foreground'
            }`}
          >
            {delta.amount > 0 ? '+' : '−'}{Math.abs(delta.amount)}
          </m.span>
        )}
      </AnimatePresence>
    </span>
  );
}
