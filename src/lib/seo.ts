import type { Metadata } from 'next';
import en from '../../public/locales/en/common.json';
import zh from '../../public/locales/zh/common.json';
import { buildOgQuery } from './og';
import { parseStateFromParams } from './urlState';
import { HOME_AFFAIRS_URL, LEGISLATION_URL } from '@/data/pointsCriteria2027';

/** The one indexable origin. The *.vercel.app alias canonicalises to it. */
export const SITE_URL = 'https://eoi-calculator.misoto22.com';
export const SITE_NAME = 'EOI Points Calculator';

export type SiteLang = 'en' | 'zh';

export const LANG_PATHS: Record<SiteLang, string> = { en: '/', zh: '/zh' };

/** Pages explaining the 2027 points test */
export const GUIDE_PATHS: Record<SiteLang, string> = { en: '/points-test-2027', zh: '/zh/points-test-2027' };
/** Day its facts were last checked against the sources; change it only after a re-check */
export const GUIDE_UPDATED = '2026-12-29';

export const HTML_LANG: Record<SiteLang, string> = { en: 'en', zh: 'zh-Hans' };
export const AUTHOR = { name: 'Henry Chen', url: 'https://misoto22.com' };

/** hreflang map; every language version must list all of them, itself included */
export const languageAlternates = (paths: Record<SiteLang, string>) => ({
  en: paths.en,
  'zh-Hans': paths.zh,
  'x-default': paths.en,
});

const COPY: Record<SiteLang, { title: string; description: string; ogLocale: string }> = {
  en: {
    title: 'EOI Points Calculator Australia: 189, 190 & 491 Visas',
    description:
      'Free EOI points calculator for Australian skilled migration. Score yourself for the 189, 190 and 491 visas under the current test and the new one from 1 July 2027.',
    ogLocale: 'en_AU',
  },
  zh: {
    title: '澳洲技术移民 EOI 打分计算器：189 / 190 / 491 签证算分',
    description:
      '免费的澳大利亚技术移民 EOI 打分工具：计算 189、190、491 签证分数，对比现行打分表与 2027 年 7 月 1 日起的新打分表，并比较多个职业评估。',
    ogLocale: 'zh_CN',
  },
};

/** Page h1 and subtitle, for the server-rendered shell */
export const HEADINGS: Record<SiteLang, { title: string; subtitle: string }> = {
  en: { title: en.title, subtitle: en.subtitle },
  zh: { title: zh.title, subtitle: zh.subtitle },
};

/**
 * Metadata for a language page. The canonical never carries form state, so the
 * endless ?a=…&jobs=… share links all consolidate into the clean URL; only the
 * social preview image reflects a shared score.
 */
export function buildPageMetadata(
  lang: SiteLang,
  raw: Record<string, string | string[] | undefined> = {},
): Metadata {
  const { title, description, ogLocale } = COPY[lang];
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') params.set(k, v);
  }
  const state = parseStateFromParams(params);
  const image = state
    ? `/api/og?${buildOgQuery(state, lang === 'zh' ? 'zh' : params.get('lng'))}`
    : '/og-image.png';

  return {
    title,
    description,
    alternates: { canonical: LANG_PATHS[lang], languages: languageAlternates(LANG_PATHS) },
    openGraph: {
      title,
      description,
      url: LANG_PATHS[lang],
      siteName: SITE_NAME,
      locale: ogLocale,
      type: 'website',
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export const GUIDE_COPY: Record<SiteLang, { title: string; heading: string; description: string }> = {
  en: {
    title: 'Australia’s New Points Test from 1 July 2027: What Changes',
    heading: 'Australia’s new skilled migration points test from 1 July 2027',
    description:
      'Current and new points compared for the 189, 190 and 491 visas: age, English, education, work, partner and nomination, with key dates and what is still unpublished.',
  },
  zh: {
    title: '2027 年澳洲技术移民新打分表：新旧 EOI 分值对比',
    heading: '2027 年澳洲技术移民新打分表',
    description:
      '189、190、491 签证新旧打分表逐项对比：年龄、英语、学历、工作经验、伴侣和州担保的分值变化，以及关键日期和尚未公布的内容。',
  },
};

export function buildGuideMetadata(lang: SiteLang): Metadata {
  const { title, description } = GUIDE_COPY[lang];
  const url = GUIDE_PATHS[lang];
  const image = '/og-image.png';
  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(GUIDE_PATHS) },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: COPY[lang].ogLocale,
      type: 'article',
      images: [{ url: image, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export function guideJsonLd(lang: SiteLang) {
  const { heading, description } = GUIDE_COPY[lang];
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: heading,
    description,
    inLanguage: HTML_LANG[lang],
    url: SITE_URL + GUIDE_PATHS[lang],
    image: `${SITE_URL}/og-image.png`,
    dateModified: GUIDE_UPDATED,
    publisher: { '@type': 'Person', ...AUTHOR },
    citation: [LEGISLATION_URL, HOME_AFFAIRS_URL],
  };
}
