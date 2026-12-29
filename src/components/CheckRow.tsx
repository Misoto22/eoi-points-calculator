'use client';

import { Checkbox } from '@heroui/react';
import { pointsTag } from './SelectField';
import { Swap } from './motion';

interface CheckRowProps {
  label: string;
  checked: boolean;
  /** Omit when the row is an assumption rather than a claimable bonus */
  points?: number;
  onToggle: () => void;
}

export default function CheckRow({ label, checked, points, onToggle }: CheckRowProps) {
  return (
    <Checkbox
      isSelected={checked}
      onChange={onToggle}
      className={`w-full rounded-2xl transition-[background-color,transform] duration-200 active:scale-[0.99] ${checked ? 'bg-accent-soft' : 'bg-fill hover:bg-fill-hover'}`}
    >
      <Checkbox.Content className="flex w-full items-start gap-3 px-4 py-3.5 font-normal">
        <Checkbox.Control className="mt-0.5 rounded-[5px] before:rounded-[5px]">
          <Checkbox.Indicator />
        </Checkbox.Control>
        <span className="flex-1 text-sm leading-normal">{label}</span>
        {points !== undefined && (
          <span className={`mt-px flex-none text-xs leading-5 tabular-nums ${checked ? 'font-medium text-accent-soft-foreground' : 'text-muted'}`}>
            <Swap id={String(checked)}>{pointsTag(points)}</Swap>
          </span>
        )}
      </Checkbox.Content>
    </Checkbox>
  );
}
