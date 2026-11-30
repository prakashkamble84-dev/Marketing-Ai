import { useEffect } from 'react';
import { applyPageSeoMetadata, LEGAL_PAGE_SEO } from '../../utils/seoMetadata';
import LegalPageLayout, { PlaceholderToken } from './LegalPageLayout';

const PRIVACY_PAGE_SEO = {
  ...LEGAL_PAGE_SEO.privacy,
  title: 'Privacy Policy | Marketing Studio AI Data Protection',
  description:
    'Review how Marketing Studio AI collects, secures, and processes workspace, account, and Gemini AI data in India. Read our privacy practices.',
} as const;

function PolicySection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`privacy-section-${number}`}
      className="space-y-3 border-b border-[#E7E5E4] pb-7 last:border-b-0 last:pb-0"
    >
      <h2
        id={`privacy-section-${number}`}
        className="font-display text-xl font-bold tracking-tight text-[#171717]"
      >
        <span className="mr-2 font-mono text-sm font-semibold text-[#8B6B2B]">
          {number}.
        </span>
        {title}
      </h2>
      <div className="space-y-3 text-[15px] leading-[1.75] text-[#262626]">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector(
      'meta[name="description"]'
    ) as HTMLMetaElement | null;
    const previousDescription = descriptionMeta?.getAttribute('content') ?? null;

    document.title = PRIVACY_PAGE_SEO.title;
    if (descriptionMeta) {
      descriptionMeta.setAttribute('content', PRIVACY_PAGE_SEO.description);
    }

    const cleanupAdditionalSeo = applyPageSeoMetadata(
      document,
      PRIVACY_PAGE_SEO,
      window.location.origin
    );

    return () => {
      cleanupAdditionalSeo();
      document.title = previousTitle;
      if (descriptionMeta && previousDescription !== null) {
        descriptionMeta.setAttribute('content', previousDescription);
      }
    };
  }, []);

  return (
    <LegalPageLayout
      title="Privacy Policy"
      eyebrow="PRELIMINARY LEGAL DRAFT · PRIVACY"
      summary="How Marketing Studio AI collects, uses, stores, and handles personal data in connection with the public website and marketing workspace platform."
      relatedLink={{ label: 'Read Terms of Service', to: '/terms' }}
      extraPlaceholders={[
        '[SUPABASE PROJECT REGION / OWNER CONFIRMATION]',
        '[HOSTING PROVIDER / OWNER CONFIRMATION]',
        '[GRIEVANCE RESPONSE TIMELINE / OWNER CONFIRMATION]',
      ]}
    >
      <PolicySection number="01" title="Who Operates Marketing Studio AI">
        <p>
          Marketing Studio AI is operated as an individual / sole proprietorship
          business in India by <PlaceholderToken value="[PROPRIETOR FULL LEGAL NAME]" />{' '}
          (&ldquo;Operator&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or
          &ldquo;us&rdquo;), with principal correspondence address at{' '}
          <PlaceholderToken value="[POSTAL BUSINESS ADDRESS]" /> and business
          contact email <PlaceholderToken value="[BUSINESS CONTACT EMAIL]" />.
        </p>
        <p>
          This Privacy Policy describes how personal information may be handled
          when you visit the public landing pages or sign up for and use the
          authenticated Marketing Studio AI workspace (&ldquo;Service&rdquo;).
          Where the Service runs in local or unconfigured Demo Mode, preview
          views display illustrative sample data without connecting to a live
          database.
        </p>
        <p>
          This document is prepared with reference to concepts under the Digital
          Personal Data Protection Act, 2023 (&ldquo;DPDP Act&rdquo;) and
          applicable Indian rules. Publication of this draft does not by itself
          constitute legal certification or compliance under any law.
        </p>
      </PolicySection>

      <PolicySection
        number="02"
        title="Categories of Personal Information That May Be Collected"
      >
        <p>
          Depending on how you interact with Marketing Studio AI in Live Mode,
          we may collect or process the following categories of personal data:
        </p>
        <ul className="list-disc space-y-2.5 pl-6">
          <li>
            <strong className="font-semibold text-[#171717]">
              Account and registration information:
            </strong>{' '}
            Full name (if provided), email address, password credentials managed
            through authentication infrastructure, email verification status,
            and account identifiers.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Workspace and team information:
            </strong>{' '}
            Workspace name, industry, brand description, assigned workspace
            roles (Owner, Admin, Editor, or Viewer), membership status, and
            workspace invitation records (including invited email addresses and
            invitation status).
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Marketing content and uploaded or saved assets:
            </strong>{' '}
            Prompts, product descriptions, target audience notes, brand kit
            details, generated marketing drafts, content library entries,
            campaign records, calendar events, and any files or materials saved
            within a workspace (file-upload storage support and limits are{' '}
            <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />
            ).
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Usage, device, and technical information:
            </strong>{' '}
            Standard HTTP request metadata, IP addresses processed by web server
            and hosting infrastructure, browser user-agent details, timestamps,
            and authentication session records. Additional client analytics or
            error telemetry, if introduced later, are{' '}
            <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Support and direct communications:
            </strong>{' '}
            Messages, feedback, or grievance correspondence sent to{' '}
            <PlaceholderToken value="[BUSINESS CONTACT EMAIL]" /> or{' '}
            <PlaceholderToken value="[PRIVACY / GRIEVANCE CONTACT]" />.
          </li>
        </ul>
      </PolicySection>

      <PolicySection
        number="03"
        title="Why Information Is Collected and Processed"
      >
        <p>
          Personal information is processed only for purposes connected with
          operating, maintaining, and supporting the Service, including:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Creating user accounts, verifying email addresses, authenticating
            sessions, and supporting password resets.
          </li>
          <li>
            Provisioning isolated brand workspaces, managing team memberships,
            enforcing role-based permissions, and delivering workspace
            invitations or in-app notifications.
          </li>
          <li>
            Sending user-submitted marketing prompts to configured AI models to
            generate marketing copy and ideas inside the Creative Studio.
          </li>
          <li>
            Maintaining service reliability, preventing abuse or rate-limit
            misuse, enforcing security controls, and fulfilling applicable legal
            obligations.
          </li>
          <li>
            Subscription billing and invoicing, once a live payment provider is
            connected in accordance with{' '}
            <PlaceholderToken value="[SUBSCRIPTION AND PAYMENT TERMS]" />.
          </li>
        </ul>
        <p className="text-sm text-[#525252]">
          Owner confirmation note: Explicit privacy notice and affirmative
          consent workflows at account registration (to the extent required
          under Indian law) must be verified and aligned in the product before
          live launch.
        </p>
      </PolicySection>

      <PolicySection
        number="04"
        title="Authentication and Database Infrastructure (Supabase)"
      >
        <p>
          In Live Mode, Marketing Studio AI uses{' '}
          <strong className="font-semibold text-[#171717]">Supabase</strong> for
          user authentication, session verification, relational database storage
          (PostgreSQL), row-level access enforcement, and optional edge
          functions.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Account credentials, profiles, workspace settings, team memberships,
            invitations, content assets, campaigns, calendar events, and
            notifications are stored in Supabase-managed infrastructure.
          </li>
          <li>
            Database Row-Level Security (RLS) policies are configured in the
            codebase to isolate workspace records by active workspace
            membership and role.
          </li>
          <li>
            Configured hosting region and backup policies:{' '}
            <PlaceholderToken value="[SUPABASE PROJECT REGION / OWNER CONFIRMATION]" />
            .
          </li>
        </ul>
      </PolicySection>

      <PolicySection
        number="05"
        title="AI Processing (Google Gemini)"
      >
        <p>
          When authenticated users submit prompts in the Creative Studio in Live
          Mode, Marketing Studio AI transmits the prompt payload—along with
          workspace brand context such as brand name, target audience, goal, and
          brand voice—through its backend route (<code>/api/chat</code>) to{' '}
          <strong className="font-semibold text-[#171717]">Google Gemini</strong>{' '}
          using the configured server-side <code>@google/genai</code> SDK (when
          configured with an API key).
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            The server configuration also enables search and maps grounding tools
            for generated responses where applicable.
          </li>
          <li>
            Please avoid including sensitive personal data, government
            identification numbers, financial details, or confidential third-party
            information in AI prompts.
          </li>
          <li>
            Applicable API data-retention, logging, and model-training settings
            on the operator&apos;s Google AI / Cloud account are{' '}
            <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />.
          </li>
        </ul>
      </PolicySection>

      <PolicySection
        number="06"
        title="Third-Party Service Providers and Data Sharing"
      >
        <p>
          We do not sell personal data. Personal information may be shared with
          infrastructure and service providers strictly as needed to operate the
          Service:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="font-semibold text-[#171717]">Supabase:</strong>{' '}
            Authentication, PostgreSQL database storage, and optional Edge
            Functions.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Google Gemini API:
            </strong>{' '}
            Processing Creative Studio prompts and generating marketing drafts.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">Resend:</strong>{' '}
            Optional transactional delivery of workspace invitation emails via
            the Supabase invitation Edge Function, when configured by the
            operator.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Hosting and typography infrastructure:
            </strong>{' '}
            Application server hosting (<PlaceholderToken value="[HOSTING PROVIDER / OWNER CONFIRMATION]" />)
            and Google Fonts stylesheets loaded by the browser to display page
            typography.
          </li>
        </ul>
        <p>
          Although the application interface contains placeholders for Plan &amp;
          Billing and channel Integrations, live third-party payment processors
          and external social/ad-platform OAuth integrations are not currently
          connected in Live Mode. If enabled in the future, this Policy will be
          updated before data is shared with those providers.
        </p>
      </PolicySection>

      <PolicySection
        number="07"
        title="Cookies and Similar Technologies"
      >
        <p>
          Based on the current application codebase, Marketing Studio AI does
          not set custom advertising, behavioral profiling, or third-party
          analytics tracking cookies.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            When Live Mode is configured and you sign in, the Supabase client
            library uses browser storage (such as <code>localStorage</code>) to
            persist your authentication session token across page refreshes.
          </li>
          <li>
            The public site loads Google Fonts from <code>fonts.googleapis.com</code>{' '}
            and <code>fonts.gstatic.com</code>, which causes your browser to
            make standard font-stylesheet requests to Google servers.
          </li>
          <li>
            Any essential security, load-balancing, or CDN cookies set by the
            production hosting environment are{' '}
            <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />.
          </li>
        </ul>
      </PolicySection>

      <PolicySection
        number="08"
        title="Data Retention and Deletion Practices"
      >
        <p>
          Specific retention durations for account profiles, workspace records,
          server logs, and automated backups are not yet finalized in the live
          product and require owner configuration:{' '}
          <PlaceholderToken value="[DATA RETENTION PERIODS]" />.
        </p>
        <p>
          Authenticated workspace members with appropriate permissions can
          update or remove certain workspace records (such as assets,
          campaigns, or calendar entries) through the workspace interface. Full
          self-service account deletion, automated workspace purging, and backup
          expiration timelines are{' '}
          <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />.
        </p>
      </PolicySection>

      <PolicySection number="09" title="Security Measures">
        <p>
          The codebase implements standard technical safeguards intended to help
          protect data, including authentication checks via Supabase, database
          Row-Level Security policies for workspace isolation, server-side
          storage of AI API keys, and HTML escaping on transactional invitation
          emails.
        </p>
        <p>
          However, no method of internet transmission or electronic storage is
          completely secure. We cannot and do not guarantee absolute security of
          any information, and operational security procedures (such as access
          reviews, incident notification timelines, and key rotation) remain{' '}
          <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />.
        </p>
      </PolicySection>

      <PolicySection
        number="10"
        title="Your Privacy Rights and Grievance Redressal (India)"
      >
        <p>
          Subject to applicable Indian law—including the Digital Personal Data
          Protection Act, 2023 when in force and applicable to the operator—and
          subject to owner implementation and legal review, individuals may
          request:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Access to a summary of personal data held and processing details.</li>
          <li>Correction, completion, or updating of inaccurate personal data.</li>
          <li>
            Erasure of personal data no longer necessary for stated purposes,
            subject to legal retention obligations.
          </li>
          <li>
            Grievance redressal regarding how personal data is handled, or
            nomination rights where applicable under law.
          </li>
        </ul>
        <p>
          To submit a privacy request or grievance, please contact:{' '}
          <PlaceholderToken value="[PRIVACY / GRIEVANCE CONTACT]" />. Expected
          acknowledgement and resolution timelines:{' '}
          <PlaceholderToken value="[GRIEVANCE RESPONSE TIMELINE / OWNER CONFIRMATION]" />
          .
        </p>
      </PolicySection>

      <PolicySection number="11" title="Children's Data">
        <p>
          Marketing Studio AI is designed for business and marketing workflows
          and is not intended for children or minors under 18 years of age (or
          such age threshold as applicable under Indian law, subject to legal
          review). We do not knowingly seek to collect personal data from
          children. Age-gating or parental consent mechanisms are not currently
          implemented in the application and remain{' '}
          <PlaceholderToken value="[SUBJECT TO LEGAL REVIEW]" />.
        </p>
      </PolicySection>

      <PolicySection number="12" title="International Data Transfers">
        <p>
          Depending on the deployment regions selected by the operator for
          application hosting, Supabase, Google Gemini, and Resend, personal
          data may be stored or processed on servers located outside India.
          Applicable cross-border transfer safeguards and regional hosting
          decisions remain{' '}
          <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" /> and must
          align with Government of India notifications under the DPDP Act, 2023.
        </p>
      </PolicySection>

      <PolicySection number="13" title="Policy Changes and Contact Information">
        <p>
          We may update this Privacy Policy from time to time. When updated, the{' '}
          <PlaceholderToken value="[LAST UPDATED DATE]" /> at the top of this
          page will be revised, and material changes will be communicated via{' '}
          <PlaceholderToken value="[NOTIFICATION MECHANISM / OWNER CONFIRMATION]" />
          .
        </p>
        <div className="rounded-xl border border-[#E7E5E4] bg-[#F8F7F4] p-4 text-sm">
          <p className="font-semibold text-[#171717]">
            Operator Contact Details (Placeholders)
          </p>
          <ul className="mt-2 space-y-1.5 text-[#404040]">
            <li>
              Sole Proprietor: <PlaceholderToken value="[PROPRIETOR FULL LEGAL NAME]" />
            </li>
            <li>
              Postal Address: <PlaceholderToken value="[POSTAL BUSINESS ADDRESS]" />
            </li>
            <li>
              Business Email: <PlaceholderToken value="[BUSINESS CONTACT EMAIL]" />
            </li>
            <li>
              Privacy / Grievance Contact:{' '}
              <PlaceholderToken value="[PRIVACY / GRIEVANCE CONTACT]" />
            </li>
          </ul>
        </div>
      </PolicySection>
    </LegalPageLayout>
  );
}
