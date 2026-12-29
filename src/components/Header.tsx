'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@heroui/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import Hero from './Hero';
import Logo from './Logo';
import { EASE_OUT } from './motion';
import { useTheme } from './ThemeProvider';

export function todayLabel(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

export const NAV_ITEMS = [
  { href: '#criteria', key: 'sections.shared' },
  { href: '#assessments', key: 'sections.jobs' },
  { href: '#comparison', key: 'cmp.nav' },
  { href: '#timeline', key: 'sections.timeline' },
  { href: '#reference', key: 'sections.reference' },
];

const navLink =
  'rounded-full text-muted no-underline outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus';
const pill =
  'inline-flex items-center justify-center rounded-full text-sm font-medium no-underline outline-none transition-[transform,background-color,opacity] duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** Floating bar: transparent at the top, a narrower frosted pill once scrolled */
function NavBar() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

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

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const isZh = i18n.language?.startsWith('zh');
  // Header only renders after HomeClient's mounted gate, so matchMedia is safe
  const isDark = theme === 'system'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : theme === 'dark';

  return (
    <div className="sticky top-0 z-40 px-3 sm:px-6" style={{ paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))' }}>
      <div
        aria-hidden="true"
        className={`nav-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 transition-opacity duration-300 ${scrolled ? 'opacity-100' : 'opacity-0'}`}
      />
      <div
        className={`relative mx-auto flex h-14 items-center justify-between gap-4 rounded-full pr-2.5 pl-5 ring-1 transition-[max-width,background-color,box-shadow] duration-500 ease-out ring-inset ${
          scrolled || menuOpen
            ? 'max-w-[66rem] bg-default/80 ring-border backdrop-blur-lg'
            : 'max-w-[72rem] ring-transparent'
        }`}
      >
        <a href="#top" className="rounded-lg text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-focus"><Logo /></a>

        <nav className="hidden items-center whitespace-nowrap lg:flex">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} className={`px-2 py-2 text-sm font-medium xl:px-3 ${navLink}`}>{t(item.key)}</a>
          ))}
        </nav>

        <div className="flex flex-none items-center gap-0.5">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full px-3 text-muted"
            aria-label={`${t('language')}: ${isZh ? 'English' : '中文'}`}
            onPress={() => i18n.changeLanguage(isZh ? 'en' : 'zh')}
          >
            {isZh ? 'EN' : '中文'}
          </Button>
          <Button isIconOnly size="sm" variant="ghost" className="rounded-full text-muted" aria-label={t('themeHint')} onPress={() => setTheme(isDark ? 'light' : 'dark')}>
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
          <a href="#criteria" className={`${pill} ml-2 h-9 bg-foreground px-4 text-background hover:opacity-85 max-sm:hidden`}>{t('heroStart')}</a>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            className="rounded-full lg:hidden"
            aria-label={t('menu')}
            aria-expanded={menuOpen}
            onPress={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <m.nav
              className="absolute inset-x-0 top-full mt-2 grid origin-top gap-1 rounded-3xl bg-overlay p-3 shadow-overlay lg:hidden"
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              {NAV_ITEMS.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className={`px-4 py-3 text-base font-medium ${navLink}`}>
                  {t(item.key)}
                </a>
              ))}
            </m.nav>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function Header() {
  const { t } = useTranslation();

  return (
    // Fragment: the bar must be a direct child of the page container so
    // position:sticky can pin it for the whole page, not just the header.
    <>
      <NavBar />
      <Hero title={t('title')} subtitle={t('subtitle')}>
        <m.div
          className="flex flex-col justify-center gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
        >
          <a href="#criteria" className={`${pill} h-12 bg-foreground px-5 text-background hover:opacity-85 sm:h-10`}>{t('heroStart')}</a>
          <a href="#comparison" className={`${pill} h-12 bg-default px-5 text-default-foreground hover:bg-default-hover sm:h-10`}>{t('heroCompare')}</a>
        </m.div>
      </Hero>
    </>
  );
}
