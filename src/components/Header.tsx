'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@misoto22/folio';
import { Menu, Moon, Sun, X, Calculator, Scale } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import Hero from './Hero';
import Logo from './Logo';
import { EASE_OUT, Swap, order } from './motion';
import { useTheme } from './ThemeProvider';

export function todayLabel(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

export const NAV_ITEMS = [
  { href: '#calculator', key: 'footNav' },
  { href: '#comparison', key: 'cmp.nav' },
  { href: '#timeline', key: 'sections.timeline' },
  { href: '#reference', key: 'sections.reference' },
];

const navLink =
  'rounded-full text-muted no-underline outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus';
const pill =
  'inline-flex items-center justify-center rounded-full text-sm font-medium no-underline outline-none transition-[transform,background-color,opacity] duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** href of the section under the bar, or null above the first one */
function useActiveSection(): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const sections = NAV_ITEMS.map((i) => document.querySelector(i.href)).filter((el) => el !== null);
    // A thin band a third of the way down the screen decides which one is current
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const href = `#${e.target.id}`;
          if (e.isIntersecting) setActive(href);
          else setActive((prev) => (prev === href ? null : prev));
        }
      },
      { rootMargin: '-33% 0px -66% 0px' },
    );
    sections.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

/** Section links with a pill that slides to the current one */
function SectionLinks() {
  const { t, i18n } = useTranslation();
  const active = useActiveSection();
  const navRef = useRef<HTMLElement | null>(null);
  const [pillBox, setPillBox] = useState<{ x: number; w: number } | null>(null);

  useEffect(() => {
    const place = () => {
      const link = active ? navRef.current?.querySelector<HTMLElement>(`a[href="${active}"]`) : null;
      setPillBox(link ? { x: link.offsetLeft, w: link.offsetWidth } : null);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active, i18n.language]);

  return (
    <nav ref={navRef} className="relative hidden items-center whitespace-nowrap md:flex">
      <span
        aria-hidden="true"
        className={`absolute left-0 h-8 rounded-full bg-default transition-[transform,width,opacity] duration-400 ease-out ${pillBox ? 'opacity-100' : 'opacity-0'}`}
        style={pillBox ? { width: pillBox.w, transform: `translateX(${pillBox.x}px)` } : undefined}
      />
      {NAV_ITEMS.map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={active === item.href ? 'true' : undefined}
          className={`relative px-3.5 py-1.5 text-sm font-medium ${navLink} ${active === item.href ? '!text-foreground' : ''}`}
        >
          {t(item.key)}
        </a>
      ))}
    </nav>
  );
}

/** Language and theme switches */
function Preferences() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const isZh = i18n.language?.startsWith('zh');
  // Header only renders after HomeClient's mounted gate, so matchMedia is safe
  const isDark = theme === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';

  const switchTheme = (origin: Element) => {
    const apply = () => setTheme(isDark ? 'light' : 'dark');
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    const box = origin.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document
      .startViewTransition(() => flushSync(apply))
      .ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 550, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {
        /* transition skipped, e.g. pressed twice: the theme is already applied */
      });
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="min-w-9 rounded-full px-2.5 text-muted"
        aria-label={`${t('language')}: ${isZh ? 'English' : '中文'}`}
        onClick={() => i18n.changeLanguage(isZh ? 'en' : 'zh')}
      >
        <Swap id={isZh ? 'zh' : 'en'}>{isZh ? 'EN' : '中文'}</Swap>
      </Button>
      <Button
        iconOnly
        size="sm"
        variant="ghost"
        className="rounded-full text-muted"
        aria-label={t('themeHint')}
        onClick={(e) => switchTheme(e.currentTarget)}
      >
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
    </>
  );
}

/**
 * Floating bar: bare at the top, a solid pill once scrolled. Opaque on purpose:
 * page text showing through it was hard to read, and blurring what is behind it
 * made up about a quarter of the drawing cost of a scroll.
 */
function NavBar() {
  const { t } = useTranslation();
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="sticky top-0 z-40 px-3 sm:px-6" style={{ paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))' }}>
      <div className="relative mx-auto flex h-14 max-w-[52rem] items-center justify-between gap-4 pr-3 pl-5">
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 rounded-full bg-surface shadow-overlay ring-1 ring-border/60 transition-[opacity,transform] duration-300 ease-out ${
            scrolled || menuOpen ? 'opacity-100' : 'scale-[0.98] opacity-0'
          }`}
        />
        <a href="#top" className="rounded-lg text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-focus">
          <Logo />
        </a>

        <SectionLinks />

        <div className="hidden flex-none items-center gap-0.5 md:flex">
          <Preferences />
        </div>
        <Button
          iconOnly
          size="sm"
          variant="ghost"
          className="rounded-full md:hidden"
          aria-label={t('menu')}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <Swap id={String(menuOpen)} className="!grid">
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Swap>
        </Button>

        <AnimatePresence>
          {menuOpen && (
            <m.div
              className="absolute inset-x-0 top-full mt-2 origin-top rounded-3xl bg-overlay p-3 shadow-overlay md:hidden"
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              <nav className="grid gap-1">
                {NAV_ITEMS.map((item, i) => (
                  <a
                    key={item.href}
                    href={item.href}
                    style={order(i)}
                    onClick={() => setMenuOpen(false)}
                    className={`list-enter px-4 py-3 text-base font-medium ${navLink}`}
                  >
                    {t(item.key)}
                  </a>
                ))}
              </nav>
              <div className="mt-2 flex items-center justify-between border-t border-separator px-2 pt-3">
                <Preferences />
              </div>
            </m.div>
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
          <a href="#calculator" className={`${pill} gap-2 h-12 bg-foreground px-5 text-background hover:opacity-85 sm:h-10`}>
            <Calculator aria-hidden="true" className="size-4" strokeWidth={2.2} />
            {t('heroStart')}
          </a>
          <a href="#comparison" className={`${pill} gap-2 h-12 bg-default px-5 text-default-foreground hover:bg-default-hover sm:h-10`}>
            <Scale aria-hidden="true" className="size-4" strokeWidth={2.2} />
            {t('heroCompare')}
          </a>
        </m.div>
      </Hero>
    </>
  );
}
