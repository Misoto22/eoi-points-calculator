'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@heroui/react';
import { Share } from 'lucide-react';

const DISMISS_KEY = 'eoi-install-dismissed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Install guidance: iOS Safari has no install banner, so browsing (non-
 * standalone) visitors get a one-time "share → add to Home Screen" hint;
 * Chromium browsers get a custom install button via beforeinstallprompt.
 */
export default function InstallPrompt() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'ios' | 'chromium' | null>(null);
  const bipRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY)) return;
    } catch { /* private mode */ }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const ua = navigator.userAgent;
    // iPadOS ≥13 reports a Mac UA; the touch check catches it
    const isIos = /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|chrome|android/i.test(ua);
    if (isIos && isSafari) {
      setMode('ios');
      return;
    }

    const onBip = (e: Event) => {
      e.preventDefault();
      bipRef.current = e as BeforeInstallPromptEvent;
      setMode('chromium');
    };
    window.addEventListener('beforeinstallprompt', onBip);
    return () => window.removeEventListener('beforeinstallprompt', onBip);
  }, []);

  if (!mode) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* private mode */ }
    setMode(null);
  };

  const install = async () => {
    const bip = bipRef.current;
    if (!bip) return;
    await bip.prompt();
    await bip.userChoice;
    setMode(null);
  };

  return (
    <Card
      role="status"
      aria-live="polite"
      className="fixed right-4 left-4 z-50 gap-0 p-5 shadow-overlay sm:left-auto sm:w-[22rem]"
      style={{ bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}
    >
      <p className="m-0 text-sm font-medium">{t('pwaTitle')}</p>
      <p className="m-0 mt-1.5 text-sm leading-relaxed text-muted">
        {mode === 'ios' ? (
          <>
            {t('pwaIosHintPre')} <Share aria-hidden="true" className="-mt-1 inline size-4" /> {t('pwaIosHintPost')}
          </>
        ) : (
          t('pwaChromiumHint')
        )}
      </p>
      <div className="mt-4 flex items-center gap-2">
        {mode === 'chromium' && <Button size="sm" onPress={install}>{t('pwaInstall')}</Button>}
        <Button size="sm" variant="tertiary" onPress={dismiss}>{t('pwaLater')}</Button>
      </div>
    </Card>
  );
}
