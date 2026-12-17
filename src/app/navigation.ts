import type { IconName } from '@/ui/Icon';

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  /** Module id that provides the page content (see core/modules.ts). */
  moduleId: string;
}

/** Bottom navigation (iPhone) and the primary sidebar section (desktop). */
export const PRIMARY_NAV: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: 'home', moduleId: 'dashboard' },
  { to: '/training', label: 'Training', icon: 'training', moduleId: 'training' },
  { to: '/coach', label: 'Coach', icon: 'coach', moduleId: 'coach' },
  { to: '/analyse', label: 'Analyse', icon: 'analysis', moduleId: 'performance' },
  { to: '/profil', label: 'Profil', icon: 'profile', moduleId: 'profile' },
];
