import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { scrollToLandingSection } from '../../utils/landingNavigation';
import DashboardPreview from './DashboardPreview';

const HERO_WORKFLOW_HIGHLIGHTS = [
  'Brand-aware AI drafting',
  'Connected campaign & calendar planning',
  'Role-based workspace collaboration',
] as const;

export default function LandingHero() {
  const handleExploreDemoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const handled = scrollToLandingSection('demo');
    if (handled) {
      event.preventDefault();
    }
  };

  return (
    <section
      aria-labelledby="landing-hero-heading"
      className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top,rgba(118,85,201,0.09),transparent_62%)]"
    >
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#7655C9]/20 bg-[var(--ms-lavender-soft)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
            <Sparkles className="size-3.5 text-[#7655C9]" aria-hidden="true" />
            <span>AI-Powered Marketing Workspace</span>
          </div>

          <h1
            id="landing-hero-heading"
            className="ms-heading-hero mt-5 text-[var(--ms-text)]"
          >
            Your marketing. Smarter. Faster.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--ms-text-secondary)] sm:text-lg">
            Create brand-consistent content, coordinate multi-channel campaigns,
            and manage your marketing calendar from one structured workspace.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              to="/signup"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#7655C9] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#6242B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] sm:w-auto"
            >
              <span>Get Started</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <a
              href="#demo"
              onClick={handleExploreDemoClick}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-6 py-3 text-sm font-semibold text-[var(--ms-text)] transition-colors hover:border-[#7655C9]/40 hover:bg-[var(--ms-lavender-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] sm:w-auto"
            >
              Explore Demo
            </a>
          </div>

          <ul
            aria-label="Core workspace capabilities"
            className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--ms-text-secondary)] sm:text-sm"
          >
            {HERO_WORKFLOW_HIGHLIGHTS.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check
                  className="size-3.5 shrink-0 text-[var(--ms-purple-text)]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 sm:mt-16">
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
