'use client';

import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';
import { Field } from '@misoto22/folio';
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
  const { t } = useTranslation();
  return (
    <Field className="gap-1" label={<FieldLabel icon={icon}>{label}</FieldLabel>} hint={note && <span className="block pt-0.5 leading-normal">{note}</span>}>
      <MonthPicker value={value} onChange={onChange} placeholder={t('tlPickMonth')} />
    </Field>
  );
}
