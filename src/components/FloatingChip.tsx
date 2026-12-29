'use client';

import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { EASE_OUT } from './motion';

interface FloatingChipProps {
  visible: boolean;
  total: number;
  onClick: () => void;
}

/** Running score on narrow screens, shown while the results card is out of view */
export default function FloatingChip({ visible, total, onClick }: FloatingChipProps) {
  const { t } = useTranslation();

  return (
    <AnimatePresence>
      {visible && (
        <m.button
          type="button"
          onClick={onClick}
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.92 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="fixed right-5 z-40 flex cursor-pointer items-baseline gap-2 rounded-full bg-foreground px-5 py-3 text-background shadow-overlay outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background wide:hidden"
          style={{ bottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
        >
          <span className="text-xl leading-none font-medium tabular-nums">{total}</span>
          <span className="text-sm">{t('chipHint')}</span>
        </m.button>
      )}
    </AnimatePresence>
  );
}
