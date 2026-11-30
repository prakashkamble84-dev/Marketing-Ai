import { ReactNode, useEffect } from 'react';
import { AlertCircle, ArrowLeft, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEGAL_REQUIRED_PLACEHOLDERS } from '../../utils/legalDocuments';
import { applyPageSeoMetadata, PageSeoConfig } from '../../utils/seoMetadata';
import LandingFooter from '../landing/LandingFooter';
import LandingHeader from '../landing/LandingHeader';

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
    <span className="inline-block rounded border border-[#C7A15A]/50 bg-[#F8F7F4] px-1.5 py-0.5 font-mono text-xs font-medium text-[#171717]">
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
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#171717]">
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
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E7E5E4] bg-white px-3.5 py-2 text-sm font-medium text-[#171717] transition-colors hover:border-[#C7A15A] hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
            >
              <ArrowLeft className="size-4 text-[#8B6B2B]" aria-hidden="true" />
              <span>Back to Homepage</span>
            </Link>

            <Link
              to={relatedLink.to}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#525252] transition-colors hover:text-[#171717] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
            >
              <FileText className="size-4 text-[#8B6B2B]" aria-hidden="true" />
              <span>{relatedLink.label}</span>
            </Link>
          </div>

          {/* Document Header */}
          <header className="mb-8 space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#8B6B2B]">
              {eyebrow}
            </p>
            <h1 className="font-display text-[clamp(2rem,4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-[#171717]">
              {title}
            </h1>
            <p className="text-base leading-relaxed text-[#525252] sm:text-lg">
              {summary}
            </p>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[#E7E5E4] bg-white p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                  Effective Date
                </dt>
                <dd className="mt-1">
                  <PlaceholderToken value="[EFFECTIVE DATE]" />
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                  Last Updated
                </dt>
                <dd className="mt-1">
                  <PlaceholderToken value="[LAST UPDATED DATE]" />
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                  Operator &amp; Jurisdiction
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#171717]">
                  Sole Proprietor · India
                </dd>
              </div>
            </dl>

            {/* Preliminary Draft Notice */}
            <div
              role="note"
              aria-label="Preliminary draft notice"
              className="flex items-start gap-3 rounded-xl border border-[#C7A15A]/50 bg-[#FFFFFF] p-4 sm:p-5"
            >
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-[#8B6B2B]"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm leading-relaxed text-[#404040]">
                <p className="font-semibold text-[#171717]">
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
          <article className="rounded-2xl border border-[#E7E5E4] bg-white p-6 shadow-[0_16px_40px_-28px_rgba(23,23,23,0.12)] sm:p-10">
            <div className="space-y-9 text-[15px] leading-[1.75] text-[#262626]">
              {children}
            </div>
          </article>

          {/* Internal Pre-Publication Completion Note */}
          <aside
            aria-labelledby="pre-publication-note-heading"
            className="mt-8 rounded-2xl border border-[#E7E5E4] bg-white p-6 sm:p-8"
          >
            <h2
              id="pre-publication-note-heading"
              className="font-display text-lg font-bold tracking-tight text-[#171717]"
            >
              Pre-Publication Completion &amp; Legal Review Note
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#525252]">
              Before publishing this page in production, the sole proprietor
              must replace all unresolved placeholders below and have the final
              text reviewed by a qualified Indian legal professional:
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#262626]">
              {LEGAL_REQUIRED_PLACEHOLDERS.map((item) => (
                <li key={item.token} className="flex flex-wrap items-baseline gap-2">
                  <PlaceholderToken value={item.token} />
                  <span className="text-[#525252]">— {item.description}</span>
                </li>
              ))}
              {extraPlaceholders.map((token) => (
                <li key={token} className="flex flex-wrap items-baseline gap-2">
                  <PlaceholderToken value={token} />
                  <span className="text-[#525252]">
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
