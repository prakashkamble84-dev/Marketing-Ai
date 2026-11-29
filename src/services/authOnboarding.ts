import { supabase } from '../lib/supabase';
import { normalizeAuthEmail } from '../utils/authUtils';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

export async function completeWorkspaceOnboarding(input: {
  name: string;
  industry: string;
  description: string;
}): Promise<string> {
  const client = requireSupabase();

  const { data, error } = await client.rpc('complete_workspace_onboarding', {
    p_workspace_name: input.name.trim(),
    p_industry: input.industry.trim(),
    p_description: input.description.trim(),
  });

  if (error) {
    throw new Error(error.message || 'Unable to complete workspace onboarding.');
  }

  if (typeof data !== 'string' || !data) {
    throw new Error('Workspace onboarding did not return a valid workspace ID.');
  }

  return data;
}

export async function resendVerificationEmail(email: string): Promise<void> {
  const client = requireSupabase();
  const cleanEmail = normalizeAuthEmail(email);

  const { error } = await client.auth.resend({
    type: 'signup',
    email: cleanEmail,
    options: {
      emailRedirectTo:
        typeof window !== 'undefined'
          ? `${window.location.origin}/verify-email`
          : undefined,
    },
  });

  if (error) {
    throw new Error(error.message || 'Unable to resend verification email.');
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const client = requireSupabase();
  const cleanEmail = normalizeAuthEmail(email);

  const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo:
      typeof window !== 'undefined'
        ? `${window.location.origin}/reset-password`
        : undefined,
  });

  if (error) {
    throw new Error(error.message || 'Unable to send password reset email.');
  }
}

export async function updateAccountPassword(newPassword: string): Promise<void> {
  const client = requireSupabase();

  const { error } = await client.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message || 'Unable to update password.');
  }
}
