'use client';

import { useTranslation } from 'react-i18next';
import { ToggleGroup, ToggleGroupItem } from '@misoto22/folio';
import { Monitor, Moon, Sun } from 'lucide-react';
import { NAV_ITEMS } from './Header';
import { Reveal, order } from './motion';
import { useTheme } from './ThemeProvider';

const LINKS = [
  { href: 'https://github.com/Misoto22/eoi-points-calculator', label: 'GitHub' },
  { href: 'https://www.linkedin.com/in/henry-misoto22/', label: 'LinkedIn' },
  { href: 'https://misoto22.com/r/eoi', label: 'Website' },
];

const THEMES = [
  { id: 'light', key: 'themeLight', icon: Sun },
  { id: 'dark', key: 'themeDark', icon: Moon },
  { id: 'system', key: 'themeSystem', icon: Monitor },
] as const;

const linkClass =
  'rounded text-sm text-muted no-underline outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus';

export default function Footer() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <footer className="mt-32 border-t border-separator pt-14">
      <Reveal className="grid gap-10 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-20">
        <p className="reveal-item m-0 max-w-[30rem] text-sm leading-relaxed text-muted">{t('disclaimer')}</p>
        <nav className="reveal-item" style={order(1)} aria-label={t('footNav')}>
          <p className="m-0 text-sm font-medium">{t('footNav')}</p>
          <ul className="m-0 mt-4 grid list-none gap-3 p-0">
            {NAV_ITEMS.map((i) => (
              <li key={i.href}>
                <a href={i.href} className={linkClass}>
                  {t(i.key)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="reveal-item" style={order(2)}>
          <p className="m-0 text-sm font-medium">{t('footLinks')}</p>
          <ul className="m-0 mt-4 grid list-none gap-3 p-0">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>

      <div className="mt-14 flex flex-col items-center gap-5">
        <span className="text-sm text-muted">© 2026 Henry Chen</span>
        <ToggleGroup
          type="single"
          variant="joined"
          size="sm"
          aria-label={t('themeHint')}
          value={theme}
          onValueChange={(value) => {
            // Pressing the current choice again reports an empty value: keep the choice
            const next = THEMES.find((x) => x.id === value);
            if (next) setTheme(next.id);
          }}
        >
          {THEMES.map(({ id, key, icon: Icon }) => (
            <ToggleGroupItem key={id} value={id} iconOnly aria-label={t(key)}>
              <Icon aria-hidden="true" />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* Outlined wordmark running off the bottom edge */}
      <Reveal>
        <svg viewBox="0 0 1152 250" className="reveal-item mt-10 block w-full pb-16 wide:pb-0" aria-hidden="true">
          <text
            x="576"
            y="262"
            textAnchor="middle"
            textLength="1130"
            lengthAdjust="spacingAndGlyphs"
            fill="none"
            stroke="var(--border)"
            strokeWidth="2"
            strokeDasharray="7 6"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 250 }}
          >
            EOI Points
          </text>
        </svg>
      </Reveal>
    </footer>
  );
}
