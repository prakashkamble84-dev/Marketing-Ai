import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { scrollToLandingSection } from '../../utils/landingNavigation';

export default function AnnouncementBanner() {
  const handleDemoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const handled = scrollToLandingSection('demo');
    if (handled) {
      event.preventDefault();
    }
  };

  return (
    <div className="border-b border-white/10 bg-[#171717] text-[#F8F7F4]">
      <div className="mx-auto flex min-h-[40px] max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-xs sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#E9E2FA]">
          <Sparkles className="size-3.5 shrink-0 text-[#C7A15A]" aria-hidden="true" />
          <span>Brand Kit, AI Studio, Campaigns &amp; Calendar in one workspace</span>
        </span>
        <span aria-hidden="true" className="hidden text-white/30 sm:inline">
          ·
        </span>
        <Link
          to="/#demo"
          onClick={handleDemoClick}
          className="inline-flex shrink-0 items-center gap-1 font-semibold whitespace-nowrap text-[#C7A15A] underline-offset-4 transition-colors hover:text-[#E2BE78] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9E2FA]"
        >
          <span>Preview interactive demo</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
