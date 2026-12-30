'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Autocomplete, Badge, Button, Field } from '@misoto22/folio';
import { IdCard, X } from 'lucide-react';
import { FieldLabel } from './SelectField';
import type { Occupation } from '@/data/occupations';
import { occupations } from '@/data/occupations';
import { findOccupation } from '@/lib/points';

interface OccupationFieldProps {
  anzsco: string;
  lang: 'zh' | 'en';
  onChange: (anzsco: string) => void;
}

const MAX_RESULTS = 40;
// Prebuilt lowercase index so a search keystroke doesn't re-lowercase all
// 500+ occupation names
const searchIndex = occupations.map((o) => ({ occ: o, enLower: o.en.toLowerCase() }));

function search(query: string): Occupation[] {
  const q = query.trim().toLowerCase();
  if (!q) return occupations;
  return searchIndex
    .filter((r) => r.occ.anzsco.includes(q) || r.enLower.includes(q) || r.occ.zh.includes(q))
    .map((r) => r.occ);
}

/**
 * Searchable occupation picker (name in either language, or ANZSCO code).
 * Mount with `key={lang}` so the input text follows a language switch.
 */
export default function OccupationField({ anzsco, lang, onChange }: OccupationFieldProps) {
  const { t } = useTranslation();
  const displayText = (occ: Occupation | null) => (occ ? `${occ.anzsco} · ${lang === 'zh' ? occ.zh : occ.en}` : '');

  const selected = findOccupation(anzsco);
  const selectedText = displayText(selected);
  const [query, setQuery] = useState(selectedText);

  // Untouched text of the current pick is not a search: reopening shows the full list
  const matches = useMemo(() => search(query === selectedText ? '' : query), [query, selectedText]);
  const options = matches.slice(0, MAX_RESULTS).map((occ) => ({ value: occ.anzsco, label: displayText(occ), occ }));

  // Value and text are both controlled, so the field leaves the text to us
  const pick = (value: string) => {
    onChange(value);
    setQuery(displayText(findOccupation(value)));
  };

  const clear = () => {
    onChange('');
    setQuery('');
  };

  return (
    <div className="flex items-end gap-1">
      <Field className="min-w-0 flex-1 gap-1" label={<FieldLabel icon={IdCard}>{t('jobField')}</FieldLabel>}>
        <Autocomplete
          label={t('jobField')}
          variant="quiet"
          className="h-11"
          placeholder={t('jobSearch')}
          openOnFocus
          options={options}
          value={selected?.anzsco ?? ''}
          onValueChange={pick}
          inputValue={query}
          onInputValueChange={setQuery}
          emptyMessage={t('occNo')}
          renderOption={({ occ }) => (
            <>
              <span className="w-14 flex-none text-xs tabular-nums text-muted">{occ.anzsco}</span>
              <span className="min-w-0 flex-1 text-sm">
                {lang === 'zh' ? occ.zh : occ.en}
                {lang === 'zh' && <span className="block text-xs text-muted">{occ.en}</span>}
              </span>
              <Badge size="sm">{occ.list}</Badge>
            </>
          )}
          footer={`${t('occCount', { n: options.length, m: matches.length })} · ${t('occHint')}`}
        />
      </Field>
      {selected && (
        <Button iconOnly variant="ghost" size="sm" className="mb-1 text-muted md:mb-1.5" aria-label={t('clearOcc')} onClick={clear}>
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
