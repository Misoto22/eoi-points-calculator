'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@heroui/react';
import SectionHeading from './SectionHeading';
import SelectField from './SelectField';
import CheckRow from './CheckRow';
import SubMonthRow from './SubMonthRow';
import { RevealSection } from './motion';
import type { PlanningDates, SharedCriteria } from '@/lib/types';
import { isYm } from '@/lib/types';
import { ENGLISH_VALIDITY_MONTHS, addMonths, monthsBetween, naatiExpiryMonth } from '@/lib/timeline';
import {
  bonusGroups,
  sharedBonusCriteria,
  sharedSelectCriteria,
} from '@/data/pointsCriteria';
import type { SharedBonusField, SharedSelectField } from '@/data/pointsCriteria';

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
    <RevealSection id="criteria">
      <SectionHeading title={t('sections.shared')} description={t('sharedNote')} />

      <Card className="mt-6 gap-8 p-5 sm:p-7">
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          {SELECT_FIELDS.map((field) => (
            <div key={field}>
              <SelectField
                label={t(`fields.${field}`)}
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

        {bonusGroups.map((group) => (
          <div key={group.id} role="group" aria-label={t(`groups.${group.id}`)}>
            <h3 className="m-0 text-sm font-medium">{t(`groups.${group.id}`)}</h3>
            <div className="mt-3 grid gap-2">
              {group.items.map((name: SharedBonusField) => (
                <div key={name}>
                  <CheckRow
                    label={t(`boxes.${name}`)}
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
        ))}
      </Card>
    </RevealSection>
  );
}

export default memo(SharedCriteriaSection);
