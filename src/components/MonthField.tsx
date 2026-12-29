'use client';

import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';
import { FieldLabel } from './SelectField';
import MonthPicker from './MonthPicker';

interface MonthFieldProps {
  label: string;
  icon?: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  /** Muted helper line under the field */
  note?: string;
}

/** Labelled, full-width month field */
export default function MonthField({ label, icon, value, onChange, note }: MonthFieldProps) {
  const id = useId();
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <FieldLabel icon={icon} htmlFor={id}>{label}</FieldLabel>
      <MonthPicker id={id} value={value} onChange={onChange} placeholder={t('tlPickMonth')} />
      {note && <p className="m-0 mt-0.5 text-xs leading-normal text-muted">{note}</p>}
    </div>
  );
}
