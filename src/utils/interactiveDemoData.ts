export type DemoTabId =
  | 'ai-studio'
  | 'content-library'
  | 'campaigns'
  | 'calendar';

export interface DemoTabItem {
  id: DemoTabId;
  label: string;
  subtitle: string;
}

export const DEMO_TABS: readonly DemoTabItem[] = [
  {
    id: 'ai-studio',
    label: 'AI Studio',
    subtitle: 'Sample AI copywriting',
  },
  {
    id: 'content-library',
    label: 'Content Library',
    subtitle: 'Sample asset hub',
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    subtitle: 'Sample campaign tracker',
  },
  {
    id: 'calendar',
    label: 'Marketing Calendar',
    subtitle: 'Sample schedule view',
  },
];

export function resolveNextDemoTab(
  currentTab: DemoTabId,
  key: string
): DemoTabId | null {
  const index = DEMO_TABS.findIndex((tab) => tab.id === currentTab);
  if (index === -1) return null;

  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return DEMO_TABS[(index + 1) % DEMO_TABS.length].id;
    case 'ArrowLeft':
    case 'ArrowUp':
      return DEMO_TABS[(index - 1 + DEMO_TABS.length) % DEMO_TABS.length].id;
    case 'Home':
      return DEMO_TABS[0].id;
    case 'End':
      return DEMO_TABS[DEMO_TABS.length - 1].id;
    default:
      return null;
  }
}

export const DEMO_AI_STUDIO_SAMPLE = {
  sampleBadge: 'SAMPLE AI-GENERATED CONTENT',
  contentType: 'Social Media Post',
  platform: 'Instagram',
  brandVoice: 'Thoughtful & Modern',
  prompt:
    'Create an engaging social post introducing our new sustainable product collection.',
  headline: 'Meet the Future of Sustainable Living.',
  caption:
    'Small choices can create meaningful change. Discover our thoughtfully designed collection, made for a more sustainable tomorrow.',
  hashtags: ['#SustainableLiving', '#ConsciousChoices', '#BetterTomorrow'],
} as const;

export type DemoAssetStatus = 'Published' | 'Draft' | 'Scheduled';

export interface DemoContentLibraryItem {
  id: string;
  title: string;
  type: string;
  status: DemoAssetStatus;
  updatedAt: string;
}

export const DEMO_CONTENT_LIBRARY_ITEMS: readonly DemoContentLibraryItem[] = [
  {
    id: 'demo-asset-1',
    title: 'Instagram launch post',
    type: 'Social Post',
    status: 'Published',
    updatedAt: 'Sample · May 14',
  },
  {
    id: 'demo-asset-2',
    title: 'Product announcement',
    type: 'Editorial Article',
    status: 'Draft',
    updatedAt: 'Sample · May 16',
  },
  {
    id: 'demo-asset-3',
    title: 'Brand awareness carousel',
    type: 'Social Carousel',
    status: 'Scheduled',
    updatedAt: 'Sample · May 18',
  },
  {
    id: 'demo-asset-4',
    title: 'Newsletter campaign',
    type: 'Email Digest',
    status: 'Draft',
    updatedAt: 'Sample · May 20',
  },
];

export interface DemoCampaignItem {
  id: string;
  name: string;
  channel: string;
  status: 'Active' | 'Planning';
  progress: number;
  progressWidthClass: string;
  sampleNote: string;
}

export const DEMO_CAMPAIGNS: readonly DemoCampaignItem[] = [
  {
    id: 'demo-campaign-a',
    name: 'Sustainable Launch Campaign',
    channel: 'Instagram and Email',
    status: 'Active',
    progress: 68,
    progressWidthClass: 'w-[68%]',
    sampleNote: 'Sample rollout progress · 17 of 25 sample deliverables ready',
  },
  {
    id: 'demo-campaign-b',
    name: 'Brand Awareness Campaign',
    channel: 'Social Media',
    status: 'Planning',
    progress: 32,
    progressWidthClass: 'w-[32%]',
    sampleNote: 'Sample rollout progress · 8 of 25 sample deliverables ready',
  },
];

export interface DemoCalendarActivity {
  id: string;
  dayOfMonth: number;
  dateLabel: string;
  timeLabel: string;
  title: string;
  channel: string;
}

export const DEMO_CALENDAR_ACTIVITIES: readonly DemoCalendarActivity[] = [
  {
    id: 'demo-cal-1',
    dayOfMonth: 8,
    dateLabel: 'Thu, May 8',
    timeLabel: '10:00 AM',
    title: 'Product launch announcement',
    channel: 'Social Post',
  },
  {
    id: 'demo-cal-2',
    dayOfMonth: 15,
    dateLabel: 'Thu, May 15',
    timeLabel: '01:30 PM',
    title: 'Social media carousel',
    channel: 'Instagram',
  },
  {
    id: 'demo-cal-3',
    dayOfMonth: 22,
    dateLabel: 'Thu, May 22',
    timeLabel: '09:00 AM',
    title: 'Newsletter release',
    channel: 'Email',
  },
];

export interface DemoCalendarCell {
  key: string;
  dayNumber: number | null;
  activity: DemoCalendarActivity | null;
}

export const DEMO_CALENDAR_MONTH_LABEL = 'May 2025';
export const DEMO_CALENDAR_WEEKDAYS = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
] as const;

// May 2025 begins on Thursday (index 4) and has 31 days -> 35 cells (5 rows x 7 columns)
export const DEMO_CALENDAR_GRID: readonly DemoCalendarCell[] = Array.from(
  { length: 35 },
  (_, index) => {
    const dayNumber = index >= 4 && index < 35 ? index - 3 : null;
    const activity =
      dayNumber !== null
        ? DEMO_CALENDAR_ACTIVITIES.find((item) => item.dayOfMonth === dayNumber) ??
          null
        : null;

    return {
      key: `may-2025-cell-${index}`,
      dayNumber,
      activity,
    };
  }
);
