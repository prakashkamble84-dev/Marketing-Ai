import { LEGAL_PAGE_SEO } from '../../utils/seoMetadata';
import LegalPageLayout, { PlaceholderToken } from './LegalPageLayout';

function TermsSection({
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
      aria-labelledby={`terms-section-${number}`}
      className="space-y-3 border-b border-[#E7E5E4] pb-7 last:border-b-0 last:pb-0"
    >
      <h2
        id={`terms-section-${number}`}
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

export default function TermsOfServicePage() {
  return (
    <LegalPageLayout
      title="Terms of Service"
      eyebrow="PRELIMINARY LEGAL DRAFT · TERMS"
      summary="Preliminary terms governing access to and use of the Marketing Studio AI public website and workspace platform operated in India."
      seo={LEGAL_PAGE_SEO.terms}
      relatedLink={{ label: 'Read Privacy Policy', to: '/privacy' }}
      extraPlaceholders={[
        '[CITY / STATE JURISDICTION IN INDIA]',
        '[LIABILITY CAP / OWNER CONFIRMATION SUBJECT TO LEGAL REVIEW]',
        '[DISPUTE RESOLUTION / ARBITRATION DETAILS SUBJECT TO LEGAL REVIEW]',
      ]}
    >
      <TermsSection number="01" title="Acceptance of Terms">
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) form a preliminary
          agreement between you (&ldquo;User&rdquo; or &ldquo;you&rdquo;) and{' '}
          <PlaceholderToken value="[PROPRIETOR FULL LEGAL NAME]" />, an
          individual / sole proprietor in India with address at{' '}
          <PlaceholderToken value="[POSTAL BUSINESS ADDRESS]" />{' '}
          (&ldquo;Operator&rdquo;, &ldquo;we&rdquo;, or &ldquo;us&rdquo;),
          governing your access to and use of Marketing Studio AI
          (&ldquo;Service&rdquo;).
        </p>
        <p>
          By accessing the website, creating an account, or using any workspace
          features, you agree to these Terms (effective{' '}
          <PlaceholderToken value="[EFFECTIVE DATE]" />
          ). If you accept these Terms on behalf of a business or organization,
          you represent that you are authorized to bind that entity, subject to
          applicable law.
        </p>
      </TermsSection>

      <TermsSection
        number="02"
        title="Service Description and Account Eligibility"
      >
        <p>
          Marketing Studio AI is a web-based marketing workspace offering brand
          kit management, AI-assisted content drafting, content library
          organization, campaign planning, marketing calendars, and workspace
          team collaboration. When run without live backend credentials, the
          workspace operates in Demo Mode with non-persistent illustrative data.
        </p>
        <p>
          To register for an account, you must be at least 18 years old and
          competent to enter into a binding contract under the Indian Contract
          Act, 1872 (or the applicable legal age in your jurisdiction, subject to
          legal review).
        </p>
      </TermsSection>

      <TermsSection
        number="03"
        title="Registration, Account Security, and Accurate Information"
      >
        <ul className="list-disc space-y-2 pl-6">
          <li>
            You agree to provide accurate, current, and complete information
            during sign-up and workspace onboarding, and to keep your account
            email verified where required.
          </li>
          <li>
            You are responsible for safeguarding your login password and
            authentication credentials and for all activity occurring under your
            account.
          </li>
          <li>
            You must promptly notify us at{' '}
            <PlaceholderToken value="[BUSINESS CONTACT EMAIL]" /> if you suspect
            unauthorized access or security compromise.
          </li>
        </ul>
      </TermsSection>

      <TermsSection
        number="04"
        title="Workspace, Team-Member, and Invitation Responsibilities"
      >
        <p>
          Each live workspace supports multi-user collaboration with role-based
          permissions (Owner, Admin, Editor, and Viewer).
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Workspace Owners and Admins are solely responsible for inviting
            authorized team members, verifying recipient email addresses, and
            assigning or revoking roles.
          </li>
          <li>
            You must only send workspace invitations to individuals who have a
            legitimate reason to collaborate in your workspace and whom you are
            authorized to contact.
          </li>
          <li>
            Viewers are restricted to read-only access under workspace rules;
            Owners and Admins remain responsible for overall workspace
            governance and content stored inside their workspace.
          </li>
        </ul>
      </TermsSection>

      <TermsSection
        number="05"
        title="Acceptable-Use Restrictions and Prohibited Activities"
      >
        <p>You agree not to use the Service to:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Create, store, or distribute unlawful, defamatory, obscene,
            fraudulent, deceptive, infringing, or harmful marketing materials,
            or violate applicable Indian advertising, consumer-protection, or
            intellectual property laws.
          </li>
          <li>
            Send unsolicited spam invitations, phishing communications, or
            misleading promotional claims.
          </li>
          <li>
            Attempt to bypass authentication, Row-Level Security workspace
            isolation, API rate limits, or security controls, or probe/scan the
            Service for vulnerabilities without written authorization.
          </li>
          <li>
            Use automated bots or scraping tools to extract platform data or
            overload server or AI endpoints.
          </li>
          <li>
            Submit sensitive personal data or third-party confidential data into
            AI prompts without lawful authority.
          </li>
        </ul>
      </TermsSection>

      <TermsSection number="06" title="AI-Generated Marketing Content">
        <p>
          Creative Studio features use AI models (such as Google Gemini when
          configured) to assist with generating marketing copy and campaign
          concepts. By using AI features, you understand and agree that:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="font-semibold text-[#171717]">
              Outputs may be inaccurate or unsuitable:
            </strong>{' '}
            AI-generated text may contain factual errors, fabricated claims,
            outdated references, offensive phrasing, or content unsuited to your
            audience or regulatory environment.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Mandatory human review before publication:
            </strong>{' '}
            You must independently review, fact-check, edit, and verify all
            AI-generated outputs before publishing, scheduling, or distributing
            them externally.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              User responsibility for final use:
            </strong>{' '}
            You remain solely responsible for how you use, publish, or rely upon
            any generated output, including compliance with advertising
            standards, disclosures, trademark clearance, and copyright rules.
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              No guarantees:
            </strong>{' '}
            We make no guarantee regarding the uniqueness, originality,
            accuracy, marketing performance, conversion outcome, or legal
            suitability of any AI-generated content.
          </li>
        </ul>
      </TermsSection>

      <TermsSection number="07" title="User Content and Intellectual Property">
        <p>
          As between you and the Operator, you retain ownership of any brand
          information, prompts, text, campaign plans, and marketing materials
          you submit or save inside your workspace (&ldquo;User Content&rdquo;),
          to the extent permitted by applicable law.
        </p>
        <p>
          You grant us a limited, non-exclusive license to host, store, process,
          transmit (including to configured AI and infrastructure providers), and
          display your User Content solely as needed to operate and provide the
          Service to you and your workspace members. Any broader commercial or
          licensing terms remain{' '}
          <PlaceholderToken value="[SUBJECT TO OWNER CONFIRMATION]" />.
        </p>
      </TermsSection>

      <TermsSection number="08" title="Platform Intellectual Property">
        <p>
          All software, user interface layouts, design tokens, visual assets,
          trademarks, and documentation comprising Marketing Studio AI (excluding
          User Content and third-party open-source packages) remain the
          intellectual property of{' '}
          <PlaceholderToken value="[PROPRIETOR FULL LEGAL NAME]" /> or its
          licensors. We grant you a limited, revocable, non-exclusive,
          non-transferable right to access and use the Service strictly in
          accordance with these Terms.
        </p>
      </TermsSection>

      <TermsSection
        number="09"
        title="Third-Party Services and Integrations"
      >
        <p>
          The Service relies on third-party infrastructure providers—including
          Supabase (authentication and database), Google Gemini (AI generation),
          and optionally Resend (workspace invitation emails). Use of those
          underlying services may be affected by their availability and terms.
        </p>
        <p>
          While the dashboard interface includes a preview/placeholder for
          channel integrations, live third-party social and advertising platform
          OAuth integrations are not currently active. Any future integrations
          enabled by you will be governed by the respective third-party
          provider&apos;s terms and privacy policies.
        </p>
      </TermsSection>

      <TermsSection
        number="10"
        title="Subscription, Payment, Cancellation, and Refund Provisions"
      >
        <p>
          Live payment processing is not currently connected in this build; plan
          screens shown in Demo Mode are illustrative only. Before any paid
          plans are offered, the operator must define and publish verified terms
          for:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong className="font-semibold text-[#171717]">
              Pricing, billing cycles, and taxes (including GST if applicable):
            </strong>{' '}
            <PlaceholderToken value="[SUBSCRIPTION AND PAYMENT TERMS]" />
          </li>
          <li>
            <strong className="font-semibold text-[#171717]">
              Cancellation timing and refund eligibility:
            </strong>{' '}
            <PlaceholderToken value="[CANCELLATION AND REFUND POLICY]" />
          </li>
        </ul>
        <p className="text-sm text-[#525252]">
          No pricing, renewal period, free-trial guarantee, or refund window is
          promised or created by this preliminary draft.
        </p>
      </TermsSection>

      <TermsSection
        number="11"
        title="Availability, Maintenance, and Service Changes"
      >
        <p>
          We may modify, update, suspend, or discontinue features of the Service
          (including Demo Mode or AI integrations) for maintenance, security, or
          product updates. No uptime percentage or service-level agreement (SLA)
          is guaranteed under this draft (
          <PlaceholderToken value="[SLA / AVAILABILITY COMMITMENT SUBJECT TO OWNER CONFIRMATION]" />
          ).
        </p>
      </TermsSection>

      <TermsSection number="12" title="Suspension and Account Termination">
        <p>
          We may suspend or terminate access to your account or workspace if we
          reasonably believe you have violated these Terms, created security or
          legal risk, misused API endpoints, or failed to resolve applicable
          payment obligations once billing is active.
        </p>
        <p>
          You may stop using the Service at any time. Formal account closure,
          data export windows, and post-termination deletion procedures are{' '}
          <PlaceholderToken value="[ACCOUNT TERMINATION & DATA EXPORT PROCESS / OWNER CONFIRMATION]" />
          .
        </p>
      </TermsSection>

      <TermsSection
        number="13"
        title="Disclaimers and Limitations of Liability"
      >
        <p>
          To the fullest extent permitted by applicable Indian law, the Service
          and all AI-generated outputs are provided on an &ldquo;as is&rdquo;
          and &ldquo;as available&rdquo; basis without warranties of any kind,
          whether express, implied, or statutory, including implied warranties
          of merchantability, fitness for a particular purpose, or
          non-infringement.
        </p>
        <p>
          To the extent permitted by law, neither the Operator nor contributors
          shall be liable for indirect, incidental, consequential, special, or
          punitive damages, or loss of profits, revenue, data, or goodwill. Any
          aggregate monetary liability cap must be specified and validated
          before launch:{' '}
          <PlaceholderToken value="[LIABILITY CAP / OWNER CONFIRMATION SUBJECT TO LEGAL REVIEW]" />
          .
        </p>
      </TermsSection>

      <TermsSection
        number="14"
        title="Dispute Resolution and Governing Law in India"
      >
        <p>
          These Terms are governed by the laws of India, without regard to
          conflict-of-law principles. Subject to applicable consumer-protection
          or statutory jurisdiction rules that cannot be waived by contract,
          disputes arising under these Terms shall be subject to the courts at{' '}
          <PlaceholderToken value="[CITY / STATE JURISDICTION IN INDIA]" />.
        </p>
        <p>
          Any pre-suit informal resolution window or arbitration clause remains{' '}
          <PlaceholderToken value="[DISPUTE RESOLUTION / ARBITRATION DETAILS SUBJECT TO LEGAL REVIEW]" />
          .
        </p>
      </TermsSection>

      <TermsSection number="15" title="Contact Information and Updates">
        <p>
          We may revise these Terms from time to time by updating the{' '}
          <PlaceholderToken value="[LAST UPDATED DATE]" /> at the top of this
          page and providing notice where required. Questions or legal notices
          may be sent to:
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
      </TermsSection>
    </LegalPageLayout>
  );
}
