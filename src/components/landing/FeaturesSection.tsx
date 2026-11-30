import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  FolderOpen,
  Megaphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { FeatureIconKey, PLATFORM_FEATURES } from '../../utils/featuresData';
import { prefersReducedMotionEnabled } from '../../utils/landingNavigation';

function renderFeatureIcon(icon: FeatureIconKey) {
  switch (icon) {
    case 'sparkles':
      return <Sparkles className="size-5" aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone className="size-5" aria-hidden="true" />;
    case 'chart-no-axes-combined':
      return <ChartNoAxesCombined className="size-5" aria-hidden="true" />;
    case 'folder-open':
      return <FolderOpen className="size-5" aria-hidden="true" />;
    case 'calendar-days':
      return <CalendarDays className="size-5" aria-hidden="true" />;
    case 'users':
      return <Users className="size-5" aria-hidden="true" />;
  }
}

export default function FeaturesSection() {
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

  return (
    <section
      ref={sectionRef}
      id="features"
      aria-labelledby="features-heading"
      className="scroll-mt-20 border-t border-[var(--ms-border)] bg-[var(--ms-canvas)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
            PLATFORM CAPABILITIES
          </p>

          <h2
            id="features-heading"
            className="mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-tight text-[var(--ms-text)]"
          >
            Everything your marketing team needs in one workspace.
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[var(--ms-text-secondary)] sm:text-lg">
            From AI-assisted content generation to campaign execution,
            scheduling, and analytics — every workflow stays connected.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feature, index) => {
            const delayClass = reducedMotion
              ? ''
              : index % 3 === 1
              ? 'delay-75'
              : index % 3 === 2
              ? 'delay-150'
              : '';

            return (
              <li
                key={feature.id}
                className={`flex ${
                  reducedMotion
                    ? ''
                    : `transition-[opacity,transform] duration-500 ease-out ${delayClass}`
                } ${
                  isVisible
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-3 opacity-0'
                }`}
              >
                <article className="flex w-full flex-col justify-between rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 transition-[border-color,box-shadow] duration-200 hover:border-[#7655C9]/45 hover:shadow-[0_14px_34px_-18px_rgba(23,23,23,0.14)] sm:p-7">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#7655C9]/20 bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]">
                        {renderFeatureIcon(feature.icon)}
                      </div>

                      <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ms-text-muted)]">
                        {feature.moduleLabel}
                      </span>
                    </div>

                    <h3 className="mt-6 font-display text-lg font-semibold tracking-tight text-[var(--ms-text)] sm:text-xl">
                      {feature.title}
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
                      {feature.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-2 border-t border-[var(--ms-border)] pt-4 text-xs font-medium text-[var(--ms-text)]">
                    <Check
                      className="size-4 shrink-0 text-[var(--ms-purple-text)]"
                      aria-hidden="true"
                    />
                    <span>{feature.highlight}</span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
