'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChartSpline, CircleHelp, Files, ListChecks, Route } from 'lucide-react';
import { Reveal, order } from './motion';
import { LANG_PATHS } from '@/lib/seo';
import type { SiteLang } from '@/lib/seo';

interface Entry {
  q: string;
  a: string;
}

// Server-rendered explainer text, so the page says what it does before any
// JavaScript runs. Point values are deliberately absent: they live in src/data
// and would silently go stale here.
const CONTENT: Record<
  SiteLang,
  { heading: [string, string]; entries: Entry[]; other: { lang: SiteLang; hrefLang: string; label: string } }
> = {
  en: {
    heading: ['About EOI points,', 'briefly answered.'],
    entries: [
      {
        q: 'What is an EOI?',
        a: 'An expression of interest (EOI) is the profile you submit through SkillSelect before you can be invited to apply for certain Australian skilled visas. It is not a visa application. You can update it at any time until you receive an invitation.',
      },
      {
        q: 'How do the 189, 190 and 491 visas differ?',
        a: 'Subclass 189 is the Skilled Independent visa and needs no nomination. Subclass 190 needs nomination by a state or territory. Subclass 491 is a provisional visa for regional Australia and needs state or territory nomination, or sponsorship by an eligible family member. The calculator checks all three for each occupation you add.',
      },
      {
        q: 'What does the calculator take into account?',
        a: 'Age, English, qualifications, partner status, Australian and regional study, STEM research degrees, NAATI certification, the Professional Year, and skilled work in Australia and overseas.',
      },
      {
        q: 'Can I compare more than one occupation?',
        a: 'Yes. Add a skills assessment for each occupation. Your personal details are shared between them, while work experience and the Professional Year are entered separately, so you can see which occupation gives you the stronger pathway.',
      },
      {
        q: 'How will my score change over time?',
        a: 'Enter months such as your birth month and work start dates, and the score timeline projects the next five years, including birthdays that change your age bracket, work milestones, and expiring English tests or skills assessments.',
      },
    ],
    other: { lang: 'zh', hrefLang: 'zh-Hans', label: '中文版' },
  },
  zh: {
    heading: ['关于 EOI 打分，', '你可能想知道。'],
    entries: [
      {
        q: '什么是 EOI？',
        a: 'EOI（Expression of Interest，意向书）是您通过 SkillSelect 系统提交的个人资料。部分澳大利亚技术移民签证须先提交 EOI，获得邀请后才能申请。EOI 本身不是签证申请，在收到邀请之前可以随时更新。',
      },
      {
        q: '189、190 和 491 签证有什么区别？',
        a: '189 是独立技术移民签证，不需要担保。190 需要州或领地政府提名。491 是面向偏远地区的临时签证，需要州或领地政府提名，或由符合条件的亲属担保。计算器会针对您添加的每个职业同时检查这三类签证。',
      },
      {
        q: '打分时会考虑哪些条件？',
        a: '年龄、英语、学历、伴侣状态、澳洲学习与偏远地区学习、STEM 研究型学位、NAATI 认证、职业年，以及澳洲和海外的相关工作经验。',
      },
      {
        q: '可以同时比较多个职业吗？',
        a: '可以。为每个职业添加一个职业评估即可。个人条件由所有职业共用，工作经验和职业年则分别填写，方便您看出哪个职业的移民路径更有优势。',
      },
      {
        q: '我的分数以后会怎么变化？',
        a: '填写出生年月、工作开始月份等日期后，分数推演会展示未来五年的变化，包括年龄段变动、工作年限达标，以及英语成绩或职业评估过期。',
      },
    ],
    other: { lang: 'en', hrefLang: 'en', label: 'English version' },
  },
};

/** One per entry, in the same order in both languages */
const ICONS = [CircleHelp, Route, ListChecks, Files, ChartSpline];

export default function SeoContent({ lang: serverLang }: { lang: SiteLang }) {
  // The server renders the URL's language; once mounted, follow the visitor's
  // choice like the rest of the page does.
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const lang: SiteLang = mounted && i18n.language ? (i18n.language.startsWith('zh') ? 'zh' : 'en') : serverLang;
  const { heading, entries, other } = CONTENT[lang];
  return (
    <section lang={lang === 'zh' ? 'zh-Hans' : 'en'} className="mt-32">
      <Reveal>
        <h2 className="headline m-0 text-center text-[clamp(2.125rem,4vw,3rem)] leading-none">
          <span className="reveal-line">
            <span>{heading[0]}</span>
          </span>{' '}
          <span className="reveal-line" style={order(1)}>
            <span className="headline-tail mt-0.5">{heading[1]}</span>
          </span>
        </h2>
      </Reveal>
      <Reveal className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map(({ q, a }, i) => {
          const Icon = ICONS[i];
          return (
            <div key={q} className="reveal-item" style={order(i)}>
              <span className="grid size-10 place-items-center rounded-xl bg-default" aria-hidden="true">
                <Icon className="size-4" strokeWidth={2.4} />
              </span>
              <h3 className="mt-5 mb-0 text-base font-medium">{q}</h3>
              <p className="mt-2 mb-0 max-w-[60rem] text-sm leading-relaxed text-muted">{a}</p>
            </div>
          );
        })}
      </Reveal>
      {/* A real link so crawlers find the other language; the handler only stores
          the choice (changeLanguage would re-render and swap href mid-click) */}
      <a
        href={LANG_PATHS[other.lang]}
        hrefLang={other.hrefLang}
        onClick={() => i18n.services.languageDetector?.cacheUserLanguage(other.lang)}
        lang={other.hrefLang}
        className="mx-auto mt-12 block w-fit text-sm text-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
      >
        {other.label}
      </a>
    </section>
  );
}
