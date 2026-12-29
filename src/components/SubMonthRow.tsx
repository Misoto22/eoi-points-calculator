'use client';

import { CalendarDays } from 'lucide-react';
import MonthPicker from './MonthPicker';

interface SubMonthRowProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  /** Optional end month (work periods): rendered as "… to [end]" once a start exists */
  endValue?: string;
  onEndChange?: (v: string) => void;
  endPlaceholder?: string;
  /** Separator between the two pickers, e.g. 至 / to */
  endSeparator?: string;
  /** Quiet note (e.g. expiry) */
  note?: string;
  /** Danger note — wins over note */
  warn?: string;
}

/** A compact month input under its parent field: label, picker trigger(s), optional note. */
export default function SubMonthRow({
  label, value, onChange, placeholder,
  endValue, onEndChange, endPlaceholder, endSeparator,
  note, warn,
}: SubMonthRowProps) {
  const showEnd = onEndChange !== undefined && value !== '';
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-1 px-1 text-xs text-muted">
      <CalendarDays aria-hidden="true" className="mr-0.5 size-3.5 flex-none" strokeWidth={2.2} />
      <span className="flex-none">{label}</span>
      <MonthPicker value={value} onChange={onChange} placeholder={placeholder} inline label={label} />
      {showEnd && (
        <>
          <span className="flex-none">{endSeparator}</span>
          <MonthPicker
            value={endValue ?? ''}
            onChange={onEndChange}
            placeholder={endPlaceholder ?? ''}
            inline
            label={`${label} ${endSeparator ?? ''}`.trim()}
          />
        </>
      )}
      {(warn || note) && (
        <span className={`leading-normal ${warn ? 'text-danger' : ''}`}>{warn || note}</span>
      )}
    </div>
  );
}
