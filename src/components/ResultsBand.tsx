'use client';

import { memo, useMemo } from 'react';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, Disclosure, Meter, NumberField } from '@heroui/react';
import { ChartNoAxesColumn, Check, Flag, ImageDown, Link2, Minus, RotateCcw, Route, Target, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { FACTOR_ICONS } from './icons';
import ScoreNumber from './ScoreNumber';
import { Roll, Swap, order } from './motion';
import type { Evaluation, PathwayResult } from '@/lib/points';
import type { SharedCriteria } from '@/lib/types';
import { suggestionsFor } from '@/lib/suggestions';
import { GOAL_RANGE, MIN_POINTS } from '@/data/pointsCriteria';

interface ResultsBandProps {
  evaluation: Evaluation;
  shared: SharedCriteria;
  goal: number;
  onGoalChange: (goal: number) => void;
  onOpenExport: () => void;
  onCopyLink: () => void;
  copied: boolean;
  onReset: () => void;
  bandRef?: RefObject<HTMLDivElement | null>;
}

const SHARED_ROW_ORDER = [
  'age',
  'english',
  'education',
  'stem',
  'ausStudy',
  'regionalStudy',
  'communityLanguage',
  'partnerStatus',
] as const;

type PathTone = 'ok' | 'low' | 'muted';

function presentPath(p: PathwayResult): { statusKey: string; totalText: string; tone: PathTone } {
  if (!p.hasOccupation) return { statusKey: 'pathNoOcc', totalText: String(p.total), tone: 'muted' };
  if (!p.listOk) return { statusKey: 'pathListNo', totalText: '—', tone: 'muted' };
  if (p.code !== '189' && p.states.length === 0) return { statusKey: 'pathNoState', totalText: String(p.total), tone: 'muted' };
  if (p.total < MIN_POINTS) return { statusKey: 'pathLow', totalText: String(p.total), tone: 'low' };
  return { statusKey: 'pathOk', totalText: String(p.total), tone: 'ok' };
}

const TONE_STYLE: Record<PathTone, { tile: string; status: string; icon: LucideIcon }> = {
  ok: { tile: 'bg-success-soft', status: 'text-success-soft-foreground', icon: Check },
  low: { tile: 'bg-fill', status: 'text-danger', icon: X },
  muted: { tile: 'bg-fill text-muted', status: 'text-muted', icon: Minus },
};

/**
 * Results card — the single results view on every breakpoint:
 * inline on narrow screens, the sticky right panel on wide ones.
 */
function ResultsBand({ evaluation, shared, goal, onGoalChange, onOpenExport, onCopyLink, copied, onReset, bandRef }: ResultsBandProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('zh') ? 'zh' : 'en';

  // Headline reflects the bare score (裸分); per-pathway tiles below show the
  // nomination-inclusive totals (+5 / +15) and eligibility.
  const total = evaluation.bareScore;
  const goalReached = total >= goal && total > 0;

  let statusLine: string;
  if (goalReached) statusLine = t('statusOk');
  else if (total < MIN_POINTS) statusLine = t('statusBelowMin', { n: MIN_POINTS - total });
  else statusLine = t('statusMin', { n: goal - total });

  let bestPathLine = t('noBestPath');
  if (evaluation.best) {
    const occ = evaluation.best.job.occupation;
    const occName = occ ? (lang === 'zh' ? occ.zh : occ.en) : '';
    bestPathLine = `${t('bestPathPrefix')}: ${occName} · ${evaluation.best.code}`;
  }

  const sharedRows = SHARED_ROW_ORDER.filter((k) => evaluation.shared[k] > 0).map((k) => ({
    key: k,
    label: t(`bd.${k}`),
    value: evaluation.shared[k],
  }));

  const suggestions = useMemo(() => {
    const all = suggestionsFor(evaluation, shared, goal);
    // The MLTSSL structural hint unlocks 189 — never crowd it out
    return [...all.filter((s) => s.key === 'mltssl'), ...all.filter((s) => s.key !== 'mltssl')].slice(0, 3);
  }, [evaluation, shared, goal]);

  return (
    <section id="result" aria-label={t('sections.result')}>
      <div ref={bandRef}>
        {/* With several assessments the card outgrows the viewport; scroll inside it */}
        <Card className="gap-6 rounded-[1.25rem] p-5 sm:p-6 wide:scrollbar wide:max-h-[calc(100dvh-7.5rem)] wide:overflow-y-auto">
          {/* Announce the settled score (not the rolling number) to screen readers */}
          <span className="sr-only" role="status" aria-live="polite">
            {t('srTotal', { n: total })}
          </span>

          <div>
            <p className="m-0 flex items-center gap-2 text-sm font-medium">
              <ChartNoAxesColumn aria-hidden="true" className="size-4 text-accent" strokeWidth={2.4} />
              {t('totalCaps')}
            </p>
            <div className="mt-3 flex items-baseline gap-2">
              <ScoreNumber value={total} />
              <span className="text-sm text-muted">{t('points')}</span>
            </div>
            <Chip className="mt-4" variant="soft" color={goalReached ? 'success' : total >= MIN_POINTS ? 'accent' : 'default'}>
              <Swap id={statusLine}>{statusLine}</Swap>
            </Chip>
            <p className="mt-3 mb-0 flex items-start gap-2 text-sm leading-normal text-muted">
              <Route aria-hidden="true" className="mt-[0.1875rem] size-4 flex-none" strokeWidth={2.2} />
              {bestPathLine}
            </p>
          </div>

          <div>
            <div className="relative">
              <Meter aria-label={t('totalCaps')} value={Math.min(total, goal)} maxValue={goal} color={goalReached ? 'success' : 'accent'}>
                <Meter.Track className="rounded-full">
                  <Meter.Fill className="rounded-full duration-700" />
                </Meter.Track>
              </Meter>
              {/* Lodgement threshold marker on the way to the goal */}
              {goal > MIN_POINTS && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 h-4 w-0.5 rounded-full bg-foreground"
                  style={{ left: `${(MIN_POINTS / goal) * 100}%` }}
                />
              )}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-1.5 text-muted">
                <Flag aria-hidden="true" className="size-3.5" strokeWidth={2.2} />
                {t('minimum')} {MIN_POINTS}
              </span>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="flex items-center gap-1.5 text-muted">
                  <Target className="size-3.5" strokeWidth={2.2} />
                  {t('goal')}
                </span>
                <NumberField
                  aria-label={t('goal')}
                  variant="secondary"
                  value={goal}
                  minValue={GOAL_RANGE.min}
                  maxValue={GOAL_RANGE.max}
                  step={GOAL_RANGE.step}
                  onChange={(v) => {
                    if (!Number.isNaN(v)) onGoalChange(v);
                  }}
                >
                  <NumberField.Group>
                    <NumberField.DecrementButton aria-label={t('goalDec')} />
                    <NumberField.Input className="w-12 text-center tabular-nums" />
                    <NumberField.IncrementButton aria-label={t('goalInc')} />
                  </NumberField.Group>
                </NumberField>
              </div>
            </div>
          </div>

          <div className="grid gap-5">
            {evaluation.jobs.map((je) => (
              <div key={je.job.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="mr-2 text-muted">{String.fromCharCode(65 + je.index)}</span>
                    {je.occupation ? (lang === 'zh' ? je.occupation.zh : je.occupation.en) : t('noOccName')}
                  </span>
                  <span className="flex-none font-medium tabular-nums">{je.base}</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {je.pathways.map((p) => {
                    const pres = presentPath(p);
                    const tone = TONE_STYLE[pres.tone];
                    const StatusIcon = tone.icon;
                    return (
                      <div key={p.code} className={`rounded-xl px-3 py-2.5 transition-colors duration-300 ${tone.tile}`}>
                        <div className="text-xs text-muted tabular-nums">{p.code}</div>
                        <div className="mt-0.5 font-display text-xl font-medium tabular-nums">
                          {pres.totalText === '—' ? '—' : <Roll value={p.total} />}
                        </div>
                        <div className={`mt-0.5 text-xs leading-tight ${tone.status}`}>
                          <Swap id={pres.statusKey} className="!flex items-start gap-1">
                            <StatusIcon aria-hidden="true" className="mt-px size-3 flex-none" strokeWidth={3} />
                            {t(pres.statusKey)}
                          </Swap>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {sharedRows.length > 0 && (
            <Disclosure>
              <Disclosure.Heading className="m-0">
                <Disclosure.Trigger className="flex w-full items-center rounded-lg text-left text-sm font-medium">
                  {t('sharedCaps')}
                  <span className="ml-auto mr-2 font-medium tabular-nums">{evaluation.sharedTotal}</span>
                  <Disclosure.Indicator className="ms-0 text-muted" />
                </Disclosure.Trigger>
              </Disclosure.Heading>
              <Disclosure.Content>
                <Disclosure.Body className="-mx-2 pt-1 -mb-2">
                  <dl className="m-0 grid gap-2 text-sm">
                    {sharedRows.map((r) => {
                      const Icon = FACTOR_ICONS[r.key];
                      return (
                        <div key={r.key} className="flex items-center justify-between gap-4">
                          <dt className="flex items-center gap-2 text-muted">
                            <Icon aria-hidden="true" className="size-4" strokeWidth={2.2} />
                            {r.label}
                          </dt>
                          <dd className="m-0 tabular-nums">{r.value}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </Disclosure.Body>
              </Disclosure.Content>
            </Disclosure>
          )}

          {suggestions.length > 0 && (
            <div>
              <h3 className="m-0 text-sm font-medium">{t('suggestionCaps')}</h3>
              <ul className="m-0 mt-3 grid list-none gap-2.5 p-0">
                {suggestions.map((s, i) => (
                  <li key={s.key} style={order(i)} className="list-enter flex items-start gap-2.5 text-sm leading-normal text-muted">
                    <Chip size="sm" variant="soft" color="accent" className="mt-px min-w-9 justify-center tabular-nums">
                      +{s.points}
                    </Chip>
                    {t(`sug.${s.key}`)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Button className="min-w-0 flex-1 px-3" onPress={onOpenExport}>
              <ImageDown aria-hidden="true" />
              {t('exportBtn')}
            </Button>
            <Button variant="tertiary" className="px-3" onPress={onCopyLink}>
              <Swap id={String(copied)} className="!grid">
                {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
              </Swap>
              {copied ? t('copied') : t('copyLink')}
            </Button>
            {total > 0 && (
              <Button isIconOnly variant="ghost" className="text-muted" aria-label={t('reset')} onPress={onReset}>
                <RotateCcw aria-hidden="true" />
              </Button>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}

export default memo(ResultsBand);
