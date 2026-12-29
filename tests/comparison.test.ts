import { describe, expect, it } from 'vitest';
import {
  NEW_BASE_MAX,
  OLD_BASE_MAX,
  agePointsRange,
  compareTests,
  defaultExtras,
  newAgePoints,
  partnerPointsRange,
  workMonthsRange,
} from '@/lib/comparison';
import type { NewTestExtras } from '@/lib/comparison';
import { evaluate } from '@/lib/points';
import { defaultPlanningDates, defaultSharedCriteria, newJob } from '@/lib/types';
import type { JobAssessment, PlanningDates, SharedCriteria } from '@/lib/types';
import { GOAL_RANGE } from '@/data/pointsCriteria';
import { occupations } from '@/data/occupations';
import { skillLevel } from '@/data/skillLevels';

const AT = '2026-12';
const job = (o: Partial<JobAssessment> = {}): JobAssessment => ({ ...newJob(), ...o });
const compare = (
  shared: Partial<SharedCriteria> = {},
  j: Partial<JobAssessment> = {},
  extras: Partial<NewTestExtras> = {},
  dates: Partial<PlanningDates> = {},
) => compareTests({
  shared: { ...defaultSharedCriteria, ...shared },
  jobs: [job(j)],
  dates: { ...defaultPlanningDates, ...dates },
  extras: { ...defaultExtras, ...extras },
  at: AT,
})[0];
const path = (c: ReturnType<typeof compare>, code: string) => c.pathways.find((p) => p.code === code)!;
const row = (c: ReturnType<typeof compare>, key: string) => c.rows.find((r) => r.key === key)!;

describe('new age points', () => {
  it.each([
    [17, 0], [18, 35], [20, 35], [21, 40], [29, 40], [30, 32], [33, 32], [34, 24], [36, 24],
    [37, 16], [39, 16], [40, 8], [41, 8], [42, 4], [43, 4], [44, 0], [45, 0],
  ])('age %d scores %d', (age, points) => expect(newAgePoints(age)).toBe(points));

  it('spans every new bracket an old bracket covers', () => {
    expect(agePointsRange('18-24', '', AT)).toEqual({ min: 35, max: 40 });
    expect(agePointsRange('25-32', '', AT)).toEqual({ min: 32, max: 40 });
    expect(agePointsRange('33-39', '', AT)).toEqual({ min: 16, max: 32 });
    expect(agePointsRange('40-44', '', AT)).toEqual({ min: 0, max: 8 });
    expect(agePointsRange('', '', AT)).toEqual({ min: 0, max: 0 });
  });

  it('is exact when the birth month is known', () => {
    expect(agePointsRange('25-32', '1996-12', AT)).toEqual({ min: 32, max: 32 }); // turns 30
    expect(agePointsRange('25-32', '1997-01', AT)).toEqual({ min: 40, max: 40 }); // still 29
  });
});

describe('work experience', () => {
  it('counts overlapping dated periods once', () => {
    const j = job({ ausWorkStart: '2025-06', overseasWorkStart: '2025-01', overseasWorkEnd: '2025-12' });
    expect(workMonthsRange(j, AT)).toEqual({ min: 23, max: 23 });
  });

  it('ignores work before the 10-year window', () => {
    const j = job({ ausWorkStart: '2010-01', ausWorkEnd: '2017-12', overseasWorkStart: '2010-01', overseasWorkEnd: '2012-01' });
    expect(workMonthsRange(j, AT)).toEqual({ min: 12, max: 12 });
  });

  it('scores by skill level once 24 months is certain', () => {
    expect(row(compare({}, { anzsco: '261313', ausWork: '3-5' }), 'work').next).toEqual({ min: 20, max: 20 });
    expect(row(compare({}, { anzsco: '261313', overseasWork: '3-5' }), 'work').next).toEqual({ min: 20, max: 20 });
    expect(row(compare({}, { anzsco: '351311', ausWork: '3-5' }), 'work').next).toEqual({ min: 10, max: 10 });
    expect(row(compare({}, { anzsco: '331212', ausWork: '8-10' }), 'work').next).toEqual({ min: 0, max: 0 });
  });

  it('stays a range for 1-3 years until the 24-month question is answered', () => {
    const j = { anzsco: '261313', ausWork: '1-3' };
    expect(row(compare({}, j), 'work').next).toEqual({ min: 0, max: 20 });
    expect(compare({}, j).needs.experience).toBe(true);
    expect(row(compare({}, j, { experience24: 'yes' }), 'work').next).toEqual({ min: 20, max: 20 });
    expect(row(compare({}, j, { experience24: 'no' }), 'work').next).toEqual({ min: 0, max: 0 });
  });

  it('does not let the answer override what the form already proves', () => {
    const c = compare({}, { anzsco: '261313', ausWork: '5-8' }, { experience24: 'no' });
    expect(row(c, 'work').next).toEqual({ min: 20, max: 20 });
    expect(c.needs.experience).toBe(false);
  });
});

describe('partner', () => {
  it.each(['single', 'partnerCitizen'])('%s scores 20', (status) => {
    expect(partnerPointsRange(status, defaultExtras)).toEqual({ min: 20, max: 20 });
  });
  it('is unknown until qualification and English are answered', () => {
    expect(partnerPointsRange('partnerSkills', defaultExtras)).toEqual({ min: 0, max: 20 });
    expect(partnerPointsRange('partnerSkills', { ...defaultExtras, partnerQualification: 'bachelor' }))
      .toEqual({ min: 5, max: 15 });
    expect(partnerPointsRange('', { ...defaultExtras, partnerQualification: 'doctorate', partnerEnglish: 'proficient' }))
      .toEqual({ min: 15, max: 15 });
  });
});

describe('compareTests', () => {
  const shared = {
    age: '25-32', english: 'ielts8', education: 'bachelor', partnerStatus: 'single',
    ausStudy: true, regionalStudy: true, communityLanguage: true, stem: true,
  };
  const c = compare(shared, { anzsco: '261313', ausWork: '3-5', professionalYear: true }, {}, { birth: '1998-01' });

  it('totals each pathway under both tests', () => {
    // old: 30+20+15+10+10+5+5+5 + 10 work + 5 PY = 115
    expect(path(c, '189').old).toBe(115);
    // new: 40+40+20+20 work+20 partner+5+5 = 150
    expect(path(c, '189').next).toEqual({ min: 150, max: 150 });
    // regional study +5, nomination 5–25
    expect(path(c, '190')).toMatchObject({ old: 120, next: { min: 160, max: 180 } });
    expect(path(c, '491')).toMatchObject({ old: 130, next: { min: 160, max: 180 } });
  });

  it('rows add up to the 189 totals, and old scores match evaluate()', () => {
    expect(c.rows.reduce((n, r) => n + r.old, 0)).toBe(path(c, '189').old);
    expect(c.rows.reduce((n, r) => n + r.next.min, 0)).toBe(path(c, '189').next.min);
    const s = { ...defaultSharedCriteria, age: '33-39', education: 'phd' };
    const j = job({ ausWork: '8-10', overseasWork: '8-10' });
    const [r] = compareTests({ shared: s, jobs: [j], dates: defaultPlanningDates, extras: defaultExtras, at: AT });
    expect(path(r, '189').old).toBe(evaluate(s, [j]).jobs[0].base);
  });

  it('drops STEM and Professional Year', () => {
    expect(row(c, 'stem')).toEqual({ key: 'stem', old: 10, next: { min: 0, max: 0 } });
    expect(row(c, 'professionalYear')).toEqual({ key: 'professionalYear', old: 5, next: { min: 0, max: 0 } });
  });

  it('priority skills replaces education points instead of adding to them', () => {
    expect(row(compare({ education: 'cert3' }, {}, { prioritySkills: true }), 'education').next.min).toBe(50);
    expect(row(compare({ education: 'phd' }, {}, { prioritySkills: true }), 'education').next.min).toBe(50);
  });
});

describe('scoring the new test at a later month', () => {
  // Fictional applicant: turns 30 in March 2027, reaches 24 months of work in May 2027
  const input = {
    shared: { ...defaultSharedCriteria, partnerStatus: 'single' },
    jobs: [job({ anzsco: '261313', ausWorkStart: '2025-05', overseasWork: '' })],
    dates: { ...defaultPlanningDates, birth: '1997-03' },
    extras: { ...defaultExtras, experience24: 'no' as const },
    at: AT,
  };

  it('moves age and dated work for the new test only', () => {
    const [now] = compareTests(input);
    const [later] = compareTests({ ...input, newAt: '2027-07' });
    expect(row(now, 'age').next.min).toBe(40);
    expect(row(later, 'age').next.min).toBe(32);
    expect(row(now, 'work').next.min).toBe(0);
    expect(row(later, 'work').next.min).toBe(20);
    expect(later.rows.map((r) => r.old)).toEqual(now.rows.map((r) => r.old));
  });

  it('does not extend work that has ended', () => {
    const jobs = [{ ...input.jobs[0], ausWorkEnd: '2026-10' }];
    const [later] = compareTests({ ...input, jobs, newAt: '2027-07' });
    expect(row(later, 'work').next).toEqual({ min: 0, max: 0 });
  });
});

describe('maximum scores', () => {
  it('old maximum matches the documented 130', () => {
    expect(OLD_BASE_MAX).toBe(GOAL_RANGE.max);
  });
  it('new maximum is 180 for 189 and 210 for 190/491', () => {
    expect(NEW_BASE_MAX).toBe(180);
    const c = compare();
    expect(path(c, '190').nextMax).toBe(210);
    expect(path(c, '491').nextMax).toBe(210);
  });
});

describe('skill levels', () => {
  it('covers representative occupations', () => {
    expect(skillLevel('261313')).toBe(1);
    expect(skillLevel('133111')).toBe(1);
    expect(skillLevel('232511')).toBe(2);
    expect(skillLevel('141111')).toBe(2);
    expect(skillLevel('411214')).toBe(1);
    expect(skillLevel('351411')).toBe(3);
    expect(skillLevel('411213')).toBe(2); // level 1 in New Zealand only
  });
  it('every manager and professional on the list is level 1 or 2', () => {
    for (const o of occupations.filter((x) => /^[12]/.test(x.anzsco))) {
      expect(skillLevel(o.anzsco), o.anzsco).toBeLessThan(3);
    }
  });
});
