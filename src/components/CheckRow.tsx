'use client';

import { useId } from 'react';
import { Checkbox } from '@misoto22/folio';
import type { LucideIcon } from 'lucide-react';
import { pointsTag } from './SelectField';
import { Swap } from './motion';

interface CheckRowProps {
  label: string;
  icon?: LucideIcon;
  /** Condition or caveat, on a second quieter line */
  hint?: string;
  checked: boolean;
  /** Omit when the row is an assumption rather than a claimable bonus */
  points?: number;
  onToggle: () => void;
}

export default function CheckRow({ label, icon: Icon, hint, checked, points, onToggle }: CheckRowProps) {
  const id = useId();
  // The whole row is the label, so a press anywhere on it toggles the box
  return (
    <label
      className={`flex h-full w-full cursor-pointer items-start gap-3 rounded-2xl px-4 py-3.5 transition-[background-color,transform] duration-200 active:scale-[0.99] ${checked ? 'bg-accent-soft' : 'bg-fill hover:bg-fill-hover'}`}
    >
      <Checkbox checked={checked} onCheckedChange={onToggle} aria-labelledby={id} className="mt-0.5 rounded-[5px]" />
      <span id={id} className="flex min-w-0 flex-1 items-start gap-3">
        <span className="min-w-0 flex-1 text-sm leading-normal">
          <span className="flex items-start gap-2">
            {Icon && (
              <Icon
                aria-hidden="true"
                className={`mt-[0.1875rem] size-4 flex-none transition-colors ${checked ? 'text-accent-soft-foreground' : 'text-muted'}`}
                strokeWidth={2.2}
              />
            )}
            {label}
          </span>
          {hint && <span className={`mt-0.5 block text-xs leading-normal text-muted ${Icon ? 'pl-6' : ''}`}>{hint}</span>}
        </span>
        {points !== undefined && (
          <span
            className={`mt-px flex-none text-xs leading-5 tabular-nums ${checked ? 'font-medium text-accent-soft-foreground' : 'text-muted'}`}
          >
            <Swap id={String(checked)}>{pointsTag(points)}</Swap>
          </span>
        )}
      </span>
    </label>
  );
}
