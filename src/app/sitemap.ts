import type { MetadataRoute } from 'next';
import { LANGUAGE_ALTERNATES, LANG_PATHS, SITE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => new URL(path, SITE_URL).toString();
  const languages = Object.fromEntries(
    Object.entries(LANGUAGE_ALTERNATES).map(([lang, path]) => [lang, absolute(path)]),
  );
  return Object.values(LANG_PATHS).map((path) => ({ url: absolute(path), alternates: { languages } }));
}
