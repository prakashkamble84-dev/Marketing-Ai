import { useEffect, useRef, useState } from 'react';
import { Menu, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LANDING_NAV_ITEMS, scrollToLandingSection } from '../../utils/landingNavigation';

export default function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleAnchorClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    const handled = scrollToLandingSection(sectionId);
    if (handled) {
      event.preventDefault();
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E5E4] bg-[#F8F7F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="Marketing Studio AI home"
          className="inline-flex shrink-0 items-center gap-2.5 rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171717]"
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-lg bg-[#171717] text-[#C7A15A]"
          >
            <Sparkles className="size-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap text-[#171717] sm:text-lg">
            Marketing Studio AI
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {LANDING_NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              to={`/${item.href}`}
              onClick={(event) => handleAnchorClick(event, item.id)}
              className="shrink-0 whitespace-nowrap rounded-md px-1 py-1 text-sm font-medium text-[#525252] transition-colors hover:text-[#171717] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171717]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/login"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#171717]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
          >
            Sign In
          </Link>
          <Link
            to="/signup"
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2E2E2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
          >
            Get Started
          </Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-landing-navigation"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#E7E5E4] bg-white text-[#171717] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] md:hidden"
        >
          {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <div
        id="mobile-landing-navigation"
        hidden={!mobileMenuOpen}
        className="border-t border-[#E7E5E4] bg-white px-4 py-4 md:hidden"
      >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {LANDING_NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                to={`/${item.href}`}
                onClick={(event) => handleAnchorClick(event, item.id)}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E7E5E4] pt-4">
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#E7E5E4] bg-white px-4 py-2.5 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#171717] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2E2E2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
            >
              Get Started
            </Link>
          </div>
        </div>
    </header>
  );
}
