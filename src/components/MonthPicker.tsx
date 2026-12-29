'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Popover } from '@heroui/react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { isYm } from '@/lib/types';

interface MonthPickerProps {
  /** Trigger element id so an external <label htmlFor> can target it */
  id?: string;
  value: string;               // YYYY-MM or ''
  onChange: (value: string) => void;
  placeholder: string;
  /** Compact trigger for sub-rows under a parent field */
  inline?: boolean;
  /** Screen-reader label for triggers without an external <label> (inline rows) */
  label?: string;
}

const MONTH_COUNT = 12;
const YEAR_RANGE = { min: 1900, max: 2100 };

/** Localized short month names via Intl — no i18n keys needed */
function monthNames(lang: string): string[] {
  const fmt = new Intl.DateTimeFormat(lang.startsWith('zh') ? 'zh-CN' : 'en', { month: 'short' });
  return Array.from({ length: MONTH_COUNT }, (_, i) => fmt.format(new Date(2000, i, 1)));
}

function toYm(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

/** Month picker: year stepper (or typed year) + 12-month grid. Emits YYYY-MM strings. */
export default function MonthPicker({ id, value, onChange, placeholder, inline, label }: MonthPickerProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [yearDraft, setYearDraft] = useState('');

  const valid = isYm(value);
  const names = useMemo(() => monthNames(i18n.language ?? 'en'), [i18n.language]);

  const showYear = (year: number) => {
    const y = Math.min(YEAR_RANGE.max, Math.max(YEAR_RANGE.min, year));
    setViewYear(y);
    setYearDraft(String(y));
  };

  const onOpenChange = (next: boolean) => {
    if (next) showYear(valid ? Number(value.slice(0, 4)) : new Date().getFullYear());
    setOpen(next);
  };

  const commit = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  // A complete year typed in the box moves the grid; anything else reverts on blur
  const onYearInput = (raw: string) => {
    const draft = raw.replace(/\D/g, '').slice(0, 4);
    setYearDraft(draft);
    const y = Number(draft);
    if (draft.length === 4 && y >= YEAR_RANGE.min && y <= YEAR_RANGE.max) setViewYear(y);
  };

  const now = new Date();

  return (
    <div className={inline ? 'inline-flex max-w-full items-center' : 'flex w-full items-center gap-1'}>
      <Popover isOpen={open} onOpenChange={onOpenChange}>
        <Button
          id={id}
          size={inline ? 'sm' : 'md'}
          variant="ghost"
          className={inline
            ? 'h-8 rounded-lg px-2 text-[0.8125rem] font-normal'
            : 'h-11 min-w-0 flex-1 justify-between rounded-field bg-fill px-3 font-normal hover:bg-fill-hover md:h-11'}
        >
          {label && <span className="sr-only">{label}</span>}
          <span className={valid ? 'tabular-nums text-foreground' : 'text-muted'}>
            {valid ? value.replace('-', ' / ') : placeholder}
          </span>
          {!inline && <CalendarDays aria-hidden="true" className="text-muted" />}
        </Button>
        <Popover.Content placement="bottom start" className="w-[17rem]">
          <Popover.Dialog aria-label={label ?? placeholder} className="p-3">
            <div className="flex items-center justify-between gap-2">
              <Button isIconOnly size="sm" variant="ghost" aria-label={t('prevYear')} onPress={() => showYear(viewYear - 1)}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Input
                aria-label={t('year')}
                inputMode="numeric"
                variant="secondary"
                value={yearDraft}
                onChange={(e) => onYearInput(e.target.value)}
                onBlur={() => setYearDraft(String(viewYear))}
                className="w-20 text-center font-medium tabular-nums"
              />
              <Button isIconOnly size="sm" variant="ghost" aria-label={t('nextYear')} onPress={() => showYear(viewYear + 1)}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1">
              {names.map((name, i) => {
                const ym = toYm(viewYear, i + 1);
                const selected = ym === value;
                return (
                  <Button
                    key={ym}
                    size="sm"
                    variant={selected ? 'primary' : 'ghost'}
                    aria-pressed={selected}
                    onPress={() => commit(ym)}
                    className="h-10 w-full rounded-xl px-0 font-normal md:h-10"
                  >
                    {name}
                  </Button>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between">
              <Button size="sm" variant="ghost" className="text-muted" onPress={() => commit('')}>{t('tlClear')}</Button>
              <Button size="sm" variant="ghost" className="text-muted" onPress={() => commit(toYm(now.getFullYear(), now.getMonth() + 1))}>
                {t('tlThisMonth')}
              </Button>
            </div>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
      {valid && (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={`${t('tlClear')} ${label ?? ''}`.trim()}
          onPress={() => onChange('')}
          className={`text-muted ${inline ? 'size-7 md:size-7' : ''}`}
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
