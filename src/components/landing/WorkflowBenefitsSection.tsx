import {
  ArrowRight,
  CalendarCheck2,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { scrollToLandingSection } from '../../utils/landingNavigation';

interface WorkflowPillar {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: typeof Sparkles;
}

const WORKFLOW_PILLARS: readonly WorkflowPillar[] = [
  {
    id: 'brand-context',
    eyebrow: 'BRAND CONTEXT',
    title: 'One Brand Kit behind every AI draft',
    description:
      'Store your voice, target audience, and goals once so Creative Studio prompts start with your brand context instead of blank instructions.',
    icon: Sparkles,
  },
  {
    id: 'brief-to-calendar',
    eyebrow: 'CONNECTED WORKFLOW',
    title: 'Move seamlessly from draft to calendar',
    description:
      'Refine copy in your Content Library through Draft, Review, and Published stages, then coordinate launches across Campaigns and the Marketing Calendar.',
    icon: CalendarCheck2,
  },
  {
    id: 'workspace-roles',
    eyebrow: 'TEAM COLLABORATION',
    title: 'Isolated workspaces with clear roles',
    description:
      'Collaborate across Owner, Admin, Editor, and Viewer permissions inside dedicated workspaces built to keep brand assets organized.',
    icon: ShieldCheck,
  },
];

export default function WorkflowBenefitsSection() {
  const handleHowItWorksClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const handled = scrollToLandingSection('how-it-works');
    if (handled) {
      event.preventDefault();
    }
  };

  return (
    <section
      aria-labelledby="workflow-benefits-heading"
      className="border-t border-[var(--ms-border)] bg-[var(--ms-surface)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Editorial Summary Column */}
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
              WHY MARKETING STUDIO AI
            </p>
            <h2
              id="workflow-benefits-heading"
              className="mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-tight text-[var(--ms-text)]"
            >
              Built to keep brand strategy and execution together.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--ms-text-secondary)]">
              Instead of scattering briefs, drafts, campaign status, and
              posting dates across separate tools, Marketing Studio AI keeps
              your brand foundation and daily marketing work in one shared
              workspace.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/signup"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#7655C9] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6242B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
              >
                <span>Create Workspace</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                onClick={handleHowItWorksClick}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-canvas)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
              >
                Review Workflow
              </a>
            </div>

            <div className="mt-8 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-lavender-soft)] p-5">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--ms-purple-text)] shadow-xs">
                  <Layers className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--ms-text)]">
                    Six core modules, one workspace
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ms-text-secondary)]">
                    Brand Kit, AI Studio, Content Library, Campaign Manager,
                    Marketing Calendar, and Analytics share the same workspace
                    context.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Pillars */}
          <div className="space-y-4 lg:col-span-7">
            {WORKFLOW_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-6 transition-colors hover:border-[#7655C9]/35 sm:flex-row sm:items-start sm:gap-5"
                >
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#7655C9]/20 bg-white text-[var(--ms-purple-text)]">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ms-gold-text)]">
                      {pillar.eyebrow}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold tracking-tight text-[var(--ms-text)]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
                      {pillar.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
