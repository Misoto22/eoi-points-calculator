import type { Metadata } from 'next';
import en from '../../public/locales/en/common.json';
import zh from '../../public/locales/zh/common.json';
import { buildOgQuery } from './og';
import { parseStateFromParams } from './urlState';

/** The one indexable origin. The *.vercel.app alias canonicalises to it. */
export const SITE_URL = 'https://eoi-calculator.misoto22.com';
export const SITE_NAME = 'EOI Points Calculator';

export type SiteLang = 'en' | 'zh';

export const LANG_PATHS: Record<SiteLang, string> = { en: '/', zh: '/zh' };

/** hreflang map; every language page must list all of them, itself included */
export const LANGUAGE_ALTERNATES = {
  en: LANG_PATHS.en,
  'zh-Hans': LANG_PATHS.zh,
  'x-default': LANG_PATHS.en,
};

const COPY: Record<SiteLang, { title: string; description: string; ogLocale: string }> = {
  en: {
    title: 'EOI Points Calculator Australia: 189, 190 & 491 Visas',
    description:
      'Free EOI points calculator for Australian skilled migration. Work out your score for the 189, 190 and 491 visas, compare occupations and project it over 5 years.',
    ogLocale: 'en_AU',
  },
  zh: {
    title: '澳洲技术移民 EOI 打分计算器：189 / 190 / 491 签证算分',
    description:
      '免费的澳大利亚技术移民 EOI 打分工具：计算 189、190、491 签证分数，并行比较多个职业评估，查看各州担保清单差异，并推演未来 5 年的分数变化。',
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
    alternates: { canonical: LANG_PATHS[lang], languages: LANGUAGE_ALTERNATES },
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
