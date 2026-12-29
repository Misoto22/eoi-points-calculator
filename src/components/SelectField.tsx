'use client';

import { Label, ListBox, Select } from '@heroui/react';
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

/** Collection keys must be non-empty; '' is the "nothing claimed" option in the data */
const NONE_KEY = '_none';

export function pointsTag(points: number): string {
  return points > 0 ? `+${points}` : '±0';
}

/** Field label led by the factor's icon */
export function FieldLabel({ icon: Icon, htmlFor, children }: { icon?: LucideIcon; htmlFor?: string; children: string }) {
  return (
    <Label htmlFor={htmlFor} className="flex w-fit items-center gap-2">
      {Icon && <Icon aria-hidden="true" className="size-4 flex-none text-muted" strokeWidth={2.2} />}
      {children}
    </Label>
  );
}

export default function SelectField({ label, icon, placeholder, options, value, onPick, lockedNote }: SelectFieldProps) {
  const selected = value ? options.find((o) => o.value === value) : undefined;

  return (
    <Select
      fullWidth
      variant="secondary"
      placeholder={placeholder}
      isDisabled={!!lockedNote}
      value={selected ? selected.value : null}
      onChange={(key) => onPick(key === null || key === NONE_KEY ? '' : String(key))}
    >
      <FieldLabel icon={icon}>{label}</FieldLabel>
      <Select.Trigger className="min-h-11 items-center">
        <Select.Value>
          {selected ? (
            <span className="flex items-center justify-between gap-3">
              <span>{selected.label}</span>
              {selected.points !== undefined && (
                <Swap id={selected.value} className="flex-none text-xs tabular-nums text-muted">
                  {pointsTag(selected.points)}
                </Swap>
              )}
            </span>
          ) : (
            placeholder
          )}
        </Select.Value>
        {lockedNote ? (
          <span className="ml-3 flex flex-none items-center gap-1.5 text-xs text-muted">
            <CalendarCheck2 aria-hidden="true" className="size-3.5" />
            {lockedNote}
          </span>
        ) : (
          <Select.Indicator />
        )}
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={o.value || NONE_KEY} id={o.value || NONE_KEY} textValue={o.label}>
              <span className="flex-1">{o.label}</span>
              {o.points !== undefined && <span className="flex-none text-xs tabular-nums text-muted">{pointsTag(o.points)}</span>}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
