import { describe, expect, it } from 'vitest';
import robots from '../src/app/robots';
import sitemap from '../src/app/sitemap';
import { SITE_URL, buildPageMetadata } from '../src/lib/seo';

describe('buildPageMetadata', () => {
  it('gives each language its own canonical and the full hreflang set', () => {
    const en = buildPageMetadata('en');
    const zh = buildPageMetadata('zh');
    expect(en.alternates?.canonical).toBe('/');
    expect(zh.alternates?.canonical).toBe('/zh');
    expect(en.alternates?.languages).toEqual({ en: '/', 'zh-Hans': '/zh', 'x-default': '/' });
    expect(zh.alternates?.languages).toEqual(en.alternates?.languages);
  });

  it('keeps shared form state out of the canonical but in the preview image', () => {
    const meta = buildPageMetadata('zh', { a: '25-32', jobs: '261313:3-5' });
    expect(meta.alternates?.canonical).toBe('/zh');
    const [image] = meta.openGraph?.images as { url: string }[];
    expect(image.url).toMatch(/^\/api\/og\?.*l=zh/);
  });

  it('ignores unrelated params', () => {
    const meta = buildPageMetadata('en', { utm_source: 'x' });
    const [image] = meta.openGraph?.images as { url: string }[];
    expect(image.url).toBe('/og-image.png');
  });
});

it('lists every page in both languages in the sitemap referenced by robots.txt', () => {
  expect(sitemap().map((e) => e.url)).toEqual([
    `${SITE_URL}/`,
    `${SITE_URL}/zh`,
    `${SITE_URL}/points-test-2027`,
    `${SITE_URL}/zh/points-test-2027`,
  ]);
  expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
});
