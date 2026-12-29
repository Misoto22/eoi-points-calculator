import type { MetadataRoute } from 'next';
import { GUIDE_PATHS, GUIDE_UPDATED, LANG_PATHS, SITE_URL, languageAlternates } from '@/lib/seo';
import type { SiteLang } from '@/lib/seo';

const absolute = (path: string) => new URL(path, SITE_URL).toString();

function entries(paths: Record<SiteLang, string>, lastModified?: string): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(paths)).map(([lang, path]) => [lang, absolute(path)]),
  );
  return Object.values(paths).map((path) => ({
    url: absolute(path),
    ...(lastModified && { lastModified }),
    alternates: { languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [...entries(LANG_PATHS), ...entries(GUIDE_PATHS, GUIDE_UPDATED)];
}
