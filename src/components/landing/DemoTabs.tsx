import { useRef } from 'react';
import { CalendarDays, FileText, Megaphone, Sparkles } from 'lucide-react';
import {
  DEMO_TABS,
  DemoTabId,
  resolveNextDemoTab,
} from '../../utils/interactiveDemoData';

interface DemoTabsProps {
  activeTab: DemoTabId;
  onSelectTab: (tabId: DemoTabId) => void;
}

function renderTabIcon(tabId: DemoTabId, isActive: boolean) {
  const iconClass = `size-4 shrink-0 ${
    isActive ? 'text-[#C7A15A]' : 'text-[var(--ms-gold-text)]'
  }`;

  switch (tabId) {
    case 'ai-studio':
      return <Sparkles className={iconClass} aria-hidden="true" />;
    case 'content-library':
      return <FileText className={iconClass} aria-hidden="true" />;
    case 'campaigns':
      return <Megaphone className={iconClass} aria-hidden="true" />;
    case 'calendar':
      return <CalendarDays className={iconClass} aria-hidden="true" />;
  }
}

export default function DemoTabs({ activeTab, onSelectTab }: DemoTabsProps) {
  const tabButtonRefs = useRef<Partial<Record<DemoTabId, HTMLButtonElement | null>>>({});

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentTab: DemoTabId
  ) => {
    const nextTab = resolveNextDemoTab(currentTab, event.key);
    if (!nextTab) return;

    event.preventDefault();
    onSelectTab(nextTab);
    tabButtonRefs.current[nextTab]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Interactive product demo views"
      className="flex flex-wrap gap-2 border-b border-[var(--ms-border)] bg-[var(--ms-surface)] p-3 sm:grid sm:grid-cols-2 sm:p-4 lg:grid-cols-4"
    >
      {DEMO_TABS.map((tab) => {
        const isActive = tab.id === activeTab;

        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabButtonRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            id={`demo-tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`demo-panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelectTab(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, tab.id)}
            className={`relative flex min-h-[44px] grow items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] sm:grow-0 sm:justify-start sm:px-3.5 sm:text-sm ${
              isActive
                ? 'border-[#171717] bg-[#171717] text-white shadow-sm'
                : 'border-[var(--ms-border)] bg-[var(--ms-canvas)]/70 text-[var(--ms-text-secondary)] hover:border-[var(--ms-border-strong)] hover:bg-[var(--ms-canvas)] hover:text-[var(--ms-text)]'
            }`}
          >
            {renderTabIcon(tab.id, isActive)}
            <span>{tab.label}</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute right-3 bottom-0 left-3 h-0.5 rounded-full bg-[#C7A15A]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
