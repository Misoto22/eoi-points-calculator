import PointsTestGuide from '@/components/PointsTestGuide';
import { buildGuideMetadata } from '@/lib/seo';

export const metadata = buildGuideMetadata('zh');

export default function Page() {
  return <PointsTestGuide lang="zh" />;
}
