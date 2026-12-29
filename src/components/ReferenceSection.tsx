'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Chip } from '@heroui/react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import FrameCard from './FrameCard';
import SectionHeading from './SectionHeading';
import { Reveal, order } from './motion';
import type { Evaluation } from '@/lib/points';
import { invitationRounds } from '@/data/invitationRounds';
import { states } from '@/data/stateLists';

interface ReferenceSectionProps {
  evaluation: Evaluation;
}

function ReferenceSection({ evaluation }: ReferenceSectionProps) {
  const { t } = useTranslation();

  const jobsWithOcc = evaluation.jobs.filter((je) => je.occupation);

  return (
    <section id="reference" className="mt-32">
      <SectionHeading
        icon={BookOpen}
        eyebrow={t('sections.reference')}
        lead={t('head.reference.lead')}
        tail={t('head.reference.tail')}
        description={t('head.reference.desc')}
      />

      <FrameCard
        className="mt-10"
        well={
          <>
            <h3 className="m-0 mb-3 text-base font-medium">{t('roundsTitle')}</h3>
            {/* No pass/fail marker here on purpose: `minimumPoints` is only the
              trades floor (see data file note) — comparing the user's score
              against it would read as "you qualify" when they likely don't. */}
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="py-2 pr-3 font-medium">{t('roundsDate')}</th>
                  <th className="py-2 pr-3 font-medium">{t('roundsVisa')}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t('roundsMin')}</th>
                  <th className="py-2 text-right font-medium">{t('roundsInv')}</th>
                </tr>
              </thead>
              <Reveal as="tbody">
                {invitationRounds.map((r, i) => (
                  <tr key={r.date} style={order(i)} className="reveal-item border-b border-separator last:border-0">
                    <td className="py-3 pr-3">{r.date}</td>
                    <td className="py-3 pr-3 text-muted">{r.visa}</td>
                    <td className="py-3 pr-3 text-right">{r.minimumPoints}</td>
                    <td className="py-3 text-right">{r.invitations.toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </Reveal>
            </table>
          </>
        }
      >
        <p className="m-0 max-w-[60rem] text-sm leading-relaxed text-muted">{t('roundsNote')}</p>
      </FrameCard>

      <Reveal className="mt-16 max-w-[46rem]">
        <h3 className="reveal-item m-0 text-xl font-medium tracking-[-0.01em]">{t('statesTitle')}</h3>
        <p className="reveal-item mt-2 mb-0 text-sm leading-relaxed text-muted" style={order(1)}>
          {t('statesIntro')}
        </p>
      </Reveal>
      <Reveal as="ul" className="m-0 mt-6 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {states.map((s, i) => {
          // Which of the selected occupations this state can nominate, per visa
          const jobMarks = jobsWithOcc
            .map((je) => ({
              tag: String.fromCharCode(65 + je.index),
              visas: je.pathways.filter((p) => (p.code === '190' || p.code === '491') && p.states.includes(s.code)).map((p) => p.code),
            }))
            .filter((mark) => mark.visas.length > 0);

          return (
            <li key={s.code} style={order(i)} className="reveal-item group min-w-0">
              <Card className="h-full gap-0 rounded-[1.25rem] p-5 transition-transform duration-300 ease-out hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl leading-none font-medium tracking-[-0.02em]">{s.code}</span>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.code} ${t('visit')}`}
                    className="-m-1 grid size-9 place-items-center rounded-full bg-default text-default-foreground outline-none transition-colors hover:bg-default-hover focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </div>
                <p className="mt-5 mb-0 text-sm leading-normal font-medium text-pretty">{t(`states.${s.code}.how`)}</p>
                <p className="mt-1.5 mb-0 text-sm leading-normal text-pretty text-muted">{t(`states.${s.code}.tip`)}</p>
                {jobMarks.length > 0 && (
                  <span className="mt-4 flex flex-wrap gap-1.5">
                    {jobMarks.map((mark) => (
                      <Chip key={mark.tag} size="sm" variant="soft" color="success" className="tabular-nums">
                        {mark.tag} {mark.visas.join(' · ')}
                      </Chip>
                    ))}
                  </span>
                )}
              </Card>
            </li>
          );
        })}
      </Reveal>
      <p className="mt-4 mb-0 text-xs text-muted">{t('statesNote')}</p>
    </section>
  );
}

export default memo(ReferenceSection);
