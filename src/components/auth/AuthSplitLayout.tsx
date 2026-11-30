import { ReactNode } from 'react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AuthSplitLayoutProps {
  badgeLabel: string;
  panelTitle: string;
  panelDescription: string;
  panelHighlights: readonly string[];
  children: ReactNode;
}

export default function AuthSplitLayout({
  badgeLabel,
  panelTitle,
  panelDescription,
  panelHighlights,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--ms-canvas)] text-[var(--ms-text)] lg:grid-cols-12">
      {/* Desktop Left Brand Storytelling Panel */}
      <aside
        aria-label="Marketing Studio AI workspace overview"
        className="hidden flex-col justify-between border-r border-neutral-800 bg-[#171717] px-10 py-10 text-[#F8F7F4] lg:col-span-5 lg:flex xl:px-14 xl:py-12"
      >
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-lg py-1 text-[#F8F7F4] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E9E2FA]"
          >
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-lg bg-[#7655C9] text-white"
            >
              <Sparkles className="size-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              Marketing Studio AI
            </span>
          </Link>

          <div className="mt-14 max-w-md space-y-5">
            <p className="inline-flex items-center gap-2 rounded-md border border-[#7655C9]/40 bg-[#7655C9]/15 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E9E2FA]">
              <span>{badgeLabel}</span>
            </p>

            <h2 className="font-display text-3xl font-bold leading-[1.15] tracking-tight text-[#F8F7F4]">
              {panelTitle}
            </h2>

            <p className="text-sm leading-relaxed text-[#D4D4D4]">
              {panelDescription}
            </p>

            <ul className="space-y-3 border-t border-white/12 pt-6">
              {panelHighlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-snug text-[#F8F7F4]"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-[#7655C9]/25 text-[#E9E2FA]">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6 text-xs text-[#A3A3A3]">
          <span>One workspace for brand, AI copy &amp; campaigns</span>
          <div className="flex items-center gap-4">
            <Link
              to="/privacy"
              className="transition-colors hover:text-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9E2FA]"
            >
              Privacy
            </Link>
            <Link
              to="/terms"
              className="transition-colors hover:text-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9E2FA]"
            >
              Terms
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Column (Full-width single column on mobile/tablet) */}
      <div className="flex flex-col justify-between px-4 py-6 sm:px-6 sm:py-8 lg:col-span-7 lg:px-12 lg:py-10">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg py-1 font-display text-sm font-bold tracking-tight text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] lg:hidden"
          >
            <span
              aria-hidden="true"
              className="flex size-7 items-center justify-center rounded-lg bg-[#171717] text-[#C7A15A]"
            >
              <Sparkles className="size-3.5" />
            </span>
            <span className="whitespace-nowrap">Marketing Studio AI</span>
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ms-text-secondary)] transition-colors hover:bg-[var(--ms-surface-subtle)] hover:text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] lg:ml-0"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to homepage</span>
          </Link>
        </div>

        <main className="mx-auto my-auto w-full max-w-md py-6 sm:py-8">
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-3 border-t border-[var(--ms-border)] pt-4 text-xs text-[var(--ms-text-muted)]">
          <span>Marketing Studio AI</span>
          <div className="flex items-center gap-4">
            <Link
              to="/privacy"
              className="transition-colors hover:text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms"
              className="transition-colors hover:text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              Terms of Service
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
