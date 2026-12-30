'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Collapsible, CollapsibleContent, CollapsibleTrigger } from '@misoto22/folio';
import { ChevronDown, FileCheck2, Trash2 } from 'lucide-react';
import { FACTOR_ICONS } from './icons';
import SelectField from './SelectField';
import CheckRow from './CheckRow';
import MonthField from './MonthField';
import OccupationField from './OccupationField';
import SubMonthRow from './SubMonthRow';
import type { JobAssessment } from '@/lib/types';
import { isYm } from '@/lib/types';
import type { JobEvaluation } from '@/lib/points';
import { jobSelectCriteria, professionalYearPoints } from '@/data/pointsCriteria';
import type { JobSelectField } from '@/data/pointsCriteria';
import { assessingAuthority } from '@/data/assessingAuthorities';
import { addMonths } from '@/lib/timeline';

interface JobCardProps {
  job: JobAssessment;
  evaluation: JobEvaluation;
  canRemove: boolean;
  /** Fields whose bracket is derived from the entered work period */
  ausWorkLocked: boolean;
  overseasWorkLocked: boolean;
  /** Accordion: collapsed cards render as a one-line summary row */
  collapsed: boolean;
  // Handlers take the id so they stay referentially stable and memo holds:
  // a keystroke in one card doesn't re-render the others
  onPatch: (id: string, patch: Partial<JobAssessment>) => void;
  onRemove: (id: string) => void;
  onToggle: (id: string) => void;
}

const SELECT_FIELDS: JobSelectField[] = ['ausWork', 'overseasWork'];
// Optional work-period inputs under each experience select — one home per fact
const START_FIELD: Record<JobSelectField, 'ausWorkStart' | 'overseasWorkStart'> = {
  ausWork: 'ausWorkStart',
  overseasWork: 'overseasWorkStart',
};
const END_FIELD: Record<JobSelectField, 'ausWorkEnd' | 'overseasWorkEnd'> = {
  ausWork: 'ausWorkEnd',
  overseasWork: 'overseasWorkEnd',
};

function JobCard({
  job, evaluation, canRemove, ausWorkLocked, overseasWorkLocked, collapsed, onPatch, onRemove, onToggle,
}: JobCardProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('zh') ? 'zh' : 'en';
  const patch = (p: Partial<JobAssessment>) => onPatch(job.id, p);
  const locked: Record<JobSelectField, boolean> = { ausWork: ausWorkLocked, overseasWork: overseasWorkLocked };

  const occ = evaluation.occupation;
  const tag = String.fromCharCode(65 + evaluation.index);

  let assessmentNote: string | undefined;
  if (job.anzsco) {
    const info = assessingAuthority(job.anzsco);
    if (info.validityYears === null) {
      assessmentNote = info.authority;
    } else if (isYm(job.assessmentDate)) {
      assessmentNote = t('tlExpiresOn', {
        authority: info.authority,
        years: info.validityYears,
        date: addMonths(job.assessmentDate, info.validityYears * 12),
      });
    } else {
      assessmentNote = t('tlAuthorityNote', { authority: info.authority, years: info.validityYears });
    }
  }

  return (
    <Card className="rounded-[1.25rem]">
      <Collapsible open={!collapsed} onOpenChange={() => onToggle(job.id)}>
        <div className="flex items-center gap-1 pr-3">
          <h3 className="m-0 min-w-0 flex-1">
            <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-3 rounded-[1.25rem] px-5 py-4 text-left sm:px-6">
              <span className="grid size-8 flex-none place-items-center rounded-[0.625rem] bg-accent-soft font-display text-sm font-medium text-accent-soft-foreground">{tag}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {occ ? (lang === 'zh' ? occ.zh : occ.en) : <span className="text-muted">{t('jobCaps')}</span>}
              </span>
              {collapsed && (
                <span className="hidden flex-none items-center gap-1.5 sm:flex">
                  {job.ausWork && <Badge size="sm">{t('chipAus', { v: job.ausWork })}</Badge>}
                  {job.overseasWork && <Badge size="sm">{t('chipOvs', { v: job.overseasWork })}</Badge>}
                  {job.professionalYear && <Badge size="sm">PY</Badge>}
                </span>
              )}
              <span className="flex-none text-xs text-muted">
                {t('jobSubtotal')}{' '}
                <span className="text-base font-medium tabular-nums text-foreground">{evaluation.base}</span>
              </span>
              <ChevronDown aria-hidden="true" className="-mx-px size-4.5 flex-none text-muted transition-transform duration-250 group-data-[state=open]:-rotate-180" strokeWidth={2} />
            </CollapsibleTrigger>
          </h3>
          {canRemove && (
            <Button iconOnly size="sm" variant="ghost" className="text-muted hover:text-danger" aria-label={t('removeJob')} onClick={() => onRemove(job.id)}>
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>

        <CollapsibleContent>
          <div className="grid gap-6 px-5 pt-3 pb-6 sm:px-6 sm:pb-7">
            <OccupationField key={lang} anzsco={job.anzsco} lang={lang} onChange={(anzsco) => patch({ anzsco })} />

            <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
              {SELECT_FIELDS.map((field) => {
                const start = job[START_FIELD[field]];
                const end = job[END_FIELD[field]];
                return (
                  <div key={field}>
                    <SelectField
                      label={t(`fields.${field}`)}
                      icon={FACTOR_ICONS[field]}
                      placeholder={t('placeholder')}
                      options={jobSelectCriteria[field].map((o) => ({
                        value: o.value,
                        label: t(`options.${field}.${o.value || 'none'}`),
                        points: o.points,
                      }))}
                      value={job[field]}
                      onPick={(v) => patch({ [field]: v })}
                      lockedNote={locked[field] ? t('tlDerived') : undefined}
                    />
                    {/* Precise alternative to the bracket: a work period that derives it
                        (10-year window; empty end = ongoing) */}
                    <SubMonthRow
                      label={t('jobStartMonth')}
                      value={start}
                      onChange={(v) => patch({ [START_FIELD[field]]: v })}
                      placeholder={t('tlPickMonth')}
                      endValue={end}
                      onEndChange={(v) => patch({ [END_FIELD[field]]: v })}
                      endPlaceholder={t('tlOngoing')}
                      endSeparator={t('jobEndSep')}
                      warn={isYm(start) && isYm(end) && end < start ? t('tlEndBeforeStart') : undefined}
                    />
                  </div>
                );
              })}
            </div>

            <MonthField
              label={t('tlAssessDate')}
              icon={FileCheck2}
              value={job.assessmentDate}
              onChange={(v) => patch({ assessmentDate: v })}
              note={assessmentNote}
            />

            <CheckRow
              label={t('pyLabel')}
              hint={t('pyHint')}
              icon={FACTOR_ICONS.professionalYear}
              checked={job.professionalYear}
              points={professionalYearPoints}
              onToggle={() => patch({ professionalYear: !job.professionalYear })}
            />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

export default memo(JobCard);
