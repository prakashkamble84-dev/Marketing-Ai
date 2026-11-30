import { useState } from 'react';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEMO_TABS, DemoTabId } from '../../utils/interactiveDemoData';
import DemoAiStudio from './DemoAiStudio';
import DemoCalendar from './DemoCalendar';
import DemoCampaigns from './DemoCampaigns';
import DemoContentLibrary from './DemoContentLibrary';
import DemoTabs from './DemoTabs';

export default function InteractiveDemoSection() {
  const [activeTab, setActiveTab] = useState<DemoTabId>('ai-studio');

  return (
    <section
      id="demo"
      aria-labelledby="interactive-demo-heading"
      className="scroll-mt-20 border-t border-[var(--ms-border)] bg-[var(--ms-canvas)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
            EXPLORE THE PLATFORM
          </p>

          <h2
            id="interactive-demo-heading"
            className="mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-tight text-[var(--ms-text)]"
          >
            See your marketing workflow in action.
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[var(--ms-text-secondary)] sm:text-lg">
            Switch through the interactive modules below to preview how brand
            context, drafts, campaigns, and scheduling fit together.
          </p>
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] shadow-[0_24px_60px_-28px_rgba(23,23,23,0.14)] sm:mt-12">
          {/* Workspace Chrome Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ms-border)] bg-[var(--ms-surface)] px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]">
                <LayoutGrid className="size-4" aria-hidden="true" />
              </span>
              <span className="truncate text-sm font-semibold text-[var(--ms-text)]">
                Marketing Studio AI · Interactive Workspace Demo
              </span>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-md border border-[var(--ms-border)] bg-[var(--ms-canvas)] px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ms-text-secondary)]">
              Interactive sample preview
            </span>
          </div>

          <DemoTabs activeTab={activeTab} onSelectTab={setActiveTab} />

          {DEMO_TABS.map((tab) => {
            const isActive = tab.id === activeTab;

            return (
              <div
                key={tab.id}
                role="tabpanel"
                id={`demo-panel-${tab.id}`}
                aria-labelledby={`demo-tab-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                hidden={!isActive}
                className="bg-[var(--ms-canvas)] p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] sm:p-6 lg:p-8"
              >
                {tab.id === 'ai-studio' && <DemoAiStudio />}
                {tab.id === 'content-library' && <DemoContentLibrary />}
                {tab.id === 'campaigns' && <DemoCampaigns />}
                {tab.id === 'calendar' && <DemoCalendar />}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 text-center sm:mt-10 sm:flex-row">
          <p className="text-base font-medium text-[var(--ms-text)]">
            Ready to build your marketing workspace?
          </p>
          <Link
            to="/signup"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#7655C9] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6242B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
          >
            <span>Get Started</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
