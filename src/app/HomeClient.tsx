'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Skeleton } from '@misoto22/folio';
import { BriefcaseBusiness, Calculator, Plus } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Footer from '@/components/Footer';
import { CardHeading } from '@/components/SectionHeading';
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
import { EASE_OUT, MotionProvider } from '@/components/motion';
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

/** Color panel, and the app window floating on it */
const STAGE = 'mx-auto max-w-[88rem] rounded-[1.75rem] p-2 sm:rounded-[3rem] sm:p-8 wide:px-[6.5rem] wide:py-12';
const WINDOW =
  'rounded-[1.375rem] bg-background/90 p-2 shadow-[0_28px_70px_-20px_rgb(0_0_0/0.35)] ring-1 ring-black/5 sm:rounded-[1.75rem] sm:p-3';

// This is what the server sends and what crawlers without JavaScript read, so
// it carries the real heading and the page's text content.
function PageSkeleton({ heading, children }: HomeClientProps) {
  return (
    <div className="relative isolate overflow-x-clip">
      {/* Full viewport height keeps `children` below the fold, so swapping in
          the taller calculator causes no visible layout shift */}
      <div className="min-h-screen">
        {/* Same height as the nav bar, so the headline stays put on swap */}
        <div style={{ height: 'calc(72px + env(safe-area-inset-top, 0px))' }} />
        <Hero title={heading.title} subtitle={heading.subtitle}>
          <div className="h-27 sm:h-10" />
        </Hero>
        <div className="px-2 sm:px-4">
          <div className={`stage stage-blue ${STAGE}`}>
            <div className={`${WINDOW} grid gap-3 wide:grid-cols-[minmax(0,1fr)_23rem]`}>
              <Skeleton shimmer className="h-[32rem] rounded-[1.25rem]" />
              <Skeleton shimmer className="h-[32rem] rounded-[1.25rem]" />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[74.5rem] px-5">{children}</div>
    </div>
  );
}

const PageContent = ({ heading, children }: HomeClientProps) => {
  // No suspense, and no <Suspense> around this component: React streams a boundary this
  // large as fallback plus hidden content, which would put the page's text in the HTML twice
  const { t, ready } = useTranslation(undefined, { useSuspense: false });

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
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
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
    const io = new IntersectionObserver((entries) => setChipShown(!entries[0].isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [ready, mounted]);

  // Sections only exist once the calculator has replaced the server shell, so the
  // browser's own jump to a #section on page load finds nothing
  useEffect(() => {
    if (!ready || !mounted || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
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

  const removeJob = useCallback(
    (id: string) => {
      setJobs((prev) => prev.filter((j) => j.id !== id));
      if (openJobId === id) setOpenJobId(null);
    },
    [openJobId],
  );

  const toggleJob = useCallback(
    (id: string) => {
      setOpenJobId(openJobId === id ? null : id);
    },
    [openJobId],
  );

  const addJob = useCallback(() => {
    const nj = newJob();
    setJobs((prev) => [...prev, nj]);
    setOpenJobId(nj.id);
  }, []);

  const openExport = useCallback(() => setExportOpen(true), []);
  const closeExport = useCallback(() => setExportOpen(false), []);

  const handleCopyLink = useCallback(async () => {
    // Answers restored from storage are not in the address bar until the first edit
    const url = new URL(window.location.href);
    url.search = mergeQueryString(url.search, shared, jobs, dates);
    url.hash = '';
    try {
      await navigator.clipboard.writeText(url.href);
    } catch {
      /* clipboard unavailable */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }, [shared, jobs, dates]);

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
    const target = { top: el.getBoundingClientRect().top + currentTop - 88, behavior };
    if (bodyScrolls) document.body.scrollTo(target);
    else window.scrollTo(target);
  }, []);

  if (!ready || !mounted) return <PageSkeleton heading={heading}>{children}</PageSkeleton>;

  const chipVisible = chipShown && bareScore > 0 && !exportOpen;

  return (
    <div className="relative isolate overflow-x-clip">
      <Header />

      {/* The calculator: an app window on a color panel. ≥wide, inputs flow on the
          left and the results card sits sticky on the right; below that, DOM order. */}
      <m.div
        id="calculator"
        className="px-2 sm:px-4"
        initial={{ opacity: 0, y: 56, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.1, ease: EASE_OUT }}
      >
        <div className={`stage stage-blue ${STAGE}`}>
          <div className={WINDOW}>
            <div className="flex h-11 items-center gap-2 px-3 pb-2 text-sm font-medium">
              <Calculator aria-hidden="true" className="size-4 text-accent" strokeWidth={2.4} />
              {t('footNav')}
            </div>
            {/* No items-start here: the right grid item must stretch to the full row
                height or the sticky panel has no room to travel. */}
            <div className="grid gap-2 sm:gap-3 wide:grid-cols-[minmax(0,1fr)_23rem]">
              <div className="min-w-0">
                <SharedCriteriaSection
                  shared={derived.shared}
                  onPatch={patchShared}
                  ageLocked={isYm(dates.birth)}
                  dates={dates}
                  onDatesPatch={patchDates}
                  today={today}
                />

                <section id="assessments" className="mt-8">
                  <div className="px-3 pb-4 sm:px-6">
                    <CardHeading icon={BriefcaseBusiness} title={t('sections.jobs')} note={t('jobsNote')} />
                  </div>
                  <AnimatePresence initial={false}>
                    {jobs.map((job, i) => (
                      <m.div
                        key={job.id}
                        initial={{ opacity: 0, y: 16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.3, ease: EASE_OUT }}
                        className="mb-2"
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
                  {jobs.length < MAX_JOBS && (
                    <Button fullWidth variant="tertiary" className="h-12 rounded-[1.25rem] md:h-12" onClick={addJob}>
                      <Plus aria-hidden="true" />
                      {t('addJob')}
                    </Button>
                  )}
                </section>
              </div>

              <div className="min-w-0">
                {/* top offset clears the floating nav bar */}
                <div className="wide:sticky wide:top-[5.5rem]">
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
            </div>
          </div>
        </div>
      </m.div>

      <div
        className="mx-auto max-w-[74.5rem]"
        // Landscape on notched phones: keep content clear of the sensor housing
        style={{
          paddingLeft: 'max(20px, env(safe-area-inset-left))',
          paddingRight: 'max(20px, env(safe-area-inset-right))',
        }}
      >
        <ComparisonSection shared={shared} jobs={jobs} dates={dates} today={today} />
        <TimelineSection dates={dates} jobs={jobs} timeline={timeline} goal={goalPoints} today={today} />
        <ReferenceSection evaluation={evaluation} />
        {children}
        <Footer />
      </div>

      <FloatingChip visible={chipVisible} total={bareScore} onClick={scrollToResults} />
      <InstallPrompt />

      <ExportModal open={exportOpen} onClose={closeExport} evaluation={evaluation} goal={goalPoints} />
    </div>
  );
};

export default function HomeClient({ heading, children }: HomeClientProps) {
  return (
    <ErrorBoundary>
      <MotionProvider>
        <main id="top" className="min-h-screen">
          <PageContent heading={heading}>{children}</PageContent>
        </main>
      </MotionProvider>
    </ErrorBoundary>
  );
}
