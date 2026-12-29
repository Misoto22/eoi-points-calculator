'use client';

import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@heroui/react';
import { ArrowDown, ArrowUp, Scale } from 'lucide-react';
import CheckRow from './CheckRow';
import SectionHeading from './SectionHeading';
import SelectField from './SelectField';
import { RevealSection } from './motion';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { compareTests, defaultExtras } from '@/lib/comparison';
import type { NewTestExtras, Range } from '@/lib/comparison';
import { findOccupation } from '@/lib/points';
import type { JobAssessment, PlanningDates, SharedCriteria } from '@/lib/types';
import { NEW_TEST_START, partnerEnglishLevels, partnerQualifications } from '@/data/pointsCriteria2027';

const START_MONTH = NEW_TEST_START.slice(0, 7);

const SOURCES = [
  { href: 'https://www.legislation.gov.au/F2026L01742', key: 'cmp.srcLaw' },
  {
    href: 'https://www.homeaffairs.gov.au/News-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx',
    key: 'cmp.srcHomeAffairs',
  },
];

const fmtRange = (r: Range) => (r.min === r.max ? String(r.min) : `${r.min}–${r.max}`);
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const fmtDelta = (r: Range, old: number) => (r.min === r.max ? signed(r.min - old) : `${signed(r.min - old)} ~ ${signed(r.max - old)}`);
/** Colour only changes that hold across the whole range */
const deltaTone = (r: Range, old: number) => (r.min > old ? 'text-success-soft-foreground' : r.max < old ? 'text-danger' : '');
const fmtShare = (r: Range, max: number) => {
  const [lo, hi] = [Math.round((r.min / max) * 100), Math.round((r.max / max) * 100)];
  return lo === hi ? `${lo}%` : `${lo}–${hi}%`;
};

function ScoreBar({ value, max }: { value: Range; max: number }) {
  return (
    <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-default" aria-hidden="true">
      {/* Solid up to the certain score, translucent up to the possible one */}
      {[
        { id: 'possible', v: value.max, tone: 'bg-accent/35' },
        { id: 'certain', v: value.min, tone: 'bg-accent' },
      ].map((b) => (
        <div
          key={b.id}
          className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out ${b.tone}`}
          style={{ width: `${(b.v / max) * 100}%` }}
        />
      ))}
    </div>
  );
}

/** Dashboard-style metric card */
function Metric({
  label,
  value,
  unit,
  note,
  tone = '',
  children,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  note?: string;
  tone?: string;
  children?: ReactNode;
}) {
  return (
    <Card className={`${GLASS} gap-0 p-5`}>
      <div className="text-sm text-muted">{label}</div>
      <div className={`mt-3 flex items-baseline gap-1.5 tabular-nums ${tone}`}>
        <span className="flex items-center gap-1.5 font-display text-[1.75rem] leading-none font-medium tracking-[-0.03em] whitespace-nowrap">
          {value}
        </span>
        {unit && <span className="text-sm whitespace-nowrap text-muted">{unit}</span>}
      </div>
      {children}
      {note && <div className="mt-3 text-xs leading-normal text-muted">{note}</div>}
    </Card>
  );
}

const GLASS = 'rounded-[1.25rem] bg-surface/90';
const TH = 'py-2 text-xs font-medium text-muted';
const TD = 'py-3 pl-3 text-right whitespace-nowrap';

interface ComparisonSectionProps {
  /** Raw answers: exact months score more precisely than the derived brackets */
  shared: SharedCriteria;
  jobs: JobAssessment[];
  dates: PlanningDates;
  today: string;
}

/** Current vs 1 July 2027 points test, from the answers already in the form */
function ComparisonSection({ shared, jobs, dates, today }: ComparisonSectionProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('zh') ? 'zh' : 'en';
  const [stored, setExtras] = useLocalStorage<NewTestExtras>('eoi-cmp-extras', defaultExtras);
  const extras = useMemo(() => ({ ...defaultExtras, ...stored }), [stored]);
  // The new test cannot apply before its start month, so that is the default
  const [basis, setBasis] = useLocalStorage<'start' | 'today'>('eoi-cmp-basis', 'start');
  const beforeStart = today < START_MONTH;
  const newAt = beforeStart && basis === 'start' ? START_MONTH : today;
  const [jobId, setJobId] = useState<string | null>(null);

  const comparisons = useMemo(
    () => compareTests({ shared, jobs, dates, extras, at: today, newAt }),
    [shared, jobs, dates, extras, today, newAt],
  );

  const index = Math.max(
    0,
    jobs.findIndex((j) => j.id === jobId),
  );
  const { rows, pathways, needs } = comparisons[index];
  const base = pathways.find((p) => p.code === '189')!;
  const visibleRows = rows.filter((r) => r.old > 0 || r.next.max > 0);
  const started = base.old > 0 || shared.english !== '' || dates.birth !== '' || jobs.some((j) => j.anzsco !== '');

  const patch = (p: Partial<NewTestExtras>) => setExtras((prev) => ({ ...defaultExtras, ...prev, ...p }));
  const unanswered = { value: '', label: t('cmp.unanswered') };

  const hints: ReactNode[] = [needs.birth && t('cmp.needBirth'), needs.occupation && t('cmp.needOccupation')].filter(Boolean);

  const headline =
    base.next.min > base.old
      ? 'cmp.up'
      : base.next.max < base.old
        ? 'cmp.down'
        : base.next.min === base.next.max
          ? 'cmp.same'
          : 'cmp.unsure';

  const deltaKnown = base.next.min === base.next.max;
  const DeltaIcon = base.next.min > base.old ? ArrowUp : base.next.max < base.old ? ArrowDown : null;
  const oldShare = fmtShare({ min: base.old, max: base.old }, base.oldMax);

  return (
    <RevealSection id="comparison" className="mt-32">
      <SectionHeading
        icon={Scale}
        eyebrow={t('cmp.title')}
        lead={t('head.comparison.lead')}
        tail={t('head.comparison.tail')}
        description={t('cmp.intro')}
      />

      <div className="stage stage-lavender mt-10 grid gap-3 rounded-[1.75rem] p-3 sm:rounded-[2.5rem] sm:p-8">
        {!started ? (
          <Card className={`${GLASS} px-6 py-16`}>
            <p className="m-0 text-center text-base leading-relaxed text-pretty text-muted">{t('cmp.empty')}</p>
          </Card>
        ) : (
          <>
            {(jobs.length > 1 || beforeStart) && (
              <Card className={`${GLASS} gap-3 p-5 sm:p-6`}>
                <div className="grid gap-4 lg:grid-cols-2">
                  {jobs.length > 1 && (
                    <SelectField
                      label={t('cmp.assessment')}
                      placeholder={t('placeholder')}
                      value={jobs[index].id}
                      onPick={setJobId}
                      options={jobs.map((j, i) => {
                        const occ = findOccupation(j.anzsco);
                        const name = occ ? (lang === 'zh' ? occ.zh : occ.en) : t('noOccName');
                        return { value: j.id, label: `${String.fromCharCode(65 + i)} · ${name}` };
                      })}
                    />
                  )}
                  {beforeStart && (
                    <SelectField
                      label={t('cmp.basis')}
                      placeholder={t('placeholder')}
                      value={basis}
                      onPick={(v) => {
                        setBasis(v as 'start' | 'today');
                        // The 24-month answer was given for the other date
                        patch({ experience24: '' });
                      }}
                      options={[
                        { value: 'start', label: t('cmp.basisStart') },
                        { value: 'today', label: t('cmp.basisToday') },
                      ]}
                    />
                  )}
                </div>
                {newAt !== today && <p className="m-0 text-xs leading-relaxed text-muted">{t('cmp.basisNote')}</p>}
              </Card>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label={t('cmp.oldTest')} value={base.old} unit={`/ ${base.oldMax}`}>
                <ScoreBar value={{ min: base.old, max: base.old }} max={base.oldMax} />
              </Metric>
              <Metric label={t('cmp.newTest')} value={fmtRange(base.next)} unit={`/ ${base.nextMax}`}>
                <ScoreBar value={base.next} max={base.nextMax} />
              </Metric>
              <Metric
                label={t('cmp.change')}
                value={
                  <>
                    {DeltaIcon && <DeltaIcon aria-hidden="true" className="size-5" strokeWidth={2.5} />}
                    {fmtDelta(base.next, base.old)}
                  </>
                }
                tone={deltaTone(base.next, base.old)}
                note={deltaKnown ? undefined : t('cmp.rangeNote')}
              />
              <Metric
                label={t('cmp.shareLabel')}
                value={
                  <>
                    <span className="text-muted">{oldShare}</span>
                    <span className="text-base text-muted">→</span>
                    {fmtShare(base.next, base.nextMax)}
                  </>
                }
              />
            </div>

            <div className="grid items-start gap-3 lg:grid-cols-2">
              <Card className={`${GLASS} gap-0 p-5 sm:p-6`}>
                <table className="w-full border-collapse text-sm tabular-nums">
                  <caption className="pb-3 text-left text-base font-medium">{t('cmp.factors')}</caption>
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className={`${TH} text-left`}>
                        {t('cmp.factor')}
                      </th>
                      <th scope="col" className={`${TH} pl-3 text-right`}>
                        {t('cmp.oldShort')}
                      </th>
                      <th scope="col" className={`${TH} pl-3 text-right`}>
                        {t('cmp.newShort')}
                      </th>
                      <th scope="col" className={`${TH} pl-3 text-right`}>
                        {t('cmp.change')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((r) => (
                      <tr key={r.key} className="border-b border-separator last:border-0">
                        <th scope="row" className="py-3 text-left font-normal">
                          {r.key === 'work' ? t('cmp.work') : t(`bd.${r.key}`)}
                          {(r.key === 'stem' || r.key === 'professionalYear') && <span className="text-muted"> · {t('cmp.removed')}</span>}
                          {r.key === 'regionalStudy' && <span className="text-muted"> · {t('cmp.regionalNote')}</span>}
                        </th>
                        <td className={TD}>{r.old}</td>
                        <td className={TD}>{fmtRange(r.next)}</td>
                        <td className={`${TD} ${deltaTone(r.next, r.old)}`}>{fmtDelta(r.next, r.old)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              <div className="grid gap-3">
                <Card className={`${GLASS} gap-5 p-5 sm:p-6`}>
                  <div>
                    <p className="m-0 text-base leading-snug font-medium" role="status">
                      {t(headline, { delta: fmtDelta(base.next, base.old) })}
                    </p>
                    <p className="mt-2 mb-0 text-sm leading-relaxed text-muted">{t('cmp.relative')}</p>
                  </div>

                  {(needs.birth || needs.occupation || needs.experience || needs.partner) && (
                    <div className="grid gap-4 border-t border-separator pt-5">
                      <div>
                        <h3 className="m-0 text-sm font-medium">{t('cmp.refineTitle')}</h3>
                        {hints.length > 0 && (
                          <ul className="mt-2 mb-0 list-disc pl-4 text-sm leading-relaxed text-muted">
                            {hints.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      {needs.experience && (
                        <SelectField
                          label={t(newAt === today ? 'cmp.experience' : 'cmp.experienceAtStart')}
                          placeholder={unanswered.label}
                          value={extras.experience24}
                          onPick={(v) => patch({ experience24: v as NewTestExtras['experience24'] })}
                          options={[unanswered, { value: 'yes', label: t('cmp.yes') }, { value: 'no', label: t('cmp.no') }]}
                        />
                      )}
                      {needs.partner && (
                        <>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <SelectField
                              label={t('cmp.partnerQualification')}
                              placeholder={unanswered.label}
                              value={extras.partnerQualification}
                              onPick={(v) => patch({ partnerQualification: v as NewTestExtras['partnerQualification'] })}
                              options={[unanswered, ...partnerQualifications.map((q) => ({ value: q, label: t(`cmp.pq.${q}`) }))]}
                            />
                            <SelectField
                              label={t('cmp.partnerEnglish')}
                              placeholder={unanswered.label}
                              value={extras.partnerEnglish}
                              onPick={(v) => patch({ partnerEnglish: v as NewTestExtras['partnerEnglish'] })}
                              options={[unanswered, ...partnerEnglishLevels.map((e) => ({ value: e, label: t(`cmp.pe.${e}`) }))]}
                            />
                          </div>
                          <p className="m-0 text-xs leading-relaxed text-muted">{t('cmp.partnerNote')}</p>
                        </>
                      )}
                    </div>
                  )}

                  <CheckRow
                    label={t('cmp.priority')}
                    checked={extras.prioritySkills}
                    onToggle={() => patch({ prioritySkills: !extras.prioritySkills })}
                  />
                </Card>

                <Card className={`${GLASS} gap-0 p-5 sm:p-6`}>
                  <table className="w-full border-collapse text-sm tabular-nums">
                    <caption className="pb-3 text-left text-base font-medium">{t('cmp.visas')}</caption>
                    <thead>
                      <tr className="border-b border-border">
                        <th scope="col" className={`${TH} text-left`}>
                          {t('cmp.visa')}
                        </th>
                        <th scope="col" className={`${TH} pl-3 text-right`}>
                          {t('cmp.oldShort')}
                        </th>
                        <th scope="col" className={`${TH} pl-3 text-right`}>
                          {t('cmp.newShort')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pathways.map((p) => (
                        <tr key={p.code} className="border-b border-separator last:border-0">
                          <th scope="row" className="py-3 text-left font-normal">
                            {p.code}
                          </th>
                          <td className={TD}>
                            {p.old} <span className="text-muted">/ {p.oldMax}</span>
                          </td>
                          <td className={TD}>
                            {fmtRange(p.next)} <span className="text-muted">/ {p.nextMax}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>

      <p className="mx-auto mt-5 mb-0 max-w-[56rem] px-3 text-center text-xs text-pretty leading-relaxed text-muted">
        {t('cmp.unpublished')}
        {SOURCES.map((s) => (
          <span key={s.key}>
            {' '}
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted underline underline-offset-4 transition-colors hover:text-foreground"
            >
              {t(s.key)}
            </a>
          </span>
        ))}
      </p>
    </RevealSection>
  );
}

export default memo(ComparisonSection);
