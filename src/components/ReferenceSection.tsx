'use client';

import { memo } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Chip, Disclosure } from '@heroui/react';
import { ArrowUpRight } from 'lucide-react';
import SectionHeading from './SectionHeading';
import { RevealSection } from './motion';
import type { Evaluation } from '@/lib/points';
import { invitationRounds } from '@/data/invitationRounds';
import { states } from '@/data/stateLists';

interface ReferenceSectionProps {
  evaluation: Evaluation;
}

function ReferencePanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="gap-0 p-0">
      <Disclosure>
        <Disclosure.Heading className="m-0">
          <Disclosure.Trigger className="flex w-full items-center gap-4 rounded-3xl px-5 py-5 text-left text-base font-medium sm:px-7">
            {title}
            <Disclosure.Indicator className="text-muted" />
          </Disclosure.Trigger>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="px-3 pt-0 pb-4 sm:px-5">{children}</Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </Card>
  );
}

function ReferenceSection({ evaluation }: ReferenceSectionProps) {
  const { t } = useTranslation();

  const jobsWithOcc = evaluation.jobs.filter((je) => je.occupation);

  return (
    <RevealSection id="reference" className="mt-20">
      <SectionHeading title={t('sections.reference')} />

      <div className="mt-6 grid gap-3">
        <ReferencePanel title={t('roundsTitle')}>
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
            <tbody>
              {invitationRounds.map((r) => (
                <tr key={r.date} className="border-b border-separator last:border-0">
                  <td className="py-3 pr-3">{r.date}</td>
                  <td className="py-3 pr-3 text-muted">{r.visa}</td>
                  <td className="py-3 pr-3 text-right">{r.minimumPoints}</td>
                  <td className="py-3 text-right">{r.invitations.toLocaleString('en-US')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 mb-0 max-w-[60rem] text-sm leading-relaxed text-muted">{t('roundsNote')}</p>
        </ReferencePanel>

        <ReferencePanel title={t('statesTitle')}>
          <p className="mt-0 mb-3 max-w-[60rem] text-sm leading-relaxed text-muted">{t('statesIntro')}</p>
          <ul className="m-0 list-none p-0">
            {states.map((s) => {
              // Which of the selected occupations this state can nominate, per visa
              const jobMarks = jobsWithOcc.map((je) => ({
                tag: String.fromCharCode(65 + je.index),
                visas: je.pathways
                  .filter((p) => (p.code === '190' || p.code === '491') && p.states.includes(s.code))
                  .map((p) => p.code),
              })).filter((mark) => mark.visas.length > 0);

              return (
                <li key={s.code} className="flex items-start gap-4 border-b border-separator py-4 last:border-0">
                  <span className="w-11 flex-none text-sm font-medium">{s.code}</span>
                  <div className="min-w-0 flex-1 text-sm leading-normal">
                    {t(`states.${s.code}.how`)}
                    <span className="mt-0.5 block text-muted">{t(`states.${s.code}.tip`)}</span>
                    {jobMarks.length > 0 && (
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        {jobMarks.map((mark) => (
                          <Chip key={mark.tag} size="sm" variant="soft" color="success" className="tabular-nums">
                            {mark.tag} {mark.visas.join(' · ')}
                          </Chip>
                        ))}
                      </span>
                    )}
                  </div>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-my-2 inline-flex flex-none items-center gap-1 rounded-lg py-2 text-sm text-muted no-underline outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {t('visit')}
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 mb-0 text-xs text-muted">{t('statesNote')}</p>
        </ReferencePanel>
      </div>
    </RevealSection>
  );
}

export default memo(ReferenceSection);
