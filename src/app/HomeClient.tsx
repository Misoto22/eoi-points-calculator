'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Skeleton } from '@heroui/react';
import { Plus } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import SectionHeading from '@/components/SectionHeading';
import SharedCriteriaSection from '@/components/SharedCriteriaSection';
import JobCard from '@/components/JobCard';
import ResultsBand from '@/components/ResultsBand';
import ReferenceSection from '@/components/ReferenceSection';
import ComparisonSection from '@/components/ComparisonSection';
import TimelineSection from '@/components/TimelineSection';
import ExportModal from '@/components/ExportModal';
import FloatingChip from '@/components/FloatingChip';
import InstallPrompt from '@/components/InstallPrompt';
import ErrorBoundary from '@/components/ErrorBoundary';
import { EASE_OUT, MotionProvider, RevealSection } from '@/components/motion';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { evaluate } from '@/lib/points';
import type { JobAssessment, PlanningDates, SharedCriteria } from '@/lib/types';
import { defaultPlanningDates, defaultSharedCriteria, isYm, newJob } from '@/lib/types';
import { applyDates, buildTimeline } from '@/lib/timeline';
import { mergeQueryString, persistState, readInitialState } from '@/lib/urlState';
import { GOAL_RANGE, MAX_JOBS } from '@/data/pointsCriteria';
import '@/app/i18n/client';

interface HomeClientProps {
  /** Server-rendered h1 and subtitle; must match the client `title` / `subtitle` strings */
  heading: { title: string; subtitle: string };
  /** Server-rendered content shown between the calculator and the footer */
  children?: ReactNode;
}

// This is what the server sends and what crawlers without JavaScript read, so
// it carries the real heading and the page's text content.
function PageSkeleton({ heading, children }: HomeClientProps) {
  return (
    <div className="relative isolate overflow-x-clip">
      <div className="hero-glow" aria-hidden="true" />
      {/* Full viewport height keeps `children` below the fold, so swapping in
          the taller calculator causes no visible layout shift */}
      <div className="min-h-screen">
        {/* Same height as the nav bar, so the headline stays put on swap */}
        <div style={{ height: 'calc(68px + env(safe-area-inset-top, 0px))' }} />
        <Hero title={heading.title} subtitle={heading.subtitle}>
          <div className="h-12" />
        </Hero>
        <div className="mx-auto grid max-w-[75rem] gap-10 px-5 wide:grid-cols-[minmax(0,1fr)_25rem]">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      </div>
      <div className="mx-auto max-w-[75rem] px-5">{children}</div>
    </div>
  );
}

const FOOTER_LINKS = [
  { href: 'https://github.com/Misoto22/eoi-points-calculator', label: 'GitHub' },
  { href: 'https://www.linkedin.com/in/henry-misoto22/', label: 'LinkedIn' },
  { href: 'https://misoto22.com/r/eoi', label: 'Website' },
];

const PageContent = ({ heading, children }: HomeClientProps) => {
  const { t, ready } = useTranslation();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const initial = useMemo(() => readInitialState(), []);
  const [shared, setShared] = useState<SharedCriteria>(initial.shared);
  const [jobs, setJobs] = useState<JobAssessment[]>(initial.jobs);
  const [dates, setDates] = useState<PlanningDates>(initial.dates);
  const [goalPoints, setGoalPoints] = useLocalStorage<number>('eoi-goal', GOAL_RANGE.min);

  // Accordion: the one assessment currently expanded for editing.
  // '__init' resolves to the first job at render time — capturing initial.jobs[0].id
  // here can mismatch under StrictMode double-invocation (ids are regenerated).
  const [openJobIdRaw, setOpenJobId] = useState<string | null>('__init');
  const openJobId = openJobIdRaw === '__init' ? (jobs[0]?.id ?? null) : openJobIdRaw;
  const [copied, setCopied] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [chipShown, setChipShown] = useState(false);
  const bandRef = useRef<HTMLDivElement | null>(null);

  // today as YYYY-MM — PageContent only renders after the mounted gate, so this is client-safe
  const today = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  // evaluation now uses date-derived brackets
  const derived = useMemo(() => applyDates(shared, jobs, dates, today), [shared, jobs, dates, today]);
  const evaluation = useMemo(() => evaluate(derived.shared, derived.jobs), [derived]);
  const timeline = useMemo(() => buildTimeline({ shared, jobs, dates, today }), [shared, jobs, dates, today]);
  // Headline number is the bare score (裸分) — before any state/regional nomination bonus.
  const bareScore = evaluation.bareScore;

  // Persist to localStorage + keep the URL shareable (debounced)
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const id = setTimeout(() => {
      persistState(shared, jobs, dates);
      const qs = mergeQueryString(window.location.search, shared, jobs, dates);
      window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
    }, 250);
    return () => clearTimeout(id);
  }, [shared, jobs, dates]);

  // Floating chip appears once the results band scrolls out of view
  useEffect(() => {
    const el = bandRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => setChipShown(!entries[0].isIntersecting),
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, mounted]);

  const patchShared = useCallback((patch: Partial<SharedCriteria>) => {
    setShared((prev) => ({ ...prev, ...patch }));
  }, []);

  const patchDates = useCallback((patch: Partial<PlanningDates>) => {
    setDates((prev) => ({ ...prev, ...patch }));
  }, []);

  const patchJob = useCallback((id: string, patch: Partial<JobAssessment>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  const removeJob = useCallback((id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    if (openJobId === id) setOpenJobId(null);
  }, [openJobId]);

  const toggleJob = useCallback((id: string) => {
    setOpenJobId(openJobId === id ? null : id);
  }, [openJobId]);

  const addJob = useCallback(() => {
    const nj = newJob();
    setJobs((prev) => [...prev, nj]);
    setOpenJobId(nj.id);
  }, []);

  const openExport = useCallback(() => setExportOpen(true), []);
  const closeExport = useCallback(() => setExportOpen(false), []);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch { /* clipboard unavailable */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }, []);

  const handleReset = useCallback(() => {
    const nj = newJob();
    setShared({ ...defaultSharedCriteria });
    setJobs([nj]);
    setOpenJobId(nj.id);
    setDates({ ...defaultPlanningDates });
    setGoalPoints(GOAL_RANGE.min);
  }, [setGoalPoints]);

  const scrollToResults = useCallback(() => {
    const el = bandRef.current;
    if (!el) return;
    // Standalone mode scrolls the body, not the window (see globals.css)
    const bodyScrolls = document.documentElement.classList.contains('standalone');
    const currentTop = bodyScrolls ? document.body.scrollTop : window.scrollY;
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const target = { top: el.getBoundingClientRect().top + currentTop - 96, behavior };
    if (bodyScrolls) document.body.scrollTo(target);
    else window.scrollTo(target);
  }, []);

  if (!ready || !mounted) return <PageSkeleton heading={heading}>{children}</PageSkeleton>;

  const chipVisible = chipShown && bareScore > 0 && !exportOpen;

  return (
    <div className="relative isolate overflow-x-clip">
      <div className="hero-glow" aria-hidden="true" />
      <Header />

      <div
        className="mx-auto max-w-[75rem]"
        // Landscape on notched phones: keep content clear of the sensor housing
        style={{
          paddingLeft: 'max(20px, env(safe-area-inset-left))',
          paddingRight: 'max(20px, env(safe-area-inset-right))',
        }}
      >
        {/* ≥wide: inputs flow in the left column, the results card sits sticky on the right.
            Below the breakpoint the grid collapses and DOM order is the layout. */}
        {/* No items-start here: the right grid item must stretch to the full row
            height or the sticky panel has no room to travel. */}
        <div className="wide:grid wide:grid-cols-[minmax(0,1fr)_25rem] wide:gap-x-10">
          <div className="min-w-0">
            <SharedCriteriaSection
              shared={derived.shared}
              onPatch={patchShared}
              ageLocked={isYm(dates.birth)}
              dates={dates}
              onDatesPatch={patchDates}
              today={today}
            />

            <RevealSection id="assessments" className="mt-20">
              <SectionHeading title={t('sections.jobs')} description={t('jobsNote')} />

              <div className="mt-6">
                <AnimatePresence initial={false}>
                  {jobs.map((job, i) => (
                    <m.div
                      key={job.id}
                      initial={{ opacity: 0, y: 16, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                      className="mb-3"
                    >
                      <JobCard
                        job={derived.jobs[i]}
                        evaluation={evaluation.jobs[i]}
                        canRemove={jobs.length > 1}
                        ausWorkLocked={isYm(job.ausWorkStart)}
                        overseasWorkLocked={isYm(job.overseasWorkStart)}
                        collapsed={openJobId !== job.id}
                        onPatch={patchJob}
                        onRemove={removeJob}
                        onToggle={toggleJob}
                      />
                    </m.div>
                  ))}
                </AnimatePresence>
              </div>

              {jobs.length < MAX_JOBS && (
                <Button fullWidth variant="tertiary" className="h-12 rounded-3xl md:h-12" onPress={addJob}>
                  <Plus aria-hidden="true" />
                  {t('addJob')}
                </Button>
              )}
            </RevealSection>
          </div>

          {/* One results card everywhere: in document order on narrow
              screens, a sticky right panel on wide ones. */}
          <div className="mt-20 min-w-0 wide:col-start-2 wide:row-span-2 wide:row-start-1 wide:mt-0">
            {/* top offset clears the floating nav bar */}
            <div className="wide:sticky wide:top-24">
              <ResultsBand
                evaluation={evaluation}
                shared={shared}
                goal={goalPoints}
                onGoalChange={setGoalPoints}
                onOpenExport={openExport}
                onCopyLink={handleCopyLink}
                copied={copied}
                onReset={handleReset}
                bandRef={bandRef}
              />
            </div>
          </div>

          <div className="min-w-0 wide:col-start-1 wide:row-start-2">
            <ComparisonSection shared={shared} jobs={jobs} dates={dates} today={today} />
            <TimelineSection
              dates={dates}
              jobs={jobs}
              timeline={timeline}
              goal={goalPoints}
              today={today}
            />
          </div>
        </div>

        <ReferenceSection evaluation={evaluation} />

        {children}

        <footer className="mt-24 flex flex-col gap-5 border-t border-separator pt-8 pb-28 text-sm wide:pb-12 text-muted">
          <p className="m-0 max-w-[60rem] leading-relaxed">{t('disclaimer')}</p>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <span>© 2026 Henry Chen</span>
            <div className="flex gap-5">
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded text-muted no-underline outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </footer>
      </div>

      <FloatingChip visible={chipVisible} total={bareScore} onClick={scrollToResults} />
      <InstallPrompt />

      <ExportModal
        open={exportOpen}
        onClose={closeExport}
        evaluation={evaluation}
        goal={goalPoints}
      />
    </div>
  );
};

export default function HomeClient({ heading, children }: HomeClientProps) {
  return (
    <ErrorBoundary>
      <MotionProvider>
        <main className="min-h-screen">
          <Suspense fallback={<PageSkeleton heading={heading}>{children}</PageSkeleton>}>
            <PageContent heading={heading}>{children}</PageContent>
          </Suspense>
        </main>
      </MotionProvider>
    </ErrorBoundary>
  );
}
