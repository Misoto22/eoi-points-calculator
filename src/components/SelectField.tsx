'use client';

import { Field, Select, SelectItem } from '@misoto22/folio';
import { CalendarCheck2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Swap } from './motion';

export interface SelectOption {
  value: string;
  label: string;
  /** Omit for questions that carry no points of their own */
  points?: number;
}

interface SelectFieldProps {
  label: string;
  icon?: LucideIcon;
  placeholder: string;
  options: SelectOption[];
  value: string;
  onPick: (value: string) => void;
  /** When set, the select is disabled and this note replaces the chevron. */
  lockedNote?: string;
}

/** Option values must be non-empty; '' is the "nothing claimed" option in the data */
const NONE_KEY = '_none';

export function pointsTag(points: number): string {
  return points > 0 ? `+${points}` : '±0';
}

/** Label text led by the factor's icon, for the `label` of a Field */
export function FieldLabel({ icon: Icon, children }: { icon?: LucideIcon; children: string }) {
  return (
    <span className="flex w-fit items-center gap-2 font-medium">
      {Icon && <Icon aria-hidden="true" className="size-4 flex-none text-muted" strokeWidth={2.2} />}
      {children}
    </span>
  );
}

const POINTS_CLASS = 'flex-none text-xs tabular-nums text-muted';

export default function SelectField({ label, icon, placeholder, options, value, onPick, lockedNote }: SelectFieldProps) {
  const selected = value ? options.find((o) => o.value === value) : undefined;

  return (
    <Field className="gap-1" label={<FieldLabel icon={icon}>{label}</FieldLabel>}>
      <Select
        label={label}
        variant="quiet"
        sideOffset={8}
        className="min-h-11"
        placeholder={placeholder}
        disabled={!!lockedNote}
        value={selected ? selected.value : ''}
        onValueChange={(next) => onPick(next === NONE_KEY ? '' : next)}
        valueContent={
          selected && (
            <span className="flex items-center justify-between gap-3 leading-6 whitespace-normal sm:leading-5">
              <span>{selected.label}</span>
              {selected.points !== undefined && (
                <Swap id={selected.value} className={POINTS_CLASS}>
                  {pointsTag(selected.points)}
                </Swap>
              )}
            </span>
          )
        }
        endContent={
          lockedNote && (
            <span className="ml-3 flex flex-none items-center gap-1.5 text-xs text-muted">
              <CalendarCheck2 aria-hidden="true" className="size-3.5" />
              {lockedNote}
            </span>
          )
        }
      >
        {options.map((o) => (
          <SelectItem
            key={o.value || NONE_KEY}
            value={o.value || NONE_KEY}
            endContent={o.points !== undefined && <span className={`block ${POINTS_CLASS}`}>{pointsTag(o.points)}</span>}
          >
            {o.label}
          </SelectItem>
        ))}
      </Select>
    </Field>
  );
}
