import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToLandingSection } from '../../utils/landingNavigation';
import FeaturesSection from './FeaturesSection';
import FinalCTASection from './FinalCTASection';
import HowItWorksSection from './HowItWorksSection';
import InteractiveDemoSection from './InteractiveDemoSection';
import LandingFooter from './LandingFooter';
import LandingHeader from './LandingHeader';
import LandingHero from './LandingHero';

export default function PublicLandingPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    scrollToLandingSection(hash);
  }, [hash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#171717]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-[#171717] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:outline-none"
      >
        Skip to main content
      </a>

      <LandingHeader />

      <main id="main-content" className="flex-1">
        <LandingHero />
        <HowItWorksSection />
        <InteractiveDemoSection />
        <FeaturesSection />
        <FinalCTASection />
      </main>

      <LandingFooter />
    </div>
  );
}
