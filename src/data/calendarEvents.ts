import { addDays, format } from 'date-fns';
import { CalendarEvent } from '../types/calendarEvent';

export const getDemoEvents = (): CalendarEvent[] => {
  const today = new Date();
  return [
    {
      id: 'demo-ev-1',
      workspaceId: null,
      createdBy: null,
      title: 'Summer Skincare Launch',
      description: 'Hero carousel announcement for organic SPF moisturizer.',
      date: format(today, 'yyyy-MM-dd'),
      time: '09:30',
      channel: 'Instagram',
      status: 'Scheduled',
      type: 'Social Post',
      campaignId: 'demo-camp-1',
      contentAssetId: 'demo-1',
      isDemo: true,
    },
    {
      id: 'demo-ev-2',
      workspaceId: null,
      createdBy: null,
      title: 'Educational Tip #5',
      description: '15-second behind-the-scenes formulation clip.',
      date: format(addDays(today, 2), 'yyyy-MM-dd'),
      time: '14:00',
      channel: 'TikTok',
      status: 'Draft',
      type: 'Video',
      campaignId: 'demo-camp-3',
      contentAssetId: 'demo-5',
      isDemo: true,
    },
    {
      id: 'demo-ev-3',
      workspaceId: null,
      createdBy: null,
      title: 'Tech Launch Webinar',
      description: 'Product milestone announcement on homepage.',
      date: format(addDays(today, 5), 'yyyy-MM-dd'),
      time: '',
      channel: 'Website',
      status: 'Scheduled',
      type: 'Campaign Milestone',
      campaignId: 'demo-camp-2',
      contentAssetId: 'demo-2',
      isDemo: true,
    },
  ];
};
