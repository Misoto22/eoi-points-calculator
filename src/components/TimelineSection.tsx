'use client';

import { memo, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@heroui/react';
import SectionHeading from './SectionHeading';
import { RevealSection } from './motion';
import { groupCauses, monthsBetween } from '@/lib/timeline';
import type { TimelineResult } from '@/lib/timeline';
import TimelineChart from './TimelineChart';
import type { JobAssessment, PlanningDates } from '@/lib/types';
import { isYm } from '@/lib/types';
import { findOccupation } from '@/lib/points';

interface TimelineSectionProps {
  /** Read-only: all dates are edited next to their source fields */
  dates: PlanningDates;
  jobs: JobAssessment[];
  timeline: TimelineResult;
  goal: number;
  today: string;
}

function TimelineSection({ dates, jobs, timeline, goal, today }: TimelineSectionProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('zh') ? 'zh' : 'en';
  // Hovering a legend row highlights the matching marker on the chart
  const [focusEvent, setFocusEvent] = useState<number | null>(null);

  // Stable identity keeps the memoized chart from reconciling on hover
  const seriesLabels = useMemo(() => jobs.map((j) => {
    const occ = findOccupation(j.anzsco);
    return occ ? (lang === 'zh' ? occ.zh : occ.en) : t('noOccName');
  }), [jobs, lang, t]);

  const hasAnyDate = isYm(dates.birth) || isYm(dates.englishTest)
    || jobs.some((j) => isYm(j.ausWorkStart) || isYm(j.overseasWorkStart) || isYm(j.assessmentDate));
  const over45 = isYm(dates.birth) && monthsBetween(dates.birth, today) >= 45 * 12;

  return (
    <RevealSection id="timeline" className="mt-20">
      <SectionHeading title={t('sections.timeline')} description={t('tlNote')} />

      <Card className="mt-6 gap-0 p-5 sm:p-7">
        {over45 && <p className="m-0 text-sm text-danger">{t('tlOver45')}</p>}
        {!over45 && !(hasAnyDate && timeline.events.length > 0) && (
          <p className="m-0 py-6 text-center text-sm leading-relaxed text-pretty text-muted">{t('tlEmpty')}</p>
        )}
        {!over45 && hasAnyDate && timeline.events.length > 0 && (
          <>
            <TimelineChart timeline={timeline} goal={goal} today={today} focusEventIndex={focusEvent} seriesLabels={seriesLabels} />
            {/* Event legend: numbers match the chart markers; identical causes
                across assessments are merged with their tags (A · B · C). */}
            <ol className="m-0 mt-4 list-none p-0" onMouseLeave={() => setFocusEvent(null)}>
              {timeline.events.map((e, i) => {
                const danger = e.warning || e.delta < 0 || e.causes.some((c) => c.kind === 'eligibilityEnd');
                const label = groupCauses(e.causes)
                  .map((g) => `${g.jobTags.length ? `${g.jobTags.join(' · ')} ` : ''}${t(g.labelKey, g.params ?? {})}`)
                  .join('　');
                return (
                  <li
                    key={e.date}
                    onMouseEnter={() => setFocusEvent(i)}
                    className={`-mx-3 grid grid-cols-[1.25rem_4rem_1fr_auto_2rem] items-baseline gap-x-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-fill ${danger ? 'text-danger' : ''}`}
                  >
                    <span className={`tabular-nums ${danger ? '' : 'text-muted'}`}>{i + 1}</span>
                    <span className={`text-xs tabular-nums ${danger ? '' : 'text-muted'}`}>{e.date}</span>
                    <span className="min-w-0 leading-normal">{label}</span>
                    <span className="tabular-nums">
                      {e.warning ? '⚠' : e.delta === 0 ? '±0' : `${e.delta > 0 ? '+' : ''}${e.delta}`}
                    </span>
                    <span className="text-right font-medium tabular-nums text-foreground">{e.warning ? '' : e.scoreAfter}</span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </Card>
    </RevealSection>
  );
}

export default memo(TimelineSection);
