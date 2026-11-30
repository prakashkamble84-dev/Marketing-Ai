export const CHAT_CLIENT_LIMITS = {
  MAX_MESSAGE_LENGTH: 2000,
} as const;

export interface ChatDisplayMessage {
  role: 'user' | 'ai';
  text: string;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export function isAuthRecoveryStatus(status: number): boolean {
  return status === 401;
}

export function mapChatApiError(
  status: number,
  serverError?: string,
  errorCode?: string
): string {
  const safeServerMessage =
    typeof serverError === 'string' && serverError.trim().length > 0
      ? serverError.trim()
      : '';

  if (status === 401) {
    return 'Your session has expired or is unauthorized. Please sign in again to continue.';
  }

  if (status === 403) {
    switch (errorCode) {
      case 'EMAIL_NOT_VERIFIED':
        return 'Please verify your email address before using AI features in this workspace.';
      case 'MEMBERSHIP_INACTIVE':
        return 'Your workspace membership is suspended or inactive. Contact a workspace administrator.';
      case 'WORKSPACE_FORBIDDEN':
        return 'You do not have active access to the requested workspace.';
      case 'WORKSPACE_REQUIRED':
        return 'An active workspace membership is required before using AI features.';
      case 'INSUFFICIENT_ROLE':
        return 'Your workspace role does not permit this action.';
      default:
        return (
          safeServerMessage ||
          'You do not have permission to generate AI content in this workspace.'
        );
    }
  }

  if (status === 429) {
    return 'You have sent too many messages in a short time. Please wait a moment and try again.';
  }

  if (status === 400 || status === 413) {
    return (
      safeServerMessage ||
      'Your message could not be validated. Please shorten it and try again.'
    );
  }

  if (status === 503) {
    return safeServerMessage || 'The AI assistant is currently not configured.';
  }

  return 'Unable to generate a response right now. Please try again shortly.';
}
