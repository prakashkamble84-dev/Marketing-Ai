export const INVITABLE_ROLES = ['Admin', 'Editor', 'Viewer'] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ValidatedInvitePayload {
  workspaceId: string;
  invitedEmail: string;
  role: InvitableRole;
  workspaceName: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeHeaderText(
  value: unknown,
  fallback: string,
  maxLength = 120
): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[\r\n\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
  return cleaned || fallback;
}

export function buildSafeWorkspaceInvitePageUrl(
  appBaseUrl: string
): string | null {
  const trimmed = appBaseUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  // Strip query/hash from base URL and link cleanly to /team without placing invite tokens in URLs
  const basePath = parsed.pathname.replace(/\/+$/, '');
  const teamPath = basePath.endsWith('/team') ? basePath : `${basePath}/team`;
  return `${parsed.origin}${teamPath}`;
}

export function validateInviteRequestPayload(
  body: unknown
):
  | { ok: true; data: ValidatedInvitePayload }
  | { ok: false; status: number; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      status: 400,
      error: 'Request body must be a JSON object.',
    };
  }

  const record = body as Record<string, unknown>;
  const workspaceId =
    typeof record.workspaceId === 'string' ? record.workspaceId.trim() : '';
  const invitedEmail =
    typeof record.invitedEmail === 'string'
      ? record.invitedEmail.trim().toLowerCase()
      : '';
  const role = typeof record.role === 'string' ? record.role.trim() : '';

  if (!UUID_REGEX.test(workspaceId)) {
    return {
      ok: false,
      status: 400,
      error: 'A valid workspace identifier is required.',
    };
  }

  if (
    !invitedEmail ||
    invitedEmail.length > 320 ||
    !EMAIL_REGEX.test(invitedEmail)
  ) {
    return {
      ok: false,
      status: 400,
      error: 'A valid recipient email address is required.',
    };
  }

  if (!INVITABLE_ROLES.includes(role as InvitableRole)) {
    return {
      ok: false,
      status: 400,
      error: 'Invitation role must be Admin, Editor, or Viewer.',
    };
  }

  const workspaceName = sanitizeHeaderText(
    record.workspaceName,
    'Marketing Studio AI workspace',
    120
  );

  return {
    ok: true,
    data: {
      workspaceId,
      invitedEmail,
      role: role as InvitableRole,
      workspaceName,
    },
  };
}

export function buildInviteEmailPayload(params: {
  fromEmail: string;
  invitedEmail: string;
  workspaceName: string;
  role: InvitableRole;
  appBaseUrl: string;
}): {
  from: string;
  to: [string];
  subject: string;
  html: string;
} {
  const safeFrom = sanitizeHeaderText(
    params.fromEmail,
    'no-reply@example.com',
    254
  );
  const safeWorkspaceName = sanitizeHeaderText(
    params.workspaceName,
    'Marketing Studio AI workspace',
    120
  );
  const safeRole = INVITABLE_ROLES.includes(params.role)
    ? params.role
    : 'Viewer';

  const safeInvitePageUrl = buildSafeWorkspaceInvitePageUrl(params.appBaseUrl);
  const escapedWorkspaceName = escapeHtml(safeWorkspaceName);
  const escapedRole = escapeHtml(safeRole);
  const escapedInvitedEmail = escapeHtml(params.invitedEmail);

  const actionBlock = safeInvitePageUrl
    ? `<p><a href="${escapeHtml(
        safeInvitePageUrl
      )}" target="_blank" rel="noopener noreferrer">Open Team &amp; Workspace to accept</a></p>`
    : '<p>Sign in to Marketing Studio AI and open Team &amp; Workspace to accept your invitation.</p>';

  return {
    from: safeFrom,
    to: [params.invitedEmail],
    subject: `You are invited to join ${safeWorkspaceName}`,
    html: [
      `<p>You have been invited to join <strong>${escapedWorkspaceName}</strong> as <strong>${escapedRole}</strong>.</p>`,
      `<p>Sign in using your verified email address (<strong>${escapedInvitedEmail}</strong>) to review and accept this invitation in your workspace.</p>`,
      actionBlock,
    ].join(''),
  };
}

export function sanitizeProviderFailureResponse(): {
  sent: false;
  error: string;
} {
  return {
    sent: false,
    error: 'Unable to deliver invitation email right now. Please try again or share the invitation code manually.',
  };
}
