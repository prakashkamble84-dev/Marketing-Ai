import { resolveAppMode } from './appMode';

export const AUTH_PASSWORD_MIN_LENGTH = 8;

export type RouteAccessDecision =
  | 'loading'
  | 'allow-demo'
  | 'allow-authenticated'
  | 'redirect-signin'
  | 'redirect-verify-email';

export function evaluateRouteAccess(params: {
  isConfigured: boolean;
  hasSession: boolean;
  loading: boolean;
  allowDemo?: boolean;
  emailVerified?: boolean;
}): RouteAccessDecision {
  const mode = resolveAppMode(params);
  switch (mode) {
    case 'live-loading':
      return 'loading';
    case 'demo':
      return 'allow-demo';
    case 'live-authenticated':
      return params.emailVerified === false
        ? 'redirect-verify-email'
        : 'allow-authenticated';
    case 'live-unauthenticated':
      return 'redirect-signin';
  }
}

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidAuthEmail(email: string): boolean {
  const clean = normalizeAuthEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) && clean.length <= 320;
}

export function validatePasswordStrength(password: string): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < AUTH_PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${AUTH_PASSWORD_MIN_LENGTH} characters long.`;
  }
  return null;
}

export function validatePasswordMatch(
  password: string,
  confirmPassword: string
): string | null {
  const strengthError = validatePasswordStrength(password);
  if (strengthError) return strengthError;
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return null;
}

export interface OnboardingInput {
  name: string;
  industry: string;
  description: string;
}

export interface OnboardingValidationErrors {
  name?: string;
  industry?: string;
  description?: string;
}

export function validateOnboardingStep1(input: OnboardingInput): OnboardingValidationErrors {
  const errors: OnboardingValidationErrors = {};
  const name = input.name.trim();
  const industry = input.industry.trim();

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Workspace name must be between 2 and 120 characters.';
  }
  if (industry.length > 120) {
    errors.industry = 'Industry must be 120 characters or fewer.';
  }
  return errors;
}

export function validateOnboardingInput(input: OnboardingInput): OnboardingValidationErrors {
  const errors = validateOnboardingStep1(input);
  const description = input.description.trim();

  if (description.length > 2000) {
    errors.description = 'Business description must be 2000 characters or fewer.';
  }

  return errors;
}

export function isUserEmailVerified(user: {
  email_confirmed_at?: string | null;
  confirmed_at?: string | null;
} | null | undefined): boolean {
  if (!user) return false;
  return Boolean(user.email_confirmed_at || user.confirmed_at);
}

export function mapAuthErrorMessage(
  rawMessage: string | undefined,
  fallback: string
): string {
  const msg = (rawMessage || '').trim();
  if (!msg) return fallback;
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address before signing in.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('verify your email')) {
    return 'Please verify your email address before accepting a workspace invitation.';
  }
  if (lower.includes('different email address')) {
    return 'This invitation was issued for a different email address.';
  }
  return msg;
}
