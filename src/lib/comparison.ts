// Old vs new points test for one set of answers. Pure logic, no UI.
// The form's brackets are coarser than the new test in places (age, work,
// partner), so new scores are ranges: min === max once the answer is certain.
import type { JobAssessment, PlanningDates, SharedCriteria } from './types';
import { isYm } from './types';
import { applyDates, addMonths, monthsBetween } from './timeline';
import { evaluate } from './points';
import {
  EMPLOYMENT_EXPERIENCE_CAP,
  jobSelectCriteria,
  pathways,
  professionalYearPoints,
  sharedBonusCriteria,
  sharedSelectCriteria,
} from '@/data/pointsCriteria';
import type { PointOption, VisaCode } from '@/data/pointsCriteria';
import {
  NEW_PARTNER_EXEMPT_POINTS,
  NEW_WORK_MONTHS,
  PRIORITY_SKILLS_POINTS,
  newAgeBrackets,
  newEducationPoints,
  newEnglishPoints,
  newNominationRange,
  newPartnerPoints,
  newStudyPoints,
  newWorkPoints,
  partnerEnglishLevels,
  partnerQualifications,
} from '@/data/pointsCriteria2027';
import type { PartnerEnglish, PartnerQualification } from '@/data/pointsCriteria2027';
import { skillLevel } from '@/data/skillLevels';

export interface Range {
  min: number;
  max: number;
}

/** Optional answers only the new test needs; '' = not answered */
export interface NewTestExtras {
  experience24: '' | 'yes' | 'no';
  partnerQualification: '' | PartnerQualification;
  partnerEnglish: '' | PartnerEnglish;
  /** Hypothetical: the requirement itself is not published yet */
  prioritySkills: boolean;
}

export const defaultExtras: NewTestExtras = {
  experience24: '',
  partnerQualification: '',
  partnerEnglish: '',
  prioritySkills: false,
};

export type FactorKey =
  | 'age' | 'english' | 'work' | 'education' | 'partnerStatus'
  | 'ausStudy' | 'communityLanguage' | 'regionalStudy' | 'stem' | 'professionalYear';

export interface FactorRow {
  key: FactorKey;
  old: number;
  next: Range;
}

export interface PathwayComparison {
  code: VisaCode;
  old: number;
  oldMax: number;
  next: Range;
  nextMax: number;
}

export interface JobComparison {
  /** Rows sum to the scores before nomination, on the subclass 189 basis */
  rows: FactorRow[];
  pathways: PathwayComparison[];
  /** Whether the 24-month question / partner questions would narrow the range */
  needs: { birth: boolean; occupation: boolean; experience: boolean; partner: boolean };
}

const exact = (n: number): Range => ({ min: n, max: n });
const add = (a: Range, b: Range): Range => ({ min: a.min + b.min, max: a.max + b.max });
const span = (values: number[]): Range => ({ min: Math.min(...values), max: Math.max(...values) });

// —— individual factors ——————————————————————————————————————————————————————

export const newAgePoints = (years: number): number =>
  newAgeBrackets.find((b) => years >= b.min && years <= b.max)?.points ?? 0;

export function agePointsRange(bracket: string, birth: string, at: string): Range {
  if (isYm(birth)) return exact(newAgePoints(Math.floor(monthsBetween(birth, at) / 12)));
  const m = /^(\d+)-(\d+)$/.exec(bracket);
  if (!m) return exact(0);
  const [from, to] = [Number(m[1]), Number(m[2])];
  return span(Array.from({ length: to - from + 1 }, (_, i) => newAgePoints(from + i)));
}

/** Months a form bracket can stand for; an unanswered field means "below the first bracket" */
function bracketMonths(value: string, firstBracketYears: number): Range {
  const m = /^(\d+)-(\d+)$/.exec(value);
  if (!m) return { min: 0, max: firstBracketYears * 12 - 1 };
  return { min: Number(m[1]) * 12, max: Number(m[2]) * 12 };
}

/** Related work inside the 10-year window. Australian and overseas work count alike. */
export function workMonthsRange(job: JobAssessment, at: string): Range {
  const windowStart = addMonths(at, -120);
  const period = (start: string, end: string): [string, string] | null => {
    const s = start > windowStart ? start : windowStart;
    const e = isYm(end) && end < at ? end : at;
    return s < e ? [s, e] : null;
  };
  const length = (p: [string, string] | null) => (p ? monthsBetween(p[0], p[1]) : 0);

  const ausDated = isYm(job.ausWorkStart);
  const ovsDated = isYm(job.overseasWorkStart);
  const a = ausDated ? period(job.ausWorkStart, job.ausWorkEnd) : null;
  const o = ovsDated ? period(job.overseasWorkStart, job.overseasWorkEnd) : null;

  if (ausDated && ovsDated) {
    let overlap = 0;
    if (a && o) {
      const s = a[0] > o[0] ? a[0] : o[0];
      const e = a[1] < o[1] ? a[1] : o[1];
      overlap = Math.max(0, monthsBetween(s, e));
    }
    return exact(length(a) + length(o) - overlap);
  }

  const aus = ausDated ? exact(length(a)) : bracketMonths(job.ausWork, 1);
  const ovs = ovsDated ? exact(length(o)) : bracketMonths(job.overseasWork, 3);
  // The two periods may overlap, so only the longer one is certain
  return { min: Math.max(aus.min, ovs.min), max: Math.min(120, aus.max + ovs.max) };
}

/** null = the 24-month threshold cannot be decided from the form */
function hasExperience(job: JobAssessment, at: string, answer: NewTestExtras['experience24']): boolean | null {
  const months = workMonthsRange(job, at);
  if (months.min >= NEW_WORK_MONTHS) return true;
  if (months.max < NEW_WORK_MONTHS) return false;
  return answer === '' ? null : answer === 'yes';
}

function workPointsRange(anzsco: string, experienced: boolean | null): Range {
  if (experienced === false) return exact(0);
  if (!anzsco) return { min: 0, max: newWorkPoints[1] };
  const level = skillLevel(anzsco);
  const points = level === 3 ? 0 : newWorkPoints[level];
  return { min: experienced ? points : 0, max: points };
}

const isExemptPartner = (status: string) => status === 'single' || status === 'partnerCitizen';

export function partnerPointsRange(status: string, extras: NewTestExtras): Range {
  if (isExemptPartner(status)) return exact(NEW_PARTNER_EXEMPT_POINTS);
  const quals = extras.partnerQualification ? [extras.partnerQualification] : [...partnerQualifications];
  const english = extras.partnerEnglish ? [extras.partnerEnglish] : [...partnerEnglishLevels];
  return span(quals.flatMap((q) => english.map((e) => newPartnerPoints[q][e])));
}

// —— maximum scores ——————————————————————————————————————————————————————————

const top = (options: PointOption[]) => Math.max(...options.map((o) => o.points));

export const OLD_BASE_MAX =
  Object.values(sharedSelectCriteria).reduce((sum, options) => sum + top(options), 0)
  + Object.values(sharedBonusCriteria).reduce((sum: number, v) => sum + v, 0)
  + Math.min(top(jobSelectCriteria.ausWork) + top(jobSelectCriteria.overseasWork), EMPLOYMENT_EXPERIENCE_CAP)
  + professionalYearPoints;

/** Before nomination and without regional study, i.e. the subclass 189 maximum */
export const NEW_BASE_MAX =
  Math.max(...newAgeBrackets.map((b) => b.points))
  + Math.max(...Object.values(newEnglishPoints))
  + newWorkPoints[1]
  + Math.max(PRIORITY_SKILLS_POINTS, ...Object.values(newEducationPoints))
  + newStudyPoints.ausStudy
  + newStudyPoints.communityLanguage
  + NEW_PARTNER_EXEMPT_POINTS;

// —— comparison ——————————————————————————————————————————————————————————————

export interface ComparisonInput {
  shared: SharedCriteria;
  jobs: JobAssessment[];
  dates: PlanningDates;
  extras: NewTestExtras;
  /** YYYY-MM the current test is scored at */
  at: string;
  /** YYYY-MM the new test is scored at; defaults to `at`. Only dated answers move with it. */
  newAt?: string;
}

/** One comparison per skills assessment, index-aligned with `jobs` */
export function compareTests({ shared, jobs, dates, extras, at, newAt = at }: ComparisonInput): JobComparison[] {
  const derived = applyDates(shared, jobs, dates, at);
  const evaluation = evaluate(derived.shared, derived.jobs);
  const s = derived.shared;
  const oldShared = evaluation.shared;

  const age = agePointsRange(s.age, dates.birth, newAt);
  const partner = partnerPointsRange(s.partnerStatus, extras);
  const education = Math.max(
    newEducationPoints[s.education] ?? 0,
    extras.prioritySkills ? PRIORITY_SKILLS_POINTS : 0,
  );

  return evaluation.jobs.map((je, i) => {
    // Raw job keeps the exact months; the derived one only has brackets
    const experienced = hasExperience(jobs[i], newAt, extras.experience24);
    const undecided = hasExperience(jobs[i], newAt, '') === null;
    const canScoreWork = !je.job.anzsco || skillLevel(je.job.anzsco) !== 3;

    const rows: FactorRow[] = [
      { key: 'age', old: oldShared.age, next: age },
      { key: 'english', old: oldShared.english, next: exact(newEnglishPoints[s.english] ?? 0) },
      {
        key: 'work',
        old: Math.min(je.points.ausWork + je.points.overseasWork, EMPLOYMENT_EXPERIENCE_CAP),
        next: workPointsRange(je.job.anzsco, experienced),
      },
      { key: 'education', old: oldShared.education, next: exact(education) },
      { key: 'partnerStatus', old: oldShared.partnerStatus, next: partner },
      { key: 'ausStudy', old: oldShared.ausStudy, next: exact(s.ausStudy ? newStudyPoints.ausStudy : 0) },
      {
        key: 'communityLanguage',
        old: oldShared.communityLanguage,
        next: exact(s.communityLanguage ? newStudyPoints.communityLanguage : 0),
      },
      // Regional study only counts for 190/491 now, so it is added per pathway below
      { key: 'regionalStudy', old: oldShared.regionalStudy, next: exact(0) },
      { key: 'stem', old: oldShared.stem, next: exact(0) },
      { key: 'professionalYear', old: je.points.professionalYear, next: exact(0) },
    ];

    const base = rows.reduce((sum, r) => add(sum, r.next), exact(0));
    const regional = s.regionalStudy ? newStudyPoints.regionalStudy : 0;

    return {
      rows,
      pathways: pathways.map((p) => {
        const nominated = p.code !== '189';
        return {
          code: p.code,
          old: je.base + p.bonus,
          oldMax: OLD_BASE_MAX + p.bonus,
          next: nominated ? add(add(base, exact(regional)), newNominationRange) : base,
          nextMax: NEW_BASE_MAX + (nominated ? newStudyPoints.regionalStudy + newNominationRange.max : 0),
        };
      }),
      needs: {
        birth: age.min !== age.max,
        occupation: !je.job.anzsco && experienced !== false,
        experience: undecided && canScoreWork,
        partner: !isExemptPartner(s.partnerStatus),
      },
    };
  });
}
