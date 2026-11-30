import { useEffect, useRef, useState } from 'react';
import { ChartNoAxesCombined, Check, Palette, Sparkles } from 'lucide-react';
import {
  HOW_IT_WORKS_STEPS,
  HowItWorksIconKey,
} from '../../utils/howItWorksSteps';
import { prefersReducedMotionEnabled } from '../../utils/landingNavigation';

function renderStepIcon(icon: HowItWorksIconKey) {
  switch (icon) {
    case 'palette':
      return <Palette className="size-5" aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className="size-5" aria-hidden="true" />;
    case 'chart-no-axes-combined':
      return <ChartNoAxesCombined className="size-5" aria-hidden="true" />;
  }
}

export default function HowItWorksSection() {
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
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 border-t border-[var(--ms-border)] bg-[var(--ms-surface)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
            HOW IT WORKS
          </p>

          <h2
            id="how-it-works-heading"
            className="mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-tight text-[var(--ms-text)]"
          >
            From brand setup to marketing growth.
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[var(--ms-text-secondary)] sm:text-lg">
            Three structured steps to bring your brand context, AI drafting, and
            campaign workflow together.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const isLastStep = index === HOW_IT_WORKS_STEPS.length - 1;

            const delayClass = reducedMotion
              ? ''
              : index === 1
              ? 'delay-75'
              : index === 2
              ? 'delay-150'
              : '';

            return (
              <li
                key={step.stepNumber}
                className={`relative flex ${
                  reducedMotion
                    ? ''
                    : `transition-[opacity,transform] duration-500 ease-out ${delayClass}`
                } ${
                  isVisible
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-3 opacity-0'
                } ${isLastStep ? 'md:col-span-2 lg:col-span-1' : ''}`}
              >
                {!isLastStep && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-11 -right-6 hidden h-px w-6 bg-[#7655C9]/30 lg:block"
                  />
                )}

                <article className="flex w-full flex-col rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-6 transition-[border-color,box-shadow] duration-200 hover:border-[#7655C9]/45 hover:shadow-[0_14px_34px_-18px_rgba(23,23,23,0.14)] sm:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#7655C9]/20 bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]">
                      {renderStepIcon(step.icon)}
                    </div>

                    <span className="ms-tabular font-mono text-xs font-semibold tracking-[0.16em] text-[var(--ms-gold-text)]">
                      <span className="sr-only">Step </span>
                      {step.stepNumber}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-xl font-semibold tracking-tight text-[var(--ms-text)]">
                    {step.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
                    {step.description}
                  </p>

                  <ul
                    className={`mt-6 border-t border-[var(--ms-border)] pt-2 ${
                      isLastStep
                        ? 'divide-y divide-[var(--ms-border)] md:grid md:grid-cols-3 md:gap-4 md:divide-y-0 md:pt-4 lg:block lg:divide-y lg:pt-2'
                        : 'divide-y divide-[var(--ms-border)]'
                    }`}
                  >
                    {step.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 py-2.5 text-sm leading-snug text-[var(--ms-text)]"
                      >
                        <Check
                          className="mt-0.5 size-4 shrink-0 text-[var(--ms-purple-text)]"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
