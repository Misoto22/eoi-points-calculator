import {
  Award,
  BadgeCheck,
  Ban,
  BriefcaseBusiness,
  Cake,
  FileClock,
  FlaskConical,
  Globe,
  GraduationCap,
  Languages,
  MapPinned,
  School,
  UsersRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TimelineCause } from '@/lib/timeline';

/** One icon per scoring factor, so a factor looks the same in the form, the results and the tables */
export const FACTOR_ICONS = {
  age: Cake,
  english: Languages,
  education: GraduationCap,
  partnerStatus: UsersRound,
  stem: FlaskConical,
  ausStudy: School,
  regionalStudy: MapPinned,
  communityLanguage: BadgeCheck,
  work: BriefcaseBusiness,
  ausWork: BriefcaseBusiness,
  overseasWork: Globe,
  professionalYear: Award,
} satisfies Record<string, LucideIcon>;

export const EVENT_ICONS: Record<TimelineCause['kind'], LucideIcon> = {
  age: Cake,
  eligibilityEnd: Ban,
  ausWork: BriefcaseBusiness,
  overseasWork: Globe,
  englishExpiry: Languages,
  assessmentExpiry: FileClock,
  naatiExpiry: BadgeCheck,
};
