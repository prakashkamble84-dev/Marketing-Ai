export type HowItWorksIconKey =
  | 'palette'
  | 'sparkles'
  | 'chart-no-axes-combined';

export interface HowItWorksStep {
  stepNumber: string;
  title: string;
  description: string;
  points: readonly [string, string, string];
  icon: HowItWorksIconKey;
}

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    stepNumber: '01',
    title: 'Set Your Brand',
    description:
      'Bring your brand identity into one place. Define your business, target audience, brand voice, and marketing goals to give AI the context it needs.',
    points: [
      'Brand identity and visual guidelines.',
      'Target audience and positioning.',
      'Brand voice and marketing objectives.',
    ],
    icon: 'palette',
  },
  {
    stepNumber: '02',
    title: 'Create with AI',
    description:
      'Turn your ideas into marketing content. Generate social media posts, campaign concepts, creative assets, and marketing copy with AI assistance.',
    points: [
      'AI-generated social content.',
      'Campaign concepts and messaging.',
      'Creative marketing assets.',
    ],
    icon: 'sparkles',
  },
  {
    stepNumber: '03',
    title: 'Manage & Grow',
    description:
      'Bring your marketing workflow together. Organize content, coordinate campaigns, schedule activities, and understand performance from one workspace.',
    points: [
      'Centralized content library.',
      'Campaign and calendar management.',
      'Marketing performance insights.',
    ],
    icon: 'chart-no-axes-combined',
  },
];
