import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  prefersReducedMotionEnabled,
  scrollToLandingSection,
} from '../../utils/landingNavigation';

export default function FinalCTASection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [reducedMotion] = useState(() => prefersReducedMotionEnabled());
  const [isVisible, setIsVisible] = useState(
    () =>
      prefersReducedMotionEnabled() || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (isVisible) return;
    const node = sectionRef.current;
    if (!node) return;

    let observer: IntersectionObserver | null = null;

    const revealIfReached = () => {
      if (node.getBoundingClientRect().top <= window.innerHeight + 80) {
        setIsVisible(true);
        observer?.disconnect();
        window.removeEventListener('scroll', revealIfReached);
        window.removeEventListener('hashchange', revealIfReached);
        return true;
      }
      return false;
    };

    if (revealIfReached()) {
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some(
            (entry) =>
              entry.isIntersecting ||
              entry.boundingClientRect.top <= window.innerHeight + 80
          )
        ) {
          setIsVisible(true);
          observer?.disconnect();
          window.removeEventListener('scroll', revealIfReached);
          window.removeEventListener('hashchange', revealIfReached);
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' }
    );

    observer.observe(node);
    window.addEventListener('scroll', revealIfReached, { passive: true });
    window.addEventListener('hashchange', revealIfReached);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', revealIfReached);
      window.removeEventListener('hashchange', revealIfReached);
    };
  }, [isVisible]);

  const handleExploreDemoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const handled = scrollToLandingSection('demo');
    if (handled) {
      event.preventDefault();
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden border-t border-neutral-800 bg-[#171717] py-16 text-[#F8F7F4] sm:py-20 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(118,85,201,0.16),transparent_65%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`mx-auto max-w-[700px] text-center ${
            reducedMotion ? '' : 'transition-[opacity,transform] duration-500 ease-out'
          } ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}
        >
          <p className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#7655C9]/40 bg-[#7655C9]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E9E2FA]">
            <Sparkles className="size-3.5 text-[#C7A15A]" aria-hidden="true" />
            <span>READY TO GET STARTED?</span>
          </p>

          <h2
            id="final-cta-heading"
            className="mt-5 font-display text-[clamp(1.875rem,3.6vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-[#F8F7F4]"
          >
            Ready to transform your marketing?
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[#D6D3D1] sm:text-lg">
            Bring your brand, content, and campaigns together with AI-powered
            marketing. Build a smarter marketing workflow from one workspace.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link
              to="/signup"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#7655C9] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6242B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9E2FA] sm:w-auto"
            >
              <span>Get Started</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <a
              href="#demo"
              onClick={handleExploreDemoClick}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-white/25 bg-transparent px-6 py-3 text-sm font-semibold text-[#F8F7F4] transition-colors hover:border-[#E9E2FA]/50 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9E2FA] sm:w-auto"
            >
              Explore Demo
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
