import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  LANDING_NAV_ITEMS,
  scrollToLandingSection,
} from '../../utils/landingNavigation';
import { LEGAL_FOOTER_LINKS } from '../../utils/legalDocuments';

const FOOTER_ACCOUNT_LINKS = [
  { label: 'Sign In', to: '/login' },
  { label: 'Get Started', to: '/signup' },
] as const;

export default function LandingFooter() {
  const currentYear = new Date().getFullYear();

  const handleAnchorClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    const handled = scrollToLandingSection(sectionId);
    if (handled) {
      event.preventDefault();
    }
  };

  return (
    <footer className="border-t border-white/12 bg-[#171717] text-[#F8F7F4]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* A. Brand Column */}
          <div className="space-y-4 lg:col-span-5">
            <Link
              to="/"
              aria-label="Marketing Studio AI home"
              className="inline-flex items-center gap-2.5 rounded-md font-display text-base font-bold tracking-tight text-[#F8F7F4] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A15A] motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-lg border border-[#C7A15A]/40 bg-neutral-900 text-[#C7A15A]"
              >
                <Sparkles className="size-4" />
              </span>
              <span>Marketing Studio AI</span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-[#A3A3A3]">
              Your AI-powered marketing workspace. Create content, manage
              campaigns, and grow your brand from one place.
            </p>
          </div>

          {/* B. Product Navigation */}
          <nav
            aria-label="Product navigation"
            className="space-y-3.5 lg:col-span-2"
          >
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#C7A15A]">
              PRODUCT
            </h2>
            <ul className="space-y-2.5">
              {LANDING_NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/${item.href}`}
                    onClick={(event) => handleAnchorClick(event, item.id)}
                    className="inline-flex rounded-sm py-0.5 text-sm text-[#D4D4D4] transition-colors hover:text-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A15A] motion-reduce:transition-none"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* C. Account Navigation */}
          <nav
            aria-label="Account navigation"
            className="space-y-3.5 lg:col-span-2"
          >
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#C7A15A]">
              ACCOUNT
            </h2>
            <ul className="space-y-2.5">
              {FOOTER_ACCOUNT_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex rounded-sm py-0.5 text-sm text-[#D4D4D4] transition-colors hover:text-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A15A] motion-reduce:transition-none"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* D. Legal Navigation */}
          <nav
            aria-label="Legal navigation"
            className="space-y-3.5 lg:col-span-3"
          >
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#C7A15A]">
              LEGAL
            </h2>
            <ul className="space-y-2.5">
              {LEGAL_FOOTER_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex rounded-sm py-0.5 text-sm text-[#D4D4D4] transition-colors hover:text-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A15A] motion-reduce:transition-none"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      {/* Bottom Copyright Row */}
      <div className="border-t border-white/12">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-[#A3A3A3] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>&copy; {currentYear} Marketing Studio AI. All rights reserved.</p>
          <p>Sample preview data shown on this page is illustrative.</p>
        </div>
      </div>
    </footer>
  );
}
