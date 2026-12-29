// Reformed points test (Schedule 6D as replaced on 1 July 2027).
// Source: Migration Amendment (Points Test Reform) Regulations 2026, F2026L01742,
//   registered 2026-12-15, https://www.legislation.gov.au/F2026L01742
// Applies to 189/190/491 visa applications made on or after 1 July 2027 (reg 17401(3)).
// Only the highest-scoring item in each Part counts (reg 2.26AC(4)).
// Not published as of 2026-12-29: State/Territory groups, the priority-skills
// requirement, and any change to the pass mark. Do not hardcode guesses for these.

export const LEGISLATION_URL = 'https://www.legislation.gov.au/F2026L01742';
export const HOME_AFFAIRS_URL =
  'https://www.homeaffairs.gov.au/News-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx';

export const NEW_TEST_START = '2027-07-01';

/** 6D11–6D17: inclusive age in whole years at invitation; no item covers 44 */
export const newAgeBrackets: readonly { min: number; max: number; points: number }[] = [
  { min: 18, max: 20, points: 35 },
  { min: 21, max: 29, points: 40 },
  { min: 30, max: 33, points: 32 },
  { min: 34, max: 36, points: 24 },
  { min: 37, max: 39, points: 16 },
  { min: 40, max: 41, points: 8 },
  { min: 42, max: 43, points: 4 },
];

/** 6D21–6D22, keyed by the form's existing values */
export const newEnglishPoints: Record<string, number> = { ielts6: 0, ielts7: 20, ielts8: 40 };

/** 6D31–6D32: by ANZSCO skill level of the occupation; levels 3–5 score nothing */
export const newWorkPoints: Record<1 | 2, number> = { 1: 20, 2: 10 };
export const NEW_WORK_MONTHS = 24;

/** 6D42–6D46, keyed by the form's existing values */
export const newEducationPoints: Record<string, number> = {
  phd: 50,
  bachelor: 20,
  diploma: 10,
  cert3: 10,
  apprenticeship: 10,
};
/** 6D41, same Part as education, so it replaces rather than adds to it */
export const PRIORITY_SKILLS_POINTS = 50;

/** 6D51, 6D61, 6D71 */
export const newStudyPoints = { ausStudy: 5, communityLanguage: 5, regionalStudy: 5 } as const;

/** 6D81: no partner, or an Australian citizen / permanent resident partner */
export const NEW_PARTNER_EXEMPT_POINTS = 20;

export const partnerQualifications = ['none', 'bachelor', 'doctorate'] as const;
export const partnerEnglishLevels = ['lower', 'proficient', 'superior'] as const;
export type PartnerQualification = (typeof partnerQualifications)[number];
export type PartnerEnglish = (typeof partnerEnglishLevels)[number];

/** 6D82–6D89: partner on the same application, under 45 at invitation */
export const newPartnerPoints: Record<PartnerQualification, Record<PartnerEnglish, number>> = {
  none: { lower: 0, proficient: 5, superior: 10 },
  bachelor: { lower: 5, proficient: 10, superior: 15 },
  doctorate: { lower: 10, proficient: 15, superior: 20 },
};

/** 6D91–6D95 (190) and 6D101–6D105 (491): depends on the unpublished group 1–5 */
export const newNominationRange = { min: 5, max: 25 } as const;
