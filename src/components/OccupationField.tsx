'use client';

import { useMemo, useState } from 'react';
import type { Key } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, ComboBox, Input, ListBox } from '@heroui/react';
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
  const items = useMemo(() => {
    const shown = matches.slice(0, MAX_RESULTS);
    // The combobox reads the pick's text from the collection, so keep it present
    return selected && !shown.includes(selected) ? [selected, ...shown] : shown;
  }, [matches, selected]);

  // Value and text are both controlled, so the combobox leaves the text to us
  const pick = (key: Key | null) => {
    if (key === null) return;
    onChange(String(key));
    setQuery(displayText(findOccupation(String(key))));
  };

  const clear = () => {
    onChange('');
    setQuery('');
  };

  return (
    <ComboBox
      fullWidth
      variant="secondary"
      menuTrigger="focus"
      allowsEmptyCollection
      items={items}
      inputValue={query}
      onInputChange={setQuery}
      value={selected ? selected.anzsco : null}
      onChange={pick}
    >
      <FieldLabel icon={IdCard}>{t('jobField')}</FieldLabel>
      <div className="flex items-center gap-1">
        <ComboBox.InputGroup className="flex-1">
          <Input placeholder={t('jobSearch')} className="h-11" />
          <ComboBox.Trigger />
        </ComboBox.InputGroup>
        {selected && (
          <Button isIconOnly slot={null} variant="ghost" size="sm" className="text-muted" aria-label={t('clearOcc')} onPress={clear}>
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      <ComboBox.Popover>
        <ListBox<Occupation>
          className="max-h-72"
          renderEmptyState={() => <p className="m-0 px-3 py-4 text-sm text-muted">{t('occNo')}</p>}
        >
          {(o: Occupation) => (
            <ListBox.Item id={o.anzsco} textValue={displayText(o)}>
              <span className="w-14 flex-none text-xs tabular-nums text-muted">{o.anzsco}</span>
              <span className="min-w-0 flex-1 text-sm">
                {lang === 'zh' ? o.zh : o.en}
                {lang === 'zh' && <span className="block text-xs text-muted">{o.en}</span>}
              </span>
              <Chip size="sm" variant="soft">{o.list}</Chip>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          )}
        </ListBox>
        <p className="m-0 border-t border-separator px-4 py-2.5 text-xs text-muted">
          {t('occCount', { n: Math.min(MAX_RESULTS, matches.length), m: matches.length })} · {t('occHint')}
        </p>
      </ComboBox.Popover>
    </ComboBox>
  );
}
