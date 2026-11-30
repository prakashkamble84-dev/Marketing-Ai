import { ReactNode, useEffect } from 'react';
import { AlertCircle, ArrowLeft, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEGAL_REQUIRED_PLACEHOLDERS } from '../../utils/legalDocuments';
import { applyPageSeoMetadata, PageSeoConfig } from '../../utils/seoMetadata';
import LandingFooter from '../landing/LandingFooter';
import LandingHeader from '../landing/LandingHeader';
import { Badge, Card } from '../ui';

interface LegalPageLayoutProps {
  title: string;
  eyebrow: string;
  summary: string;
  seo?: PageSeoConfig;
  relatedLink: { label: string; to: '/privacy' | '/terms' };
  extraPlaceholders?: readonly string[];
  children: ReactNode;
}

export function PlaceholderToken({ value }: { value: string }) {
  return (
    <span className="inline-block break-words rounded border border-[#C7A15A]/50 bg-[var(--ms-canvas)] px-1.5 py-0.5 font-mono text-xs font-medium text-[var(--ms-text)]">
      {value}
    </span>
  );
}

export default function LegalPageLayout({
  title,
  eyebrow,
  summary,
  seo,
  relatedLink,
  extraPlaceholders = [],
  children,
}: LegalPageLayoutProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!seo) {
      return undefined;
    }
    return applyPageSeoMetadata(document, seo, window.location.origin);
  }, [seo]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ms-canvas)] text-[var(--ms-text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-[#171717] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:outline-none"
      >
        Skip to main content
      </a>

      <LandingHeader />

      <main id="main-content" className="flex-1 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Top Navigation Bar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface)] px-3.5 py-2 text-sm font-medium text-[var(--ms-text)] transition-colors hover:border-[#7655C9]/40 hover:bg-[var(--ms-lavender-soft)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <ArrowLeft
                className="size-4 text-[var(--ms-purple-text)]"
                aria-hidden="true"
              />
              <span>Back to Homepage</span>
            </Link>

            <Link
              to={relatedLink.to}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--ms-text-secondary)] transition-colors hover:text-[var(--ms-purple-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <FileText
                className="size-4 text-[var(--ms-purple-text)]"
                aria-hidden="true"
              />
              <span>{relatedLink.label}</span>
            </Link>
          </div>

          {/* Document Header */}
          <header className="mb-8 space-y-4">
            <Badge variant="purple" className="font-mono text-[11px] uppercase tracking-[0.12em]">
              {eyebrow}
            </Badge>
            <h1 className="font-display text-[clamp(2rem,4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-[var(--ms-text)]">
              {title}
            </h1>
            <p className="text-base leading-relaxed text-[var(--ms-text-secondary)] sm:text-lg">
              {summary}
            </p>

            <Card className="p-4 sm:p-5">
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ms-text-muted)]">
                    Effective Date
                  </dt>
                  <dd className="mt-1.5">
                    <PlaceholderToken value="[EFFECTIVE DATE]" />
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ms-text-muted)]">
                    Last Updated
                  </dt>
                  <dd className="mt-1.5">
                    <PlaceholderToken value="[LAST UPDATED DATE]" />
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--ms-text-muted)]">
                    Operator &amp; Jurisdiction
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-[var(--ms-text)]">
                    Sole Proprietor · India
                  </dd>
                </div>
              </dl>
            </Card>

            {/* Preliminary Draft Notice */}
            <div
              role="note"
              aria-label="Preliminary draft notice"
              className="flex items-start gap-3 rounded-xl border border-[#C7A15A]/50 bg-[var(--ms-surface)] p-4 sm:p-5"
            >
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-[var(--ms-gold-text)]"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
                <p className="font-semibold text-[var(--ms-text)]">
                  Preliminary Business Draft — Subject to Owner Confirmation &amp;
                  Legal Review
                </p>
                <p>
                  This document is a preliminary draft prepared for an
                  individual / sole proprietor operating Marketing Studio AI in
                  India. It does not constitute legal advice and is not a
                  certified or legally reviewed compliance document. All
                  bracketed placeholders and items marked for owner confirmation
                  must be completed and reviewed by a qualified Indian legal
                  professional prior to public launch.
                </p>
              </div>
            </div>
          </header>

          {/* Main Legal Document Body */}
          <article className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-[0_16px_40px_-28px_rgba(23,23,23,0.12)] sm:p-10">
            <div className="space-y-9 text-[15px] leading-[1.75] text-[#262626]">
              {children}
            </div>
          </article>

          {/* Internal Pre-Publication Completion Note */}
          <aside
            aria-labelledby="pre-publication-note-heading"
            className="mt-8 rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 sm:p-8"
          >
            <h2
              id="pre-publication-note-heading"
              className="font-display text-lg font-bold tracking-tight text-[var(--ms-text)]"
            >
              Pre-Publication Completion &amp; Legal Review Note
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
              Before publishing this page in production, the sole proprietor
              must replace all unresolved placeholders below and have the final
              text reviewed by a qualified Indian legal professional:
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#262626]">
              {LEGAL_REQUIRED_PLACEHOLDERS.map((item) => (
                <li key={item.token} className="flex flex-wrap items-baseline gap-2">
                  <PlaceholderToken value={item.token} />
                  <span className="text-[var(--ms-text-secondary)]">
                    — {item.description}
                  </span>
                </li>
              ))}
              {extraPlaceholders.map((token) => (
                <li key={token} className="flex flex-wrap items-baseline gap-2">
                  <PlaceholderToken value={token} />
                  <span className="text-[var(--ms-text-secondary)]">
                    — Operational or legal detail requiring owner confirmation.
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
