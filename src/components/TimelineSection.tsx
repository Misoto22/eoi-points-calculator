'use client';

import { memo, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChartSpline } from 'lucide-react';
import FrameCard from './FrameCard';
import SectionHeading from './SectionHeading';
import { Reveal, order } from './motion';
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
  const seriesLabels = useMemo(
    () =>
      jobs.map((j) => {
        const occ = findOccupation(j.anzsco);
        return occ ? (lang === 'zh' ? occ.zh : occ.en) : t('noOccName');
      }),
    [jobs, lang, t],
  );

  const hasAnyDate =
    isYm(dates.birth) ||
    isYm(dates.englishTest) ||
    jobs.some((j) => isYm(j.ausWorkStart) || isYm(j.overseasWorkStart) || isYm(j.assessmentDate));
  const over45 = isYm(dates.birth) && monthsBetween(dates.birth, today) >= 45 * 12;
  const drawable = !over45 && hasAnyDate && timeline.events.length > 0;

  return (
    <section id="timeline" className="mt-32">
      <SectionHeading
        icon={ChartSpline}
        eyebrow={t('sections.timeline')}
        lead={t('head.timeline.lead')}
        tail={t('head.timeline.tail')}
        description={t('head.timeline.desc')}
      />

      <FrameCard
        className="mt-10"
        well={
          drawable ? (
            <TimelineChart timeline={timeline} goal={goal} today={today} focusEventIndex={focusEvent} seriesLabels={seriesLabels} />
          ) : (
            <p className={`m-0 py-14 text-center text-base leading-relaxed text-pretty ${over45 ? 'text-danger' : 'text-muted'}`}>
              {over45 ? t('tlOver45') : t('tlEmpty')}
            </p>
          )
        }
      >
        {drawable && (
          <>
            {/* Event legend: numbers match the chart markers; identical causes
                across assessments are merged with their tags (A · B · C). */}
            <Reveal as="ol" className="m-0 list-none p-0" onMouseLeave={() => setFocusEvent(null)}>
              {timeline.events.map((e, i) => {
                const danger = e.warning || e.delta < 0 || e.causes.some((c) => c.kind === 'eligibilityEnd');
                const label = groupCauses(e.causes)
                  .map((g) => `${g.jobTags.length ? `${g.jobTags.join(' · ')} ` : ''}${t(g.labelKey, g.params ?? {})}`)
                  .join('　');
                return (
                  <li
                    key={e.date}
                    onMouseEnter={() => setFocusEvent(i)}
                    style={order(i)}
                    className={`reveal-item -mx-3 grid grid-cols-[1.25rem_4rem_1fr_auto_2rem] items-baseline gap-x-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-fill ${danger ? 'text-danger' : ''}`}
                  >
                    <span className={`tabular-nums ${danger ? '' : 'text-muted'}`}>{i + 1}</span>
                    <span className={`text-xs tabular-nums ${danger ? '' : 'text-muted'}`}>{e.date}</span>
                    <span className="min-w-0 leading-normal">{label}</span>
                    <span className="tabular-nums">{e.warning ? '⚠' : e.delta === 0 ? '±0' : `${e.delta > 0 ? '+' : ''}${e.delta}`}</span>
                    <span className="text-right font-medium tabular-nums text-foreground">{e.warning ? '' : e.scoreAfter}</span>
                  </li>
                );
              })}
            </Reveal>
            <hr className="my-4 border-0 border-t border-separator" />
          </>
        )}
        <p className="m-0 text-xs leading-relaxed text-muted">{t('tlNote')}</p>
      </FrameCard>
    </section>
  );
}

export default memo(TimelineSection);
