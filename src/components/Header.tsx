'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { Moon, Sun } from 'lucide-react';
import * as m from 'motion/react-m';
import HeroTitle from './HeroTitle';
import { EASE_OUT } from './motion';
import { useTheme } from './ThemeProvider';

export function todayLabel(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

const NAV_ITEMS = [
  { href: '#criteria', key: 'sections.shared' },
  { href: '#assessments', key: 'sections.jobs' },
  { href: '#timeline', key: 'sections.timeline' },
  { href: '#reference', key: 'sections.reference' },
];

/** Floating bar: transparent at the top, a narrower frosted pill once scrolled */
function NavBar() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();

  // In standalone mode the body is the scroller (see globals.css), so
  // listen on both — scroll events don't bubble from body to window.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled((window.scrollY || document.body.scrollTop) > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.body.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.body.removeEventListener('scroll', onScroll);
    };
  }, []);

  const lang = i18n.language?.startsWith('zh') ? 'zh' : 'en';
  // Header only renders after HomeClient's mounted gate, so matchMedia is safe
  const isDark = theme === 'system'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : theme === 'dark';

  return (
    <div className="sticky top-0 z-40 px-3" style={{ paddingTop: 'calc(12px + env(safe-area-inset-top, 0px))' }}>
      <div
        className={`mx-auto flex h-14 items-center justify-between gap-4 rounded-full border pr-2.5 pl-5 transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-out ${
          scrolled
            ? 'max-w-[58rem] border-border bg-surface/80 shadow-overlay backdrop-blur-xl'
            : 'max-w-[75rem] border-transparent'
        }`}
      >
        <span className="flex-none text-[0.9375rem] font-semibold tracking-[-0.02em]">EOI Points</span>

        <nav className="hidden items-center gap-1 whitespace-nowrap lg:flex">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-sm text-muted no-underline outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
            >
              {t(item.key)}
            </a>
          ))}
        </nav>

        <div className="flex flex-none items-center gap-1.5">
          <ToggleButtonGroup
            aria-label={t('language')}
            size="sm"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[lang]}
            onSelectionChange={(keys) => {
              const [next] = keys;
              if (next) i18n.changeLanguage(String(next));
            }}
          >
            <ToggleButton id="zh">中文</ToggleButton>
            <ToggleButton id="en">EN</ToggleButton>
          </ToggleButtonGroup>
          <Button isIconOnly variant="ghost" className="rounded-full" aria-label={t('themeHint')} onPress={() => setTheme(isDark ? 'light' : 'dark')}>
            <m.span
              key={isDark ? 'dark' : 'light'}
              className="grid place-items-center"
              initial={{ rotate: -60, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
            >
              {isDark ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            </m.span>
          </Button>
        </div>
      </div>
    </div>
  );
}

const heroLinkBase =
  'inline-flex h-12 items-center rounded-full px-6 text-[0.9375rem] font-medium no-underline outline-none transition-[transform,background-color,opacity] duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background';

export default function Header() {
  const { t } = useTranslation();

  return (
    // Fragment: the bar must be a direct child of the page container so
    // position:sticky can pin it for the whole page, not just the header.
    <>
      <NavBar />
      <header className="mx-auto max-w-[60rem] px-5 pt-20 pb-20 text-center sm:pt-28 sm:pb-24">
        <HeroTitle title={t('title')} sweep />
        <p className="mx-auto mt-6 mb-0 max-w-[36rem] text-base leading-relaxed text-pretty text-muted sm:text-lg">{t('subtitle')}</p>
        <m.div
          className="mt-9 flex flex-wrap justify-center gap-3"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
        >
          <a href="#criteria" className={`${heroLinkBase} bg-foreground text-background hover:opacity-85`}>{t('heroStart')}</a>
          <a href="#reference" className={`${heroLinkBase} bg-default text-default-foreground hover:bg-default-hover`}>{t('heroReference')}</a>
        </m.div>
      </header>
    </>
  );
}
