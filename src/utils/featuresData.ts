export type FeatureIconKey =
  | 'sparkles'
  | 'megaphone'
  | 'chart-no-axes-combined'
  | 'folder-open'
  | 'calendar-days'
  | 'users';

export interface PlatformFeature {
  id: string;
  moduleLabel: string;
  title: string;
  description: string;
  highlight: string;
  icon: FeatureIconKey;
}

export const PLATFORM_FEATURES: readonly PlatformFeature[] = [
  {
    id: 'ai-content-generation',
    moduleLabel: 'AI Studio',
    title: 'AI-Assisted Content Generation',
    description:
      'Draft social posts, campaign concepts, and marketing copy shaped by your saved brand voice, target audience, and campaign goals.',
    highlight: 'Brand-aware drafts in seconds',
    icon: 'sparkles',
  },
  {
    id: 'campaign-management',
    moduleLabel: 'Campaigns',
    title: 'Campaign Management',
    description:
      'Plan multi-channel initiatives with clear objectives, timelines, budgets, and status tracking from planning through completion.',
    highlight: 'Multi-channel planning & tracking',
    icon: 'megaphone',
  },
  {
    id: 'advanced-analytics',
    moduleLabel: 'Analytics',
    title: 'Advanced Analytics',
    description:
      'Monitor audience reach, engagement trends, and campaign momentum across channels from clear workspace reporting views.',
    highlight: 'Actionable performance visibility',
    icon: 'chart-no-axes-combined',
  },
  {
    id: 'content-library',
    moduleLabel: 'Assets & Library',
    title: 'Centralized Content Library',
    description:
      'Store copy and creative assets in one searchable workspace with Draft, Review, Ready, and Published approval stages.',
    highlight: 'Structured asset organization',
    icon: 'folder-open',
  },
  {
    id: 'marketing-calendar',
    moduleLabel: 'Content Calendar',
    title: 'Marketing Calendar',
    description:
      'Schedule posts and campaign milestones across month, week, and agenda views linked directly to campaigns and assets.',
    highlight: 'Month, week, and agenda views',
    icon: 'calendar-days',
  },
  {
    id: 'brand-team-workspace',
    moduleLabel: 'Brand Kit & Team',
    title: 'Brand Kit & Role-Based Access',
    description:
      'Keep brand identity consistent and collaborate across Owners, Admins, Editors, and Viewers inside isolated workspaces.',
    highlight: 'Consistent voice & secure roles',
    icon: 'users',
  },
];
