export interface LegalPlaceholderField {
  token: string;
  description: string;
}

export const LEGAL_REQUIRED_PLACEHOLDERS: readonly LegalPlaceholderField[] = [
  {
    token: '[PROPRIETOR FULL LEGAL NAME]',
    description: 'Full legal name of the individual / sole proprietor operating Marketing Studio AI in India.',
  },
  {
    token: '[BUSINESS CONTACT EMAIL]',
    description: 'Official business support and general legal contact email address.',
  },
  {
    token: '[POSTAL BUSINESS ADDRESS]',
    description: 'Physical postal address in India for statutory notices and correspondence.',
  },
  {
    token: '[PRIVACY / GRIEVANCE CONTACT]',
    description: 'Dedicated grievance officer / privacy contact name, email, and response SLA.',
  },
  {
    token: '[EFFECTIVE DATE]',
    description: 'Calendar date on which the published policy or terms take effect.',
  },
  {
    token: '[LAST UPDATED DATE]',
    description: 'Most recent revision date displayed at the top of the document.',
  },
  {
    token: '[SUBSCRIPTION AND PAYMENT TERMS]',
    description: 'Verified pricing, billing cycle, currency, taxes/GST, and payment processor terms.',
  },
  {
    token: '[CANCELLATION AND REFUND POLICY]',
    description: 'Verified rules for subscription cancellation, renewal cutoffs, and refund eligibility.',
  },
  {
    token: '[DATA RETENTION PERIODS]',
    description: 'Specific retention timelines for account, workspace, backup, and log records.',
  },
] as const;

export const LEGAL_FOOTER_LINKS = [
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Service', to: '/terms' },
] as const;
