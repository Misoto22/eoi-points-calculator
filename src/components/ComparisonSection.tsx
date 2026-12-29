'use client';

import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import SectionHeading from './SectionHeading';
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
const fmtDelta = (r: Range, old: number) =>
  r.min === r.max ? signed(r.min - old) : `${signed(r.min - old)} ~ ${signed(r.max - old)}`;
const fmtShare = (r: Range, max: number) => {
  const [lo, hi] = [Math.round((r.min / max) * 100), Math.round((r.max / max) * 100)];
  return lo === hi ? `${lo}%` : `${lo}–${hi}%`;
};

function ScoreBar({ value, max }: { value: Range; max: number }) {
  return (
    <div className="mt-3 h-1 relative overflow-hidden" style={{ background: 'var(--hair)' }} aria-hidden="true">
      {/* Solid up to the certain score, translucent up to the possible one */}
      {[{ v: value.max, opacity: 0.35 }, { v: value.min, opacity: 1 }].map((b) => (
        <div
          key={b.opacity}
          className="absolute inset-0 motion-reduce:transition-none"
          style={{
            background: 'var(--ink)',
            opacity: b.opacity,
            transform: `scaleX(${b.v / max})`,
            transformOrigin: 'left',
            transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      ))}
    </div>
  );
}

function ScoreCard({ label, value, max }: { label: string; value: Range; max: number }) {
  const { t } = useTranslation();
  return (
    <div className="p-5" style={{ background: 'var(--surface)', border: '1px solid var(--hair)' }}>
      <div className="text-[0.75rem]" style={{ color: 'var(--muted)' }}>{label}</div>
      <div className="mt-2 flex items-baseline gap-2 tabular-nums">
        <span className="text-[2.25rem] leading-none" style={{ fontFamily: 'var(--font-serif)' }}>{fmtRange(value)}</span>
        <span className="text-[0.8125rem]" style={{ color: 'var(--muted)' }}>/ {max}</span>
      </div>
      <ScoreBar value={value} max={max} />
      <div className="mt-2 text-[0.75rem] tabular-nums" style={{ color: 'var(--muted)' }}>
        {t('cmp.share', { share: fmtShare(value, max) })}
      </div>
    </div>
  );
}

function Choice({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-[0.75rem] leading-[1.5]" style={{ color: 'var(--ink-soft)' }}>
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 block w-full min-h-11 px-3 text-[0.8125rem]"
        style={{ background: 'var(--surface)', border: '1px solid var(--hair)', color: 'var(--ink)' }}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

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
    <section className="mt-[72px]" style={{ animation: 'eoiFadeUp 0.7s ease 0.26s backwards' }}>
      <SectionHeading num="±" title={t('cmp.title')} side="2027" />
      <p className="mt-3.5 mb-0 text-[0.78125rem] leading-[1.7] max-w-[46em]" style={{ color: 'var(--muted)' }}>
        {t('cmp.intro')}
      </p>

      {!started ? (
        <p className="mt-[26px] mb-0 text-[0.78125rem]" style={{ color: 'var(--muted)' }}>{t('cmp.empty')}</p>
      ) : (
        <>
          {jobs.length > 1 && (
            <div className="mt-5 max-w-[24em]">
              <Choice
                label={t('cmp.assessment')}
                value={jobs[index].id}
                onChange={setJobId}
                options={jobs.map((j, i) => {
                  const occ = findOccupation(j.anzsco);
                  const name = occ ? (lang === 'zh' ? occ.zh : occ.en) : t('noOccName');
                  return { value: j.id, label: `${String.fromCharCode(65 + i)} · ${name}` };
                })}
              />
            </div>
          )}

          {beforeStart && (
            <div className="mt-5 max-w-[24em]">
              <Choice
                label={t('cmp.basis')}
                value={basis}
                onChange={(v) => {
                  setBasis(v as 'start' | 'today');
                  // The 24-month answer was given for the other date
                  patch({ experience24: '' });
                }}
                options={[
                  { value: 'start', label: t('cmp.basisStart') },
                  { value: 'today', label: t('cmp.basisToday') },
                ]}
              />
              {newAt !== today && (
                <p className="mt-2 mb-0 text-[0.75rem] leading-[1.6]" style={{ color: 'var(--muted)' }}>{t('cmp.basisNote')}</p>
              )}
            </div>
          )}

          <div className="grid gap-3 mt-[26px] sm:grid-cols-2">
            <ScoreCard label={t('cmp.oldTest')} value={{ min: base.old, max: base.old }} max={base.oldMax} />
            <ScoreCard label={t('cmp.newTest')} value={base.next} max={base.nextMax} />
          </div>

          <p className="mt-4 mb-0 text-[0.9375rem] leading-[1.6]" role="status" style={{ color: 'var(--ink)' }}>
            {t(headline, { delta: fmtDelta(base.next, base.old) })}
          </p>
          <p className="mt-1.5 mb-0 text-[0.78125rem] leading-[1.7] max-w-[46em]" style={{ color: 'var(--muted)' }}>
            {t('cmp.relative')}
          </p>

          {(needs.birth || needs.occupation || needs.experience || needs.partner) && (
            <div className="mt-6 p-5" style={{ border: '1px dashed var(--muted)' }}>
              <h3 className="m-0 text-[0.8125rem] font-medium">{t('cmp.refineTitle')}</h3>
              {hints.length > 0 && (
                <ul className="mt-2 mb-0 pl-4 list-disc text-[0.78125rem] leading-[1.7]" style={{ color: 'var(--ink-soft)' }}>
                  {hints.map((h, i) => <li key={i}>{h}</li>)}
                </ul>
              )}
              <div className="grid gap-4 mt-3.5 sm:grid-cols-2">
                {needs.experience && (
                  <Choice
                    label={t(newAt === today ? 'cmp.experience' : 'cmp.experienceAtStart')}
                    value={extras.experience24}
                    onChange={(v) => patch({ experience24: v as NewTestExtras['experience24'] })}
                    options={[unanswered, { value: 'yes', label: t('cmp.yes') }, { value: 'no', label: t('cmp.no') }]}
                  />
                )}
                {needs.partner && (
                  <>
                    <Choice
                      label={t('cmp.partnerQualification')}
                      value={extras.partnerQualification}
                      onChange={(v) => patch({ partnerQualification: v as NewTestExtras['partnerQualification'] })}
                      options={[unanswered, ...partnerQualifications.map((q) => ({ value: q, label: t(`cmp.pq.${q}`) }))]}
                    />
                    <Choice
                      label={t('cmp.partnerEnglish')}
                      value={extras.partnerEnglish}
                      onChange={(v) => patch({ partnerEnglish: v as NewTestExtras['partnerEnglish'] })}
                      options={[unanswered, ...partnerEnglishLevels.map((e) => ({ value: e, label: t(`cmp.pe.${e}`) }))]}
                    />
                  </>
                )}
              </div>
              {needs.partner && (
                <p className="mt-3 mb-0 text-[0.75rem] leading-[1.6]" style={{ color: 'var(--muted)' }}>{t('cmp.partnerNote')}</p>
              )}
            </div>
          )}

          <label className="flex items-start gap-3 mt-5 text-[0.78125rem] leading-[1.6] cursor-pointer" style={{ color: 'var(--ink-soft)' }}>
            <input
              type="checkbox"
              checked={extras.prioritySkills}
              onChange={(e) => patch({ prioritySkills: e.target.checked })}
              className="mt-0.5 h-5 w-5 flex-none"
              style={{ accentColor: 'var(--ink)' }}
            />
            {t('cmp.priority')}
          </label>

          <table className="w-full mt-6 border-collapse text-[0.8125rem] tabular-nums">
            <caption className="text-left pb-2 text-[0.8125rem] font-medium">{t('cmp.factors')}</caption>
            <thead>
              <tr style={{ color: 'var(--muted)' }}>
                <th scope="col" className="text-left font-normal py-2">{t('cmp.factor')}</th>
                <th scope="col" className="text-right font-normal py-2 pl-3">{t('cmp.oldShort')}</th>
                <th scope="col" className="text-right font-normal py-2 pl-3">{t('cmp.newShort')}</th>
                <th scope="col" className="text-right font-normal py-2 pl-3">{t('cmp.change')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr key={r.key} style={{ borderTop: '1px solid var(--hair)' }}>
                  <th scope="row" className="text-left font-normal py-2.5">
                    {r.key === 'work' ? t('cmp.work') : t(`bd.${r.key}`)}
                    {(r.key === 'stem' || r.key === 'professionalYear') && (
                      <span style={{ color: 'var(--muted)' }}> · {t('cmp.removed')}</span>
                    )}
                    {r.key === 'regionalStudy' && (
                      <span style={{ color: 'var(--muted)' }}> · {t('cmp.regionalNote')}</span>
                    )}
                  </th>
                  <td className="text-right py-2.5 pl-3">{r.old}</td>
                  <td className="text-right py-2.5 pl-3 whitespace-nowrap">{fmtRange(r.next)}</td>
                  <td
                    className="text-right py-2.5 pl-3 whitespace-nowrap"
                    style={{ color: r.next.max < r.old ? 'var(--danger)' : 'var(--ink)' }}
                  >
                    {fmtDelta(r.next, r.old)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="w-full mt-7 border-collapse text-[0.8125rem] tabular-nums">
            <caption className="text-left pb-2 text-[0.8125rem] font-medium">{t('cmp.visas')}</caption>
            <thead>
              <tr style={{ color: 'var(--muted)' }}>
                <th scope="col" className="text-left font-normal py-2">{t('cmp.visa')}</th>
                <th scope="col" className="text-right font-normal py-2 pl-3">{t('cmp.oldShort')}</th>
                <th scope="col" className="text-right font-normal py-2 pl-3">{t('cmp.newShort')}</th>
              </tr>
            </thead>
            <tbody>
              {pathways.map((p) => (
                <tr key={p.code} style={{ borderTop: '1px solid var(--hair)' }}>
                  <th scope="row" className="text-left font-normal py-2.5">{p.code}</th>
                  <td className="text-right py-2.5 pl-3">
                    {p.old} <span style={{ color: 'var(--muted)' }}>/ {p.oldMax}</span>
                  </td>
                  <td className="text-right py-2.5 pl-3">
                    {fmtRange(p.next)} <span style={{ color: 'var(--muted)' }}>/ {p.nextMax}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="mt-5 mb-0 text-[0.75rem] leading-[1.7] max-w-[52em]" style={{ color: 'var(--muted)' }}>
        {t('cmp.unpublished')}
        {SOURCES.map((s) => (
          <span key={s.key}>
            {' '}
            <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t(s.key)}</a>
          </span>
        ))}
      </p>
    </section>
  );
}

export default memo(ComparisonSection);
