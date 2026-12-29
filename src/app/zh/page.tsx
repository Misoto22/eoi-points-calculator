import type { Metadata } from 'next';
import HomeClient from '../HomeClient';
import SeoContent from '@/components/SeoContent';
import { HEADINGS, buildPageMetadata } from '@/lib/seo';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  return buildPageMetadata('zh', await searchParams);
}

export default function ZhPage() {
  return (
    <HomeClient heading={HEADINGS.zh}>
      <SeoContent lang="zh" />
    </HomeClient>
  );
}
