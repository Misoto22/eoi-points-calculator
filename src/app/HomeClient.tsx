'use client';

import { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from '@/components/Header';
import SectionHeading from '@/components/SectionHeading';
import SharedCriteriaSection from '@/components/SharedCriteriaSection';
import JobCard from '@/components/JobCard';
import type { JobUIState } from '@/components/JobCard';
import type { ReactNode } from 'react';
import ResultsBand from '@/components/ResultsBand';
import ReferenceSection from '@/components/ReferenceSection';
import TimelineSection from '@/components/TimelineSection';
import ExportModal from '@/components/ExportModal';
import FloatingChip from '@/components/FloatingChip';
import InstallPrompt from '@/components/InstallPrompt';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useAnimatedNumber } from '@/hooks/useAnimatedNumber';
import { evaluate } from '@/lib/points';
import type { JobEvaluation } from '@/lib/points';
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
    <div className="max-w-[780px] wide:max-w-[1280px] mx-auto px-[26px] pt-[34px]">
      {/* Full viewport height keeps `children` below the fold, so swapping in
          the taller calculator causes no visible layout shift */}
      <div className="min-h-screen">
      <div className="h-4 w-28 mb-[72px]" style={{ backgroundColor: 'var(--hair)' }} />
      <h1
        className="font-normal mt-0 mb-[26px] max-w-[16em]"
        style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.875rem, 5.2vw, 2.75rem)', lineHeight: 1.32 }}
      >
        {heading.title}
      </h1>
      <p className="mt-0 mb-[60px] text-[0.8125rem]" style={{ color: 'var(--muted)' }}>{heading.subtitle}</p>
      <div className="grid gap-x-9 gap-y-[30px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(290px, 100%), 1fr))' }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}>
            <div className="h-3 w-24 mb-2.5" style={{ backgroundColor: 'var(--hair)' }} />
            <div className="h-11" style={{ backgroundColor: 'var(--hair)', opacity: 0.5 }} />
          </div>
        ))}
      </div>
      </div>
      {children}
    </div>
  );
}

const DEFAULT_JOB_UI: JobUIState = { q: '', open: false };

interface JobCardSlotProps {
  jobId: string;
  job: JobAssessment;
  evaluation: JobEvaluation;
  canRemove: boolean;
  ui: JobUIState;
  openSelect: string | null;
  setOpenSelect: (key: string | null) => void;
  ausWorkLocked: boolean;
  overseasWorkLocked: boolean;
  collapsed: boolean;
  patchJob: (id: string, patch: Partial<JobAssessment>) => void;
  patchJobUI: (id: string, patch: Partial<JobUIState>) => void;
  removeJob: (id: string) => void;
  toggleJob: (id: string) => void;
}

// memo gate for the accordion cards: per-job closures are bound *below* the
// prop comparison, so a keystroke in one card no longer reconciles the rest
const JobCardSlot = memo(function JobCardSlot({
  jobId, job, evaluation, canRemove, ui, openSelect, setOpenSelect,
  ausWorkLocked, overseasWorkLocked, collapsed,
  patchJob, patchJobUI, removeJob, toggleJob,
}: JobCardSlotProps) {
  return (
    <JobCard
      job={job}
      evaluation={evaluation}
      canRemove={canRemove}
      ui={ui}
      onPatch={(patch) => patchJob(jobId, patch)}
      onUIPatch={(patch) => patchJobUI(jobId, patch)}
      onRemove={() => removeJob(jobId)}
      openSelect={openSelect}
      setOpenSelect={setOpenSelect}
      ausWorkLocked={ausWorkLocked}
      overseasWorkLocked={overseasWorkLocked}
      collapsed={collapsed}
      onToggleCollapse={() => toggleJob(jobId)}
    />
  );
});

const PageContent = ({ heading, children }: HomeClientProps) => {
  const { t, ready } = useTranslation();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const initial = useMemo(() => readInitialState(), []);
  const [shared, setShared] = useState<SharedCriteria>(initial.shared);
  const [jobs, setJobs] = useState<JobAssessment[]>(initial.jobs);
  // dates wired to UI in Task 4; initialised here for URL/storage round-trip
  const [dates, setDates] = useState<PlanningDates>(initial.dates);
  const [goalPoints, setGoalPoints] = useLocalStorage<number>('eoi-goal', GOAL_RANGE.min);

  const [openSelect, setOpenSelect] = useState<string | null>(null);
  const [jobUI, setJobUI] = useState<Record<string, JobUIState>>({});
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
  const displayTotal = useAnimatedNumber(bareScore);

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

  // Close dropdowns on outside click / Escape
  useEffect(() => {
    const closeAll = () => {
      setOpenSelect(null);
      setJobUI((prev) => {
        if (!Object.values(prev).some((u) => u?.open)) return prev;
        const next: Record<string, JobUIState> = {};
        for (const [k, u] of Object.entries(prev)) next[k] = { ...u, open: false };
        return next;
      });
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest?.('[data-dd]')) closeAll();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportOpen((open) => {
          if (!open) closeAll();
          return false;
        });
      }
    };
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick, true);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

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

  const patchJobUI = useCallback((id: string, patch: Partial<JobUIState>) => {
    setJobUI((prev) => {
      const current: JobUIState = prev[id] ?? { q: '', open: false };
      return { ...prev, [id]: { ...current, ...patch } };
    });
  }, []);

  const removeJob = useCallback((id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    if (openJobId === id) setOpenJobId(null);
  }, [openJobId]);

  const toggleJob = useCallback((id: string) => {
    setOpenSelect(null);
    // Close this card's occupation search too, so the collapsing body
    // can clip cleanly (overflow flips to hidden mid-transition).
    patchJobUI(id, { open: false });
    setOpenJobId(openJobId === id ? null : id);
  }, [openJobId, patchJobUI]);

  const goalDec = useCallback(() => {
    setGoalPoints((prev: number) => Math.max(GOAL_RANGE.min, prev - GOAL_RANGE.step));
  }, [setGoalPoints]);

  const goalInc = useCallback(() => {
    setGoalPoints((prev: number) => Math.min(GOAL_RANGE.max, prev + GOAL_RANGE.step));
  }, [setGoalPoints]);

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
    setJobUI({});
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
    const target = { top: el.getBoundingClientRect().top + currentTop - 32, behavior };
    if (bodyScrolls) document.body.scrollTo(target);
    else window.scrollTo(target);
  }, []);

  if (!ready || !mounted) return <PageSkeleton heading={heading}>{children}</PageSkeleton>;

  const anySearchOpen = Object.values(jobUI).some((u) => u?.open);
  const chipVisible = chipShown && bareScore > 0 && !exportOpen && !openSelect && !anySearchOpen;
  const sec2Active = (openSelect !== null && !openSelect.startsWith('sh:')) || anySearchOpen;

  return (
    <div
      className="max-w-[780px] wide:max-w-[1280px] mx-auto"
      // Landscape on notched phones: keep content clear of the sensor housing
      style={{
        paddingLeft: 'max(26px, env(safe-area-inset-left))',
        paddingRight: 'max(26px, env(safe-area-inset-right))',
      }}
    >
      <Header />

      {/* ≥wide: inputs flow in the left column, the results band sits sticky on the right.
          Below the breakpoint the grid collapses and DOM order (01·02·03·04) is the layout. */}
      {/* No items-start here: the right grid item must stretch to the full row
          height or the sticky panel has no room to travel. */}
      <div className="wide:grid wide:grid-cols-[minmax(0,1fr)_400px] wide:gap-x-16">
        <div className="min-w-0">
          <SharedCriteriaSection
            shared={derived.shared}
            onPatch={patchShared}
            openSelect={openSelect}
            setOpenSelect={setOpenSelect}
            ageLocked={isYm(dates.birth)}
            dates={dates}
            onDatesPatch={patchDates}
            today={today}
          />

          {/* 02 — Skills assessments */}
          <section
            className="mt-[72px] relative"
            style={{ zIndex: sec2Active ? 30 : 'auto', animation: 'eoiFadeUp 0.7s ease 0.16s backwards' }}
          >
        <SectionHeading num="02" title={t('sections.jobs')} side="ASSESSMENTS" />
        <p className="mt-3.5 mb-0 text-[0.78125rem] leading-[1.7] max-w-[46em]" style={{ color: 'var(--muted)' }}>
          {t('jobsNote')}
        </p>

        {jobs.map((job, i) => (
          <JobCardSlot
            key={job.id}
            jobId={job.id}
            job={derived.jobs[i]}
            evaluation={evaluation.jobs[i]}
            canRemove={jobs.length > 1}
            ui={jobUI[job.id] ?? DEFAULT_JOB_UI}
            openSelect={openSelect}
            setOpenSelect={setOpenSelect}
            ausWorkLocked={isYm(jobs[i].ausWorkStart)}
            overseasWorkLocked={isYm(jobs[i].overseasWorkStart)}
            collapsed={openJobId !== job.id}
            patchJob={patchJob}
            patchJobUI={patchJobUI}
            removeJob={removeJob}
            toggleJob={toggleJob}
          />
        ))}

            {jobs.length < MAX_JOBS && (
              <button
                type="button"
                onClick={() => {
                  const nj = newJob();
                  setJobs((prev) => [...prev, nj]);
                  setOpenJobId(nj.id);
                }}
                className="w-full mt-[18px] p-[15px] cursor-pointer text-[0.78125rem] tracking-[0.14em] hover:bg-[var(--hover)] hover:border-[var(--ink)]"
                style={{
                  background: 'none',
                  border: '1px dashed var(--muted)',
                  color: 'var(--ink-soft)',
                  transition: 'border-color 0.2s ease, background 0.2s ease',
                }}
              >
                +&nbsp;&nbsp;{t('addJob')}
              </button>
            )}
          </section>
        </div>

        {/* One compact results band everywhere: in document order on narrow
            screens, a sticky right panel on wide ones. */}
        <div className="min-w-0 wide:col-start-2 wide:row-start-1 wide:row-span-2">
          {/* top offset clears the sticky nav bar */}
          <div className="wide:sticky wide:top-[74px]">
            <ResultsBand
              evaluation={evaluation}
              shared={shared}
              goal={goalPoints}
              displayTotal={displayTotal}
              onGoalDec={goalDec}
              onGoalInc={goalInc}
              onOpenExport={openExport}
              onCopyLink={handleCopyLink}
              copied={copied}
              onReset={handleReset}
              bandRef={bandRef}
            />
          </div>
        </div>

        <div className="min-w-0 wide:col-start-1 wide:row-start-2">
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

      {/* Footer */}
      <footer
        className="mt-[84px] pt-[26px] pb-12 flex flex-col gap-5"
        style={{ borderTop: '1px solid var(--hair)' }}
      >
        <p className="m-0 text-xs leading-[1.8] max-w-[56em]" style={{ color: 'var(--muted)' }}>
          {t('disclaimer')}
        </p>
        <div className="flex justify-between items-baseline gap-3 flex-wrap text-xs" style={{ color: 'var(--muted)' }}>
          <span>© 2026 Henry Chen</span>
          <div className="flex gap-5">
            {[
              { href: 'https://github.com/Misoto22/eoi-points-calculator', label: 'GitHub' },
              { href: 'https://www.linkedin.com/in/henry-misoto22/', label: 'LinkedIn' },
              { href: 'https://misoto22.com/r/eoi', label: 'Website' },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[var(--ink)]"
                style={{ color: 'var(--muted)', textDecorationColor: 'var(--hair)' }}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </footer>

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
      <main className="min-h-screen">
        <Suspense fallback={<PageSkeleton heading={heading}>{children}</PageSkeleton>}>
          <PageContent heading={heading}>{children}</PageContent>
        </Suspense>
      </main>
    </ErrorBoundary>
  );
}
