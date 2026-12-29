import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import Logo from './Logo';
import { AUTHOR, GUIDE_COPY, GUIDE_PATHS, GUIDE_UPDATED, HTML_LANG, LANG_PATHS, guideJsonLd } from '@/lib/seo';
import type { SiteLang } from '@/lib/seo';
import { NEW_BASE_MAX, OLD_BASE_MAX } from '@/lib/comparison';
import {
  EMPLOYMENT_EXPERIENCE_CAP,
  jobSelectCriteria,
  optionPoints,
  pathways,
  professionalYearPoints,
  sharedBonusCriteria,
  sharedSelectCriteria,
} from '@/data/pointsCriteria';
import type { PointOption } from '@/data/pointsCriteria';
import {
  LEGISLATION_URL,
  HOME_AFFAIRS_URL,
  NEW_PARTNER_EXEMPT_POINTS,
  PRIORITY_SKILLS_POINTS,
  newAgeBrackets,
  newEducationPoints,
  newEnglishPoints,
  newNominationRange,
  newPartnerPoints,
  newStudyPoints,
  newWorkPoints,
} from '@/data/pointsCriteria2027';

// Static explainer of the 2027 points test. It is a server component with no
// i18next, so the whole text is in the HTML for search engines and AI crawlers
// that do not run JavaScript. Every point value comes from src/data.

type Row = [label: string, current: ReactNode, next: ReactNode];

const pts = (options: PointOption[], value: string) => optionPoints(options, value);
const { age, english, education, partnerStatus } = sharedSelectCriteria;
const { ausWork, overseasWork } = jobSelectCriteria;
const nomination = (code: '190' | '491') => pathways.find((p) => p.code === code)!.bonus;
const top = (options: PointOption[]) => Math.max(...options.map((o) => o.points));
const partnerMax = newPartnerPoints.doctorate.superior;
const groups = `${newNominationRange.min}–${newNominationRange.max}`;

interface Copy {
  back: string;
  updated: string;
  summary: string[];
  cta: string;
  tableTitle: string;
  factor: string;
  current: string;
  next: string;
  rows: Row[];
  max: string;
  ageTitle: string;
  ageUnit: string;
  ageNote: string;
  partnerTitle: string;
  partnerNote: string;
  partnerHead: [string, string, string, string];
  partnerRows: [string, keyof typeof newPartnerPoints][];
  datesTitle: string;
  dates: [string, string][];
  pendingTitle: string;
  pending: string[];
  sourcesTitle: string;
  sources: [string, string][];
  disclaimer: string;
  by: string;
}

const COPY: Record<SiteLang, Copy> = {
  en: {
    back: 'EOI Points Calculator',
    updated: 'Last checked',
    summary: [
      'Australia replaces its skilled migration points test on 1 July 2027. The new test applies to subclass 189, 190 and 491 visa applications made on or after that date. Applications made before it are assessed under the current test.',
      `English, qualifications and younger age bands are worth more. Work experience is simplified to a single 24-month requirement. The Professional Year and the separate STEM research points are removed. The highest score before nomination rises from ${OLD_BASE_MAX} to ${NEW_BASE_MAX}, so a higher score does not by itself make an invitation more likely.`,
    ],
    cta: 'Calculate your score under both tests',
    tableTitle: 'Current and new points by factor',
    factor: 'Factor',
    current: 'Current test',
    next: 'From 1 July 2027',
    rows: [
      ['Age (highest band)', top(age), Math.max(...newAgeBrackets.map((b) => b.points))],
      ['English: Competent', pts(english, 'ielts6'), newEnglishPoints.ielts6],
      ['English: Proficient', pts(english, 'ielts7'), newEnglishPoints.ielts7],
      ['English: Superior', pts(english, 'ielts8'), newEnglishPoints.ielts8],
      ['Doctorate', pts(education, 'phd'), newEducationPoints.phd],
      ['Bachelor or Masters', pts(education, 'bachelor'), newEducationPoints.bachelor],
      ['Diploma or trade qualification', pts(education, 'diploma'), newEducationPoints.diploma],
      ['Priority skills (replaces education points)', 'None', PRIORITY_SKILLS_POINTS],
      [
        'Skilled work',
        `Up to ${top(ausWork)} in Australia and ${top(overseasWork)} overseas, by years worked; ${EMPLOYMENT_EXPERIENCE_CAP} combined at most`,
        `${newWorkPoints[1]} for an ANZSCO skill level 1 occupation, ${newWorkPoints[2]} for level 2, with 24 months of work in the last 10 years, in Australia and overseas combined`,
      ],
      ['No partner, or an Australian citizen or permanent resident partner', pts(partnerStatus, 'single'), NEW_PARTNER_EXEMPT_POINTS],
      [
        'Other partner',
        `${pts(partnerStatus, 'partnerSkills')} with a skills assessment and competent English, ${pts(partnerStatus, 'partnerEnglish')} with competent English`,
        `0–${partnerMax}, by qualification and English`,
      ],
      ['Australian study', sharedBonusCriteria.ausStudy, newStudyPoints.ausStudy],
      ['Community language (NAATI)', sharedBonusCriteria.communityLanguage, newStudyPoints.communityLanguage],
      ['Study in regional Australia', sharedBonusCriteria.regionalStudy, `${newStudyPoints.regionalStudy}, subclass 190 and 491 only`],
      ['STEM Masters by research or doctorate in Australia', sharedBonusCriteria.stem, 'Removed'],
      ['Professional Year', professionalYearPoints, 'Removed'],
      ['Nomination, subclass 190', nomination('190'), `${groups}, by State or Territory group`],
      ['Nomination or sponsorship, subclass 491', nomination('491'), `${groups}, by State or Territory group`],
    ],
    max: 'Highest score before nomination (subclass 189)',
    ageTitle: 'New age points',
    ageUnit: 'years',
    ageNote: 'Age is counted at the time of invitation. No points are listed for age 44.',
    partnerTitle: 'New partner points',
    partnerNote:
      'These apply to a partner on the same application who is under 45 at the time of invitation. A partner skills assessment is no longer needed.',
    partnerHead: ['Partner’s qualification', 'Below Proficient', 'Proficient', 'Superior'],
    partnerRows: [
      ['No bachelor degree', 'none'],
      ['Bachelor or Masters', 'bachelor'],
      ['Doctorate', 'doctorate'],
    ],
    datesTitle: 'Key dates',
    dates: [
      ['2 April 2027', 'EOIs can be submitted or updated in SkillSelect for the new test.'],
      ['30 June 2027', 'Last day to apply under the current test. The application must also be made within 60 days of the invitation.'],
      ['1 July 2027', 'The new test applies to every application made from this day.'],
    ],
    pendingTitle: 'Not published yet',
    pending: [
      'Which States and Territories fall into which nomination group.',
      'The occupations and conditions for priority skills. Home Affairs has said they cover skilled trades in priority housing construction occupations.',
      'Whether the pass mark, currently 65 points, will change.',
    ],
    sourcesTitle: 'Sources',
    sources: [
      ['Migration Amendment (Points Test Reform) Regulations 2026, F2026L01742', LEGISLATION_URL],
      ['Department of Home Affairs: new skilled visa points test', HOME_AFFAIRS_URL],
    ],
    disclaimer: 'This page is general information, not migration advice. Check the Department of Home Affairs or a registered migration agent before you act.',
    by: 'Published by',
  },
  zh: {
    back: 'EOI 积分计算器',
    updated: '最后核对',
    summary: [
      '澳大利亚技术移民将于 2027 年 7 月 1 日启用新的打分表，适用于当天及之后递交的 189、190 和 491 签证申请。此前递交的申请仍按现行打分表评估。',
      `新表提高了英语、学历和较低年龄段的分值，工作经验简化为“满 24 个月”一项要求，并取消了职业年加分和单独的 STEM 研究型学位加分。不含担保的满分由 ${OLD_BASE_MAX} 分提高到 ${NEW_BASE_MAX} 分，因此分数上升并不等于更容易获邀。`,
    ],
    cta: '用新旧两套打分表计算我的分数',
    tableTitle: '新旧打分表逐项对比',
    factor: '项目',
    current: '现行打分表',
    next: '2027 年 7 月 1 日起',
    rows: [
      ['年龄（最高档）', top(age), Math.max(...newAgeBrackets.map((b) => b.points))],
      ['英语：普通（Competent）', pts(english, 'ielts6'), newEnglishPoints.ielts6],
      ['英语：熟练（Proficient）', pts(english, 'ielts7'), newEnglishPoints.ielts7],
      ['英语：精通（Superior）', pts(english, 'ielts8'), newEnglishPoints.ielts8],
      ['博士', pts(education, 'phd'), newEducationPoints.phd],
      ['学士或硕士', pts(education, 'bachelor'), newEducationPoints.bachelor],
      ['文凭（Diploma）或技工资格', pts(education, 'diploma'), newEducationPoints.diploma],
      ['优先技能（取代学历分）', '无', PRIORITY_SKILLS_POINTS],
      [
        '相关工作经验',
        `按年限计分，澳洲最高 ${top(ausWork)} 分，海外最高 ${top(overseasWork)} 分，合计不超过 ${EMPLOYMENT_EXPERIENCE_CAP} 分`,
        `过去 10 年内澳洲和海外合计满 24 个月：ANZSCO 技能等级 1 的职业 ${newWorkPoints[1]} 分，等级 2 的职业 ${newWorkPoints[2]} 分`,
      ],
      ['单身，或伴侣为澳洲公民 / 永居', pts(partnerStatus, 'single'), NEW_PARTNER_EXEMPT_POINTS],
      [
        '其他伴侣情况',
        `有职业评估且英语达普通水平 ${pts(partnerStatus, 'partnerSkills')} 分，仅英语达普通水平 ${pts(partnerStatus, 'partnerEnglish')} 分`,
        `0–${partnerMax} 分，取决于学历和英语`,
      ],
      ['澳洲学习', sharedBonusCriteria.ausStudy, newStudyPoints.ausStudy],
      ['社区语言（NAATI）', sharedBonusCriteria.communityLanguage, newStudyPoints.communityLanguage],
      ['偏远地区学习', sharedBonusCriteria.regionalStudy, `${newStudyPoints.regionalStudy}，仅限 190 和 491`],
      ['澳洲 STEM 研究型硕士或博士', sharedBonusCriteria.stem, '取消'],
      ['职业年（Professional Year）', professionalYearPoints, '取消'],
      ['190 州担保', nomination('190'), `${groups}，取决于州 / 领地分组`],
      ['491 州担保或亲属担保', nomination('491'), `${groups}，取决于州 / 领地分组`],
    ],
    max: '不含担保的满分（189）',
    ageTitle: '新表年龄分',
    ageUnit: '岁',
    ageNote: '年龄按获邀时计算。44 岁没有对应的加分项。',
    partnerTitle: '新表伴侣分',
    partnerNote: '适用于一同申请、获邀时未满 45 岁的伴侣。新表不再要求伴侣做职业评估。',
    partnerHead: ['伴侣学历', '低于熟练水平', '熟练', '精通'],
    partnerRows: [
      ['无学士或以上学历', 'none'],
      ['学士或硕士', 'bachelor'],
      ['博士', 'doctorate'],
    ],
    datesTitle: '关键日期',
    dates: [
      ['2027 年 4 月 2 日', '可在 SkillSelect 中按新打分表提交或更新 EOI。'],
      ['2027 年 6 月 30 日', '按现行打分表递交签证申请的最后一天，同时须在获邀后 60 天内递交。'],
      ['2027 年 7 月 1 日', '当天起递交的申请全部适用新打分表。'],
    ],
    pendingTitle: '尚未公布的内容',
    pending: [
      '各州和领地属于哪个担保分组。',
      '优先技能的具体职业和条件。内政部表示，该项面向优先住房建设职业的技术工人。',
      '目前为 65 分的最低分数线是否调整。',
    ],
    sourcesTitle: '资料来源',
    sources: [
      ['《2026 年移民（打分制度改革）修订条例》F2026L01742（英文）', LEGISLATION_URL],
      ['澳大利亚内政部：新技术签证打分表说明（英文）', HOME_AFFAIRS_URL],
    ],
    disclaimer: '本页为一般性信息，不构成移民建议。作出决定前，请以澳大利亚内政部或注册移民代理的信息为准。',
    by: '发布者',
  },
};

const link = 'text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground';
const card = 'rounded-[1.25rem] bg-surface p-5 shadow-surface sm:p-7';
const h2 = 'm-0 text-xl leading-snug font-medium';
const th = 'py-2 pr-4 text-left text-xs font-medium text-muted last:pr-0';
const td = 'py-3 pr-4 align-top last:pr-0';

export default function PointsTestGuide({ lang }: { lang: SiteLang }) {
  const c = COPY[lang];
  const other: SiteLang = lang === 'en' ? 'zh' : 'en';

  return (
    <div lang={HTML_LANG[lang]} className="mx-auto max-w-[60rem] px-4 pt-6 pb-20 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(guideJsonLd(lang)) }} />
      <nav className="flex items-center justify-between gap-4">
        <a href={LANG_PATHS[lang]} aria-label={c.back} className="rounded-lg text-foreground no-underline">
          <Logo />
        </a>
        <a href={GUIDE_PATHS[other]} hrefLang={HTML_LANG[other]} lang={HTML_LANG[other]} className={`text-sm ${link}`}>
          {other === 'zh' ? '中文版' : 'English version'}
        </a>
      </nav>

      <main>
        <article>
          <header className="pt-16 pb-12">
            <h1 className="headline m-0 max-w-[18em] text-[clamp(2.125rem,5vw,3.5rem)] leading-[1.08] text-balance">
              {GUIDE_COPY[lang].heading}
            </h1>
            {c.summary.map((p) => (
              <p key={p} className="mt-5 mb-0 max-w-[44rem] text-base leading-relaxed text-pretty">{p}</p>
            ))}
            <p className="mt-5 mb-0 text-sm text-muted">
              {c.updated} <time dateTime={GUIDE_UPDATED}>{GUIDE_UPDATED}</time> · {c.by}{' '}
              <a href={AUTHOR.url} className={link}>{AUTHOR.name}</a>
            </p>
            <a
              href={`${LANG_PATHS[lang]}#calculator`}
              className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background no-underline transition-opacity hover:opacity-85"
            >
              {c.cta}
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.2} />
            </a>
          </header>

          <div className="grid gap-4">
            <section className={card}>
              <h2 className={h2}>{c.tableTitle}</h2>
              <table className="mt-4 w-full border-collapse text-sm leading-normal tabular-nums">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className={`${th} w-[36%]`}>{c.factor}</th>
                    <th scope="col" className={`${th} w-[30%]`}>{c.current}</th>
                    <th scope="col" className={th}>{c.next}</th>
                  </tr>
                </thead>
                <tbody>
                  {c.rows.map(([label, current, next]) => (
                    <tr key={label} className="border-b border-separator">
                      <th scope="row" className={`${td} text-left font-normal`}>{label}</th>
                      <td className={`${td} text-muted`}>{current}</td>
                      <td className={td}>{next}</td>
                    </tr>
                  ))}
                  <tr className="font-medium">
                    <th scope="row" className={`${td} text-left font-medium`}>{c.max}</th>
                    <td className={td}>{OLD_BASE_MAX}</td>
                    <td className={td}>{NEW_BASE_MAX}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <div className="grid items-start gap-4 md:grid-cols-2">
              <section className={card}>
                <h2 className={h2}>{c.ageTitle}</h2>
                <table className="mt-4 w-full border-collapse text-sm tabular-nums">
                  <tbody>
                    {newAgeBrackets.map((b) => (
                      <tr key={b.min} className="border-b border-separator last:border-0">
                        <th scope="row" className={`${td} text-left font-normal`}>{b.min}–{b.max} {c.ageUnit}</th>
                        <td className={`${td} text-right`}>{b.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 mb-0 text-xs leading-relaxed text-muted">{c.ageNote}</p>
              </section>

              <section className={card}>
                <h2 className={h2}>{c.partnerTitle}</h2>
                <table className="mt-4 w-full border-collapse text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-border">
                      {c.partnerHead.map((x) => <th key={x} scope="col" className={`${th} align-bottom`}>{x}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {c.partnerRows.map(([label, key]) => (
                      <tr key={key} className="border-b border-separator last:border-0">
                        <th scope="row" className={`${td} text-left font-normal`}>{label}</th>
                        <td className={td}>{newPartnerPoints[key].lower}</td>
                        <td className={td}>{newPartnerPoints[key].proficient}</td>
                        <td className={td}>{newPartnerPoints[key].superior}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 mb-0 text-xs leading-relaxed text-muted">{c.partnerNote}</p>
              </section>

              <section className={card}>
                <h2 className={h2}>{c.datesTitle}</h2>
                <dl className="mt-4 mb-0 grid gap-4 text-sm leading-relaxed">
                  {c.dates.map(([date, text]) => (
                    <div key={date}>
                      <dt className="font-medium">{date}</dt>
                      <dd className="m-0 text-muted">{text}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className={card}>
                <h2 className={h2}>{c.pendingTitle}</h2>
                <ul className="mt-4 mb-0 grid list-disc gap-3 pl-4 text-sm leading-relaxed text-muted">
                  {c.pending.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </section>
            </div>
          </div>

          <footer className="mt-10 text-sm leading-relaxed">
            <h2 className="m-0 text-base font-medium">{c.sourcesTitle}</h2>
            <ul className="mt-3 mb-0 grid list-none gap-2 p-0">
              {c.sources.map(([label, href]) => (
                <li key={href}><a href={href} className={link}>{label}</a></li>
              ))}
            </ul>
            <p className="mt-6 mb-0 max-w-[44rem] text-muted">{c.disclaimer}</p>
          </footer>
        </article>
      </main>
    </div>
  );
}
