import {
  CalendarDays,
  CheckCircle2,
  FileText,
  LayoutGrid,
  Megaphone,
  Sparkles,
} from 'lucide-react';

interface SampleCampaign {
  id: string;
  name: string;
  channel: string;
  status: string;
}

interface SampleScheduledPost {
  id: string;
  slot: string;
  title: string;
  channel: string;
}

const SAMPLE_CAMPAIGNS: readonly SampleCampaign[] = [
  {
    id: 'sample-camp-1',
    name: 'Q3 Product Launch',
    channel: 'LinkedIn · Email',
    status: 'Active',
  },
  {
    id: 'sample-camp-2',
    name: 'Autumn Brand Story',
    channel: 'Instagram · Blog',
    status: 'Active',
  },
  {
    id: 'sample-camp-3',
    name: 'Customer Case Study Series',
    channel: 'Newsletter',
    status: 'Scheduled',
  },
];

const SAMPLE_SCHEDULED_POSTS: readonly SampleScheduledPost[] = [
  {
    id: 'sample-post-1',
    slot: 'Tue · 10:00 AM',
    title: 'Launch announcement thread',
    channel: 'LinkedIn',
  },
  {
    id: 'sample-post-2',
    slot: 'Thu · 02:30 PM',
    title: 'Seasonal collection digest',
    channel: 'Email',
  },
];

export default function DashboardPreview() {
  return (
    <section aria-labelledby="dashboard-preview-heading">
      <div className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-lavender-soft)]/50 p-1.5 sm:p-2">
        <div className="overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] shadow-[0_24px_60px_-28px_rgba(23,23,23,0.16)]">
          {/* Preview Window Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ms-border)] bg-[var(--ms-surface)] px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]">
                <LayoutGrid className="size-4" aria-hidden="true" />
              </span>
              <h2
                id="dashboard-preview-heading"
                className="truncate text-sm font-semibold text-[var(--ms-text)]"
              >
                Northwind Apparel · Workspace Preview
              </h2>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-md border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ms-text-secondary)]">
              Sample workspace data
            </span>
          </div>

          {/* Workspace Shell Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Compact Sidebar Rail matching authenticated workspace aesthetic */}
            <aside
              aria-label="Workspace preview navigation"
              className="hidden border-r border-neutral-800 bg-[#171717] p-4 text-neutral-300 lg:col-span-3 lg:flex lg:flex-col lg:justify-between"
            >
              <div className="space-y-4">
                <div className="rounded-lg border border-neutral-800 bg-neutral-900/80 px-3 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#C7A15A]">
                    Sample Brand Kit
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white">
                    Northwind Apparel
                  </p>
                </div>

                <ul className="space-y-1 text-xs font-medium">
                  <li className="flex items-center gap-2.5 rounded-lg border border-[#7655C9]/40 bg-[#7655C9]/20 px-3 py-2 text-[#E9E2FA]">
                    <LayoutGrid className="size-3.5 text-[#E9E2FA]" aria-hidden="true" />
                    <span>Overview</span>
                  </li>
                  <li className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-neutral-300">
                    <Sparkles className="size-3.5 text-[#C7A15A]" aria-hidden="true" />
                    <span>Creative Studio</span>
                  </li>
                  <li className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-neutral-300">
                    <Megaphone className="size-3.5" aria-hidden="true" />
                    <span>Campaigns</span>
                  </li>
                  <li className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-neutral-300">
                    <FileText className="size-3.5" aria-hidden="true" />
                    <span>Content Library</span>
                  </li>
                  <li className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-neutral-300">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    <span>Calendar</span>
                  </li>
                </ul>
              </div>

              <p className="border-t border-neutral-800 pt-3 text-[11px] leading-relaxed text-neutral-400">
                Illustrative dashboard preview showing sample campaign, asset, and
                calendar data.
              </p>
            </aside>

            {/* Main Workspace Canvas */}
            <div className="bg-[var(--ms-canvas)] p-4 sm:p-6 lg:col-span-9">
              {/* Summary Metrics */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ms-text-secondary)]">
                      Active campaigns
                    </span>
                    <Megaphone
                      className="size-4 text-[var(--ms-purple-text)]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="ms-tabular mt-2 font-display text-2xl font-bold text-[var(--ms-text)]">
                    3
                  </p>
                  <p className="mt-1 text-xs text-[var(--ms-text-secondary)]">
                    2 live · 1 scheduled (sample)
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ms-text-secondary)]">
                      Content assets
                    </span>
                    <FileText
                      className="size-4 text-[var(--ms-gold-text)]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="ms-tabular mt-2 font-display text-2xl font-bold text-[var(--ms-text)]">
                    18
                  </p>
                  <p className="mt-1 text-xs text-[var(--ms-text-secondary)]">
                    6 draft · 4 review · 8 published
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ms-text-secondary)]">
                      Upcoming posts
                    </span>
                    <CalendarDays
                      className="size-4 text-[var(--ms-success-text)]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="ms-tabular mt-2 font-display text-2xl font-bold text-[var(--ms-text)]">
                    5
                  </p>
                  <p className="mt-1 text-xs text-[var(--ms-text-secondary)]">
                    Next 7 days · sample queue
                  </p>
                </div>
              </div>

              {/* Detail Cards */}
              <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
                {/* Left: Campaigns + Scheduled Posts */}
                <div className="space-y-4 xl:col-span-7">
                  <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--ms-border)] pb-3">
                      <h3 className="text-sm font-semibold text-[var(--ms-text)]">
                        Sample active campaigns
                      </h3>
                      <span className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--ms-text-muted)]">
                        Demo list
                      </span>
                    </div>
                    <ul className="divide-y divide-[var(--ms-border)]">
                      {SAMPLE_CAMPAIGNS.map((campaign) => (
                        <li
                          key={campaign.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-left"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--ms-text)]">
                              {campaign.name}
                            </p>
                            <p className="text-xs text-[var(--ms-text-secondary)]">
                              {campaign.channel}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ms-success-text)]">
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            {campaign.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--ms-border)] pb-3">
                      <h3 className="text-sm font-semibold text-[var(--ms-text)]">
                        Upcoming scheduled posts
                      </h3>
                      <span className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--ms-text-muted)]">
                        Calendar sample
                      </span>
                    </div>
                    <ul className="divide-y divide-[var(--ms-border)]">
                      {SAMPLE_SCHEDULED_POSTS.map((post) => (
                        <li
                          key={post.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--ms-text)]">
                              {post.title}
                            </p>
                            <p className="font-mono text-xs text-[var(--ms-text-secondary)]">
                              {post.slot}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-[var(--ms-text-secondary)]">
                            {post.channel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Right: AI-Generated Content Preview */}
                <div className="flex flex-col justify-between rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4 sm:p-5 xl:col-span-5">
                  <div>
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--ms-border)] pb-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <Sparkles
                          className="size-4 shrink-0 text-[var(--ms-purple-text)]"
                          aria-hidden="true"
                        />
                        <h3 className="truncate text-sm font-semibold text-[var(--ms-text)]">
                          AI content preview
                        </h3>
                      </div>
                      <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-[var(--ms-text-muted)]">
                        Sample draft
                      </span>
                    </div>

                    <div className="mt-3 rounded-lg border border-[#7655C9]/20 bg-[var(--ms-lavender-soft)]/70 p-3">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ms-purple-text)]">
                        Brief prompt
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ms-text)]">
                        Write a clear product launch post for our breathable Merino
                        Travel Jacket targeting frequent flyers.
                      </p>
                    </div>

                    <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ms-text)]">
                      <p className="font-semibold">
                        Pack lighter for every autumn departure.
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--ms-text-secondary)]">
                        Our Merino Travel Jacket resists wrinkles in overhead bins,
                        adapts from cool airport terminals to mild city afternoons,
                        and layers cleanly over everyday essentials.
                      </p>
                      <p className="text-xs font-medium text-[var(--ms-success-text)]">
                        Brand voice matched · Ready for review
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--ms-border)] pt-3 text-xs text-[var(--ms-text-muted)]">
                    <span>Channel: LinkedIn · Email</span>
                    <span>Demo output</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
