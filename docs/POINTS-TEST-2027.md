# 2027 points test

Checked 2026-12-29. Data: `src/data/pointsCriteria2027.ts`, `src/data/skillLevels.ts`. Logic: `src/lib/comparison.ts`.

## Legal basis

- Migration Amendment (Points Test Reform) Regulations 2026, [F2026L01742](https://www.legislation.gov.au/F2026L01742), registered 15 December 2026.
- Applies to subclass 189, 190 and 491 applications **made on or after 1 July 2027**, by application date, not invitation date.
- Home Affairs says people invited under the current test must lodge within 60 days and by 30 June 2027, and that EOIs can be updated for the new test from 2 April 2027 ([announcement](https://www.homeaffairs.gov.au/News-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx)).
- Only the highest item in each Part of Schedule 6D counts (reg 2.26AC(4), not repealed by the reform).

## Not published yet

| Item | How the site handles it |
|---|---|
| State/Territory groups 1–5 (5 to 25 nomination points) | Range |
| Priority skills occupations and conditions (50 points) | Off by default, opt-in and labelled hypothetical |
| Any change to the 65-point pass mark | Not shown for the new test |

## Where the existing form is too coarse

The main form is unchanged. When an answer maps to several new values, the new score is a range.

- **Age:** exact with a birth month, otherwise the range across the old bracket.
- **Work:** needs 24 months in 10 years at ANZSCO skill level 1 or 2. Australian and overseas work are pooled, because the new items do not distinguish them. The section asks a yes/no question when the form cannot decide.
- **Partner:** now depends on qualification and English, asked in the section.

## Scoring date

The current test is scored as of today. The new test defaults to July 2027, its first applicable month, and can be switched to today. Only dated answers (birth month, work start and end) move with the date.

## To verify

Skill levels come from a secondary source that uses New Zealand levels where they differ. Only some unit groups were checked against the ABS; see the header of `skillLevels.ts`.
