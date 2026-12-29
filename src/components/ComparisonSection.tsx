'use client';

import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@heroui/react';
import CheckRow from './CheckRow';
import SectionHeading from './SectionHeading';
import SelectField from './SelectField';
import { RevealSection } from './motion';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { compareTests, defaultExtras } from '@/lib/comparison';
import type { NewTestExtras, Range } from '@/lib/comparison';
import { findOccupation } from '@/lib/points';
import type { JobAssessment, PlanningDates, SharedCriteria } from '@/lib/types';
import { partnerEnglishLevels, partnerQualifications } from '@/data/pointsCriteria2027';

const SOURCES = [
  { href: 'https://www.legislation.gov.au/F2026L01742', key: 'cmp.srcLaw' },
  {
    href: 'https://www.homeaffairs.gov.au/News-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx',
    key: 'cmp.srcHomeAffairs',
  },
];

const fmtRange = (r: Range) => (r.min === r.max ? String(r.min) : `${r.min}–${r.max}`);
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const fmtDelta = (r: Range, old: number) =>
  r.min === r.max ? signed(r.min - old) : `${signed(r.min - old)} ~ ${signed(r.max - old)}`;
/** Colour only changes that hold across the whole range */
const deltaTone = (r: Range, old: number) =>
  r.min > old ? 'text-success-soft-foreground' : r.max < old ? 'text-danger' : '';
const fmtShare = (r: Range, max: number) => {
  const [lo, hi] = [Math.round((r.min / max) * 100), Math.round((r.max / max) * 100)];
  return lo === hi ? `${lo}%` : `${lo}–${hi}%`;
};

function ScoreBar({ value, max }: { value: Range; max: number }) {
  return (
    <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-default" aria-hidden="true">
      {/* Solid up to the certain score, translucent up to the possible one */}
      {[{ id: 'possible', v: value.max, tone: 'bg-accent/35' }, { id: 'certain', v: value.min, tone: 'bg-accent' }].map((b) => (
        <div
          key={b.id}
          className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out ${b.tone}`}
          style={{ width: `${(b.v / max) * 100}%` }}
        />
      ))}
    </div>
  );
}

function ScoreTile({ label, value, max }: { label: string; value: Range; max: number }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-2xl bg-fill p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-2 flex items-baseline gap-2 tabular-nums">
        <span className="text-4xl leading-none font-medium tracking-[-0.03em]">{fmtRange(value)}</span>
        <span className="text-sm text-muted">/ {max}</span>
      </div>
      <ScoreBar value={value} max={max} />
      <div className="mt-2 text-xs text-muted tabular-nums">{t('cmp.share', { share: fmtShare(value, max) })}</div>
    </div>
  );
}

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
  const [jobId, setJobId] = useState<string | null>(null);

  const comparisons = useMemo(
    () => compareTests({ shared, jobs, dates, extras, at: today }),
    [shared, jobs, dates, extras, today],
  );

  const index = Math.max(0, jobs.findIndex((j) => j.id === jobId));
  const { rows, pathways, needs } = comparisons[index];
  const base = pathways.find((p) => p.code === '189')!;
  const visibleRows = rows.filter((r) => r.old > 0 || r.next.max > 0);
  const started = base.old > 0 || shared.english !== '' || dates.birth !== '' || jobs.some((j) => j.anzsco !== '');

  const patch = (p: Partial<NewTestExtras>) => setExtras((prev) => ({ ...defaultExtras, ...prev, ...p }));
  const unanswered = { value: '', label: t('cmp.unanswered') };

  const hints: ReactNode[] = [
    needs.birth && t('cmp.needBirth'),
    needs.occupation && t('cmp.needOccupation'),
  ].filter(Boolean);

  const headline = base.next.min > base.old ? 'cmp.up' : base.next.max < base.old ? 'cmp.down'
    : base.next.min === base.next.max ? 'cmp.same' : 'cmp.unsure';

  return (
    <RevealSection id="comparison" className="mt-20">
      <SectionHeading title={t('cmp.title')} description={t('cmp.intro')} />

      <Card className="mt-6 gap-6 p-5 sm:p-7">
        {!started ? (
          <p className="m-0 py-6 text-center text-sm leading-relaxed text-pretty text-muted">{t('cmp.empty')}</p>
        ) : (
          <>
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

            <div>
              <div className="grid gap-3 sm:grid-cols-2">
                <ScoreTile label={t('cmp.oldTest')} value={{ min: base.old, max: base.old }} max={base.oldMax} />
                <ScoreTile label={t('cmp.newTest')} value={base.next} max={base.nextMax} />
              </div>
              <p className="mt-5 mb-0 text-lg leading-snug font-medium" role="status">
                {t(headline, { delta: fmtDelta(base.next, base.old) })}
              </p>
              <p className="mt-2 mb-0 text-sm leading-relaxed text-muted">{t('cmp.relative')}</p>
            </div>

            {(needs.birth || needs.occupation || needs.experience || needs.partner) && (
              <div className="grid gap-4 rounded-2xl border border-border p-5">
                <div>
                  <h3 className="m-0 text-sm font-medium">{t('cmp.refineTitle')}</h3>
                  {hints.length > 0 && (
                    <ul className="mt-2 mb-0 list-disc pl-4 text-sm leading-relaxed text-muted">
                      {hints.map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  )}
                </div>
                {needs.experience && (
                  <SelectField
                    label={t('cmp.experience')}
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

            <table className="w-full border-collapse text-sm tabular-nums">
              <caption className="pb-1 text-left text-sm font-medium">{t('cmp.factors')}</caption>
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className={`${TH} text-left`}>{t('cmp.factor')}</th>
                  <th scope="col" className={`${TH} pl-3 text-right`}>{t('cmp.oldShort')}</th>
                  <th scope="col" className={`${TH} pl-3 text-right`}>{t('cmp.newShort')}</th>
                  <th scope="col" className={`${TH} pl-3 text-right`}>{t('cmp.change')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r) => (
                  <tr key={r.key} className="border-b border-separator last:border-0">
                    <th scope="row" className="py-3 text-left font-normal">
                      {r.key === 'work' ? t('cmp.work') : t(`bd.${r.key}`)}
                      {(r.key === 'stem' || r.key === 'professionalYear') && (
                        <span className="text-muted"> · {t('cmp.removed')}</span>
                      )}
                      {r.key === 'regionalStudy' && (
                        <span className="text-muted"> · {t('cmp.regionalNote')}</span>
                      )}
                    </th>
                    <td className={TD}>{r.old}</td>
                    <td className={TD}>{fmtRange(r.next)}</td>
                    <td className={`${TD} ${deltaTone(r.next, r.old)}`}>{fmtDelta(r.next, r.old)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table className="w-full border-collapse text-sm tabular-nums">
              <caption className="pb-1 text-left text-sm font-medium">{t('cmp.visas')}</caption>
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className={`${TH} text-left`}>{t('cmp.visa')}</th>
                  <th scope="col" className={`${TH} pl-3 text-right`}>{t('cmp.oldShort')}</th>
                  <th scope="col" className={`${TH} pl-3 text-right`}>{t('cmp.newShort')}</th>
                </tr>
              </thead>
              <tbody>
                {pathways.map((p) => (
                  <tr key={p.code} className="border-b border-separator last:border-0">
                    <th scope="row" className="py-3 text-left font-normal">{p.code}</th>
                    <td className={TD}>{p.old} <span className="text-muted">/ {p.oldMax}</span></td>
                    <td className={TD}>{fmtRange(p.next)} <span className="text-muted">/ {p.nextMax}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <p className="m-0 text-xs leading-relaxed text-muted">
          {t('cmp.unpublished')}
          {SOURCES.map((s) => (
            <span key={s.key}>
              {' '}
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-muted underline underline-offset-4 transition-colors hover:text-foreground">
                {t(s.key)}
              </a>
            </span>
          ))}
        </p>
      </Card>
    </RevealSection>
  );
}

export default memo(ComparisonSection);
