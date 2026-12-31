'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@misoto22/folio';
import { UserRound } from 'lucide-react';
import { CardHeading } from './SectionHeading';
import { FACTOR_ICONS } from './icons';
import SelectField from './SelectField';
import CheckRow from './CheckRow';
import SubMonthRow from './SubMonthRow';
import type { PlanningDates, SharedCriteria } from '@/lib/types';
import { isYm } from '@/lib/types';
import { ENGLISH_VALIDITY_MONTHS, addMonths, monthsBetween, naatiExpiryMonth } from '@/lib/timeline';
import {
  bonusFields,
  sharedBonusCriteria,
  sharedSelectCriteria,
} from '@/data/pointsCriteria';
import type { SharedSelectField } from '@/data/pointsCriteria';

interface SharedCriteriaSectionProps {
  shared: SharedCriteria;
  onPatch: (patch: Partial<SharedCriteria>) => void;
  /** When true, the age select shows the date-derived bracket and is locked. */
  ageLocked?: boolean;
  dates: PlanningDates;
  onDatesPatch: (patch: Partial<PlanningDates>) => void;
  today: string;
}

const SELECT_FIELDS: SharedSelectField[] = ['age', 'english', 'education', 'partnerStatus'];

function SharedCriteriaSection({
  shared, onPatch, ageLocked, dates, onDatesPatch, today,
}: SharedCriteriaSectionProps) {
  const { t } = useTranslation();

  // Future birth or an implied age under 18 both invalidate the derivation
  const birthWarn = isYm(dates.birth)
    ? (dates.birth >= today ? t('tlFutureBirth')
      : monthsBetween(dates.birth, today) < 18 * 12 ? t('tlUnder18') : undefined)
    : undefined;
  const englishNote = isYm(dates.englishTest)
    ? t('tlEnglishExpires', { date: addMonths(dates.englishTest, ENGLISH_VALIDITY_MONTHS) })
    : undefined;
  const naatiNote = shared.communityLanguage && isYm(dates.naatiCert)
    ? t('tlNaatiExpires', { date: naatiExpiryMonth(dates.naatiCert) })
    : undefined;

  return (
    <section id="criteria">
      <Card className="flex flex-col gap-7 rounded-[1.25rem] p-5 sm:p-6">
        <CardHeading icon={UserRound} title={t('sections.shared')} note={t('sharedNote')} />
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          {SELECT_FIELDS.map((field) => (
            <div key={field}>
              <SelectField
                label={t(`fields.${field}`)}
                icon={FACTOR_ICONS[field]}
                placeholder={t('placeholder')}
                options={sharedSelectCriteria[field].map((o) => ({
                  value: o.value,
                  label: t(`options.${field}.${o.value || 'none'}`),
                  points: o.points,
                }))}
                value={shared[field]}
                onPick={(v) => onPatch({ [field]: v })}
                lockedNote={field === 'age' && ageLocked ? t('tlDerived') : undefined}
              />
              {field === 'age' && (
                <SubMonthRow
                  label={t('tlBirth')}
                  value={dates.birth}
                  onChange={(v) => onDatesPatch({ birth: v })}
                  placeholder={t('tlPickMonth')}
                  warn={birthWarn}
                />
              )}
              {field === 'english' && (
                <SubMonthRow
                  label={t('tlTestShort')}
                  value={dates.englishTest}
                  onChange={(v) => onDatesPatch({ englishTest: v })}
                  placeholder={t('tlPickMonth')}
                  note={englishNote}
                />
              )}
            </div>
          ))}
        </div>

        <div role="group" aria-label={t('bonusCaps')}>
          <h3 className="m-0 text-sm font-medium">{t('bonusCaps')}</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {bonusFields.map((name) => (
              <div key={name} className="flex flex-col">
                <CheckRow
                  label={t(`boxes.${name}`)}
                  hint={t(`boxHints.${name}`)}
                  icon={FACTOR_ICONS[name]}
                  checked={shared[name]}
                  points={sharedBonusCriteria[name]}
                  onToggle={() => onPatch({ [name]: !shared[name] })}
                />
                {name === 'communityLanguage' && shared.communityLanguage && (
                  <SubMonthRow
                    label={t('tlCertShort')}
                    value={dates.naatiCert}
                    onChange={(v) => onDatesPatch({ naatiCert: v })}
                    placeholder={t('tlPickMonth')}
                    note={naatiNote}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </section>
  );
}

export default memo(SharedCriteriaSection);
