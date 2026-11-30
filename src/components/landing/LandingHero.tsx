import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { scrollToLandingSection } from '../../utils/landingNavigation';
import DashboardPreview from './DashboardPreview';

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
      className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center justify-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#8B6B2B]">
          <Sparkles className="size-3.5 text-[#C7A15A]" aria-hidden="true" />
          <span>AI-Powered Marketing Workspace</span>
        </p>

        <h1
          id="landing-hero-heading"
          className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#171717]"
        >
          Your marketing. Smarter. Faster.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#525252] sm:text-lg">
          Create content, manage campaigns, and grow your brand with AI — all
          from one intelligent marketing workspace.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link
            to="/signup"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2E2E2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] sm:w-auto"
          >
            <span>Get Started</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>

          <a
            href="#demo"
            onClick={handleExploreDemoClick}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#D6D3D1] bg-white px-6 py-3 text-sm font-semibold text-[#171717] transition-colors hover:border-[#171717]/40 hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] sm:w-auto"
          >
            Explore Demo
          </a>
        </div>
      </div>

      <div className="mt-12 sm:mt-16">
        <DashboardPreview />
      </div>
    </section>
  );
}
