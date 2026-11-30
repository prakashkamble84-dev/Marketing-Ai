import { CalendarDays, Clock } from 'lucide-react';
import {
  DEMO_CALENDAR_ACTIVITIES,
  DEMO_CALENDAR_GRID,
  DEMO_CALENDAR_MONTH_LABEL,
  DEMO_CALENDAR_WEEKDAYS,
} from '../../utils/interactiveDemoData';

export default function DemoCalendar() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-[var(--ms-purple-text)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--ms-text)]">
            {DEMO_CALENDAR_MONTH_LABEL} · Sample calendar
          </h3>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ms-text-muted)]">
          Sample schedule · 3 activities
        </span>
      </div>

      {/* Desktop & Tablet: Compact 7-column calendar layout */}
      <div className="hidden overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] md:block">
        <div className="grid grid-cols-7 border-b border-[var(--ms-border)] bg-[var(--ms-canvas)]">
          {DEMO_CALENDAR_WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-2.5 py-2 text-center font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ms-text-secondary)]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[var(--ms-border)]">
          {DEMO_CALENDAR_GRID.map((cell) => (
            <div
              key={cell.key}
              className={`min-h-[64px] min-w-0 p-1.5 ${
                cell.dayNumber === null ? 'bg-[var(--ms-canvas)]/60' : 'bg-[var(--ms-surface)]'
              }`}
            >
              {cell.dayNumber !== null && (
                <>
                  <span className="ms-tabular font-mono text-[11px] font-medium text-[var(--ms-text-secondary)]">
                    {cell.dayNumber}
                  </span>

                  {cell.activity && (
                    <div className="mt-1 min-w-0 overflow-hidden rounded-md border border-[#7655C9]/25 bg-[var(--ms-lavender-soft)] px-1.5 py-1">
                      <p className="break-words text-[11px] font-semibold leading-tight text-[var(--ms-text)]">
                        {cell.activity.title}
                      </p>
                      <p className="mt-0.5 break-words font-mono text-[10px] text-[var(--ms-purple-text)]">
                        {cell.activity.channel} · {cell.activity.timeLabel}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile: Clean readable chronological agenda list */}
      <div className="space-y-3 md:hidden">
        {DEMO_CALENDAR_ACTIVITIES.map((activity) => (
          <article
            key={activity.id}
            className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--ms-purple-text)]">
              <span className="font-mono font-semibold">
                {activity.dateLabel} (Sample)
              </span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="size-3" aria-hidden="true" />
                {activity.timeLabel}
              </span>
            </div>
            <h4 className="mt-1.5 text-sm font-semibold text-[var(--ms-text)]">
              {activity.title}
            </h4>
            <p className="mt-1 text-xs text-[var(--ms-text-secondary)]">
              Channel: {activity.channel}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
