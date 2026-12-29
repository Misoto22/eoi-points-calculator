import PointsTestGuide from '@/components/PointsTestGuide';
import { buildGuideMetadata } from '@/lib/seo';

export const metadata = buildGuideMetadata('en');

export default function Page() {
  return <PointsTestGuide lang="en" />;
}
