'use client';

import { memo, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Chip } from '@heroui/react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarClock,
  ClipboardList,
  Diff,
  Flag,
  Gauge,
  IdCard,
  Landmark,
  ListChecks,
  Percent,
  Scale,
  Sparkles,
  Star,
  Stamp,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import CheckRow from './CheckRow';
import { EmptyState, Fact, IconTile, Note } from './Fact';
import { FACTOR_ICONS } from './icons';
import SectionHeading from './SectionHeading';
import SelectField from './SelectField';
import { useInView } from 'motion/react';
import { Reveal, Roll, Swap, order } from './motion';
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
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 1 });
  return (
    <div ref={ref} className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-default" aria-hidden="true">
      {/* Solid up to the certain score, translucent up to the possible one */}
      {[
        { id: 'possible', v: value.max, tone: 'bg-accent/35' },
        { id: 'certain', v: value.min, tone: 'bg-accent' },
      ].map((b) => (
        <div
          key={b.id}
          className={`absolute inset-0 rounded-full transition-transform duration-1000 ease-out ${b.tone}`}
          style={{ transform: `translateX(${inView ? (b.v / max) * 100 - 100 : -100}%)` }}
        />
      ))}
    </div>
  );
}

function RollRange({ value }: { value: Range }) {
  return (
    <>
      <Roll value={value.min} />
      {value.min !== value.max && (
        <>
          –<Roll value={value.max} />
        </>
      )}
    </>
  );
}

/** Dashboard-style metric card */
function Metric({
  label,
  icon: Icon,
  value,
  unit,
  note,
  tone = '',
  index,
  children,
}: {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  unit?: string;
  note?: string;
  tone?: string;
  /** Position in the row's stagger */
  index: number;
  children?: ReactNode;
}) {
  return (
    <Card className={`${GLASS} reveal-item gap-0 p-5`} style={order(index)}>
      <div className="flex items-center gap-2 text-sm text-muted">
        <Icon aria-hidden="true" className="size-4 flex-none" strokeWidth={2.2} />
        {label}
      </div>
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

/** Title row of a card, usable as a table caption */
function PanelTitle({ icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex items-center gap-3 text-base font-medium">
      <IconTile icon={icon} />
      {children}
    </span>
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

  const hints = [
    needs.birth && { icon: FACTOR_ICONS.age, key: 'cmp.needBirth' },
    needs.occupation && { icon: IdCard, key: 'cmp.needOccupation' },
  ]
    .filter((h) => !!h)
    .map((h) => (
      <Fact key={h.key} icon={h.icon}>
        {t(h.key)}
      </Fact>
    ));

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
    <section id="comparison" className="mt-32">
      <SectionHeading
        icon={Scale}
        eyebrow={t('cmp.title')}
        lead={t('head.comparison.lead')}
        tail={t('head.comparison.tail')}
        description={t('cmp.intro')}
      />

      <Reveal className="stage stage-lavender mt-10 grid gap-3 rounded-[1.75rem] p-3 sm:rounded-[2.5rem] sm:p-8">
        {!started ? (
          <Card className={`${GLASS} px-6`}>
            <EmptyState icon={ClipboardList}>{t('cmp.empty')}</EmptyState>
          </Card>
        ) : (
          <>
            {/* Everything that sets up the comparison sits in one place */}
            <Card className={`${GLASS} gap-4 p-5 sm:p-6`}>
              {jobs.length > 1 && (
                <div role="group" aria-labelledby="cmp-jobs">
                  <p id="cmp-jobs" className="m-0 flex items-center gap-2 text-sm font-medium">
                    <IdCard aria-hidden="true" className="size-4 flex-none text-muted" strokeWidth={2.2} />
                    {t('cmp.assessment')}
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
                    {comparisons.map(({ pathways: p }, i) => {
                      const occ = findOccupation(jobs[i].anzsco);
                      const total = p.find((x) => x.code === '189')!;
                      return (
                        <button
                          key={jobs[i].id}
                          type="button"
                          aria-pressed={i === index}
                          onClick={() => setJobId(jobs[i].id)}
                          className={`cursor-pointer rounded-2xl border-0 px-4 py-3 text-left text-foreground outline-none transition-[background-color,transform] duration-200 focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99] ${i === index ? 'bg-accent-soft' : 'bg-fill hover:bg-fill-hover'}`}
                        >
                          <span className="flex items-baseline gap-2 text-sm">
                            <span className={i === index ? 'text-accent-soft-foreground' : 'text-muted'}>
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className="min-w-0 truncate">{occ ? (lang === 'zh' ? occ.zh : occ.en) : t('noOccName')}</span>
                          </span>
                          <span className="mt-1 flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
                            <span className="text-sm text-muted">{total.old}</span>
                            <span className="text-sm text-muted">→</span>
                            <span className="font-display text-xl leading-tight font-medium tracking-[-0.02em]">
                              {fmtRange(total.next)}
                            </span>
                            <span className={`ml-auto text-xs ${deltaTone(total.next, total.old)}`}>{fmtDelta(total.next, total.old)}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {beforeStart && (
                <SelectField
                  label={t('cmp.basis')}
                  icon={CalendarClock}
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
              <CheckRow
                label={t('cmp.priority')}
                hint={t('cmp.priorityHint')}
                icon={Star}
                checked={extras.prioritySkills}
                onToggle={() => patch({ prioritySkills: !extras.prioritySkills })}
              />
              {newAt !== today && <Note>{t('cmp.basisNote')}</Note>}
            </Card>

            <Reveal className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric index={0} icon={Gauge} label={t('cmp.oldTest')} value={<Roll value={base.old} />} unit={`/ ${base.oldMax}`}>
                <ScoreBar value={{ min: base.old, max: base.old }} max={base.oldMax} />
              </Metric>
              <Metric index={1} icon={Sparkles} label={t('cmp.newTest')} value={<RollRange value={base.next} />} unit={`/ ${base.nextMax}`}>
                <ScoreBar value={base.next} max={base.nextMax} />
              </Metric>
              <Metric
                index={2}
                icon={Diff}
                label={t('cmp.change')}
                value={
                  <Swap id={fmtDelta(base.next, base.old)} className="!flex items-center gap-1.5">
                    {DeltaIcon && <DeltaIcon aria-hidden="true" className="size-5" strokeWidth={2.5} />}
                    {fmtDelta(base.next, base.old)}
                  </Swap>
                }
                tone={deltaTone(base.next, base.old)}
                note={deltaKnown ? undefined : t('cmp.rangeNote')}
              />
              <Metric
                index={3}
                icon={Percent}
                label={t('cmp.shareLabel')}
                value={
                  <Swap id={oldShare + fmtShare(base.next, base.nextMax)} className="!flex items-center gap-1.5">
                    <span className="text-muted">{oldShare}</span>
                    <span className="text-base text-muted">→</span>
                    {fmtShare(base.next, base.nextMax)}
                  </Swap>
                }
              />
            </Reveal>

            {/* The metric cards show the change; screen readers get it as a sentence */}
            <p className="sr-only" role="status">
              {t(headline, { delta: fmtDelta(base.next, base.old) })}
            </p>

            {/* A long table fills the row height; a short one would only stretch */}
            <div className={`grid gap-3 lg:grid-cols-2 ${visibleRows.length < 5 ? 'items-start' : ''}`}>
              <Card className={`${GLASS} gap-0 p-5 sm:p-6`}>
                <table className="h-full w-full border-collapse text-sm tabular-nums">
                  <caption className="pb-3 text-left">
                    <PanelTitle icon={ListChecks}>{t('cmp.factors')}</PanelTitle>
                  </caption>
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
                  <Reveal as="tbody">
                    {visibleRows.map((r, i) => {
                      const Icon = FACTOR_ICONS[r.key];
                      const tag =
                        r.key === 'stem' || r.key === 'professionalYear'
                          ? 'cmp.removed'
                          : r.key === 'regionalStudy'
                            ? 'cmp.regionalNote'
                            : null;
                      return (
                        <tr key={r.key} style={order(i)} className="reveal-item border-b border-separator last:border-0">
                          <th scope="row" className="py-3 text-left font-normal">
                            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <span className="flex items-center gap-2.5">
                                <Icon aria-hidden="true" className="size-4 flex-none text-muted" strokeWidth={2.2} />
                                {r.key === 'work' ? t('cmp.work') : t(`bd.${r.key}`)}
                              </span>
                              {tag && (
                                <Chip size="sm" variant="soft">
                                  {t(tag)}
                                </Chip>
                              )}
                            </span>
                          </th>
                          <td className={TD}>
                            <Roll value={r.old} />
                          </td>
                          <td className={TD}>
                            <RollRange value={r.next} />
                          </td>
                          <td className={`${TD} ${deltaTone(r.next, r.old)}`}>{fmtDelta(r.next, r.old)}</td>
                        </tr>
                      );
                    })}
                  </Reveal>
                </table>
              </Card>

              <div className="flex flex-col gap-3">
                {(needs.birth || needs.occupation || needs.experience || needs.partner) && (
                  <Card className={`${GLASS} gap-4 p-5 sm:p-6`}>
                    <div>
                      <h3 className="m-0">
                        <PanelTitle icon={ClipboardList}>{t('cmp.refineTitle')}</PanelTitle>
                      </h3>
                      {hints.length > 0 && <div className="mt-4 grid gap-3">{hints}</div>}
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
                        <Note>{t('cmp.partnerNote')}</Note>
                      </>
                    )}
                  </Card>
                )}

                <Card className={`${GLASS} flex-1 gap-0 p-5 sm:p-6`}>
                  <table className="h-full w-full border-collapse text-sm tabular-nums">
                    <caption className="pb-3 text-left">
                      <PanelTitle icon={Stamp}>{t('cmp.visas')}</PanelTitle>
                    </caption>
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
                    <Reveal as="tbody">
                      {pathways.map((p, i) => (
                        <tr key={p.code} style={order(i)} className="reveal-item border-b border-separator last:border-0">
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
                    </Reveal>
                  </table>
                </Card>

                <Card className={`${GLASS} px-5 py-4 sm:px-6`}>
                  <Fact icon={Scale}>{t('cmp.relative')}</Fact>
                </Card>
              </div>
            </div>
          </>
        )}
      </Reveal>

      <Reveal className="mt-8 grid gap-x-8 gap-y-5 px-1 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="reveal-item">
          <h3 className="m-0 text-sm font-medium">{t('cmp.pendingTitle')}</h3>
          <p className="mt-1 mb-0 text-xs text-muted">{t('cmp.pendingDate')}</p>
        </div>
        <div className="reveal-item" style={order(1)}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Fact icon={Landmark}>{t('cmp.pendingGroups')}</Fact>
            <Fact icon={Star}>{t('cmp.pendingPriority')}</Fact>
            <Fact icon={Flag}>{t('cmp.pendingPass')}</Fact>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
            <Note>{t('cmp.footnote')}</Note>
            {SOURCES.map((s) => (
              <a
                key={s.key}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4 transition-colors hover:text-foreground"
              >
                {t(s.key)}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default memo(ComparisonSection);
