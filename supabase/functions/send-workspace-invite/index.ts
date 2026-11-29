// Optional Supabase Edge Function for delivering workspace invitation emails via Resend.
// Deploy with: supabase functions deploy send-workspace-invite
// Required Edge Function secrets: SUPABASE_URL, SUPABASE_ANON_KEY, RESEND_API_KEY, INVITE_FROM_EMAIL, APP_BASE_URL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  buildInviteEmailPayload,
  buildSafeWorkspaceInvitePageUrl,
  sanitizeProviderFailureResponse,
  validateInviteRequestPayload,
} from './inviteHelpers.ts';

function getCorsHeaders(req: Request): Record<string, string> {
  const rawBaseUrl = (Deno.env.get('APP_BASE_URL') ?? '').trim();
  let allowedOrigin = '';
  try {
    if (rawBaseUrl) {
      const parsed = new URL(rawBaseUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        allowedOrigin = parsed.origin;
      }
    }
  } catch {
    allowedOrigin = '';
  }

  const reqOrigin = req.headers.get('Origin') ?? '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };

  if (allowedOrigin && reqOrigin === allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }

  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, corsHeaders);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !/^Bearer\s+\S+$/i.test(authHeader.trim())) {
      return jsonResponse(
        { error: 'Authentication required.' },
        401,
        corsHeaders
      );
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').trim();
    const supabaseAnonKey = (Deno.env.get('SUPABASE_ANON_KEY') ?? '').trim();
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse(
        { error: 'Invitation service is not configured.' },
        503,
        corsHeaders
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return jsonResponse(
        { error: 'Invalid JSON request body.' },
        400,
        corsHeaders
      );
    }

    const validation = validateInviteRequestPayload(rawBody);
    if (!validation.ok) {
      return jsonResponse(
        { error: validation.error },
        validation.status,
        corsHeaders
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user) {
      return jsonResponse({ error: 'Unauthorized.' }, 401, corsHeaders);
    }

    const { workspaceId, invitedEmail, role, workspaceName } = validation.data;

    const { data: myRole, error: roleError } = await supabase.rpc(
      'get_workspace_role',
      { p_workspace_id: workspaceId }
    );

    if (roleError || !['Owner', 'Admin'].includes(String(myRole))) {
      return jsonResponse({ error: 'Forbidden.' }, 403, corsHeaders);
    }

    if (String(myRole) === 'Admin' && role === 'Admin') {
      return jsonResponse(
        { error: 'Only a workspace Owner can invite Admins.' },
        403,
        corsHeaders
      );
    }

    const resendApiKey = (Deno.env.get('RESEND_API_KEY') ?? '').trim();
    const fromEmail = (
      Deno.env.get('INVITE_FROM_EMAIL') ?? 'no-reply@example.com'
    ).trim();
    const appBaseUrl = (Deno.env.get('APP_BASE_URL') ?? '').trim();

    if (!resendApiKey || !buildSafeWorkspaceInvitePageUrl(appBaseUrl)) {
      return jsonResponse(
        {
          sent: false,
          reason:
            'Email delivery provider is not configured; share the workspace invitation code manually.',
        },
        200,
        corsHeaders
      );
    }

    const { data: workspaceRow } = await supabase
      .from('workspaces')
      .select('name')
      .eq('id', workspaceId)
      .maybeSingle();

    const resolvedWorkspaceName =
      typeof workspaceRow?.name === 'string' && workspaceRow.name.trim()
        ? workspaceRow.name
        : workspaceName;

    const emailPayload = buildInviteEmailPayload({
      fromEmail,
      invitedEmail,
      workspaceName: resolvedWorkspaceName,
      role,
      appBaseUrl,
    });

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailPayload),
    });

    if (!emailRes.ok) {
      console.error(`Invite email provider failed with status ${emailRes.status}`);
      return jsonResponse(
        sanitizeProviderFailureResponse(),
        502,
        corsHeaders
      );
    }

    return jsonResponse({ sent: true }, 200, corsHeaders);
  } catch (err) {
    const errName = err instanceof Error ? err.name : 'EdgeFunctionError';
    console.error(`Invite Edge Function error [${errName}]`);
    return jsonResponse(
      { error: 'Unable to process invitation email request.' },
      500,
      corsHeaders
    );
  }
});
