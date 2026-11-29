import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildInviteEmailPayload,
  buildSafeWorkspaceInvitePageUrl,
  escapeHtml,
  sanitizeHeaderText,
  sanitizeProviderFailureResponse,
  validateInviteRequestPayload,
} from './inviteHelpers';

test('escapeHtml neutralizes HTML injection payloads across attributes and text', () => {
  const malicious = '<script>alert("xss")</script>&\'test\'';
  assert.equal(
    escapeHtml(malicious),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&amp;&#39;test&#39;'
  );
});

test('sanitizeHeaderText strips CR/LF and control characters to block header injection', () => {
  const headerInjection = 'Acme\r\nBcc: evil@attacker.test\nSubject: Hacked';
  const clean = sanitizeHeaderText(headerInjection, 'Default');
  assert.doesNotMatch(clean, /[\r\n]/);
  assert.equal(clean, 'Acme Bcc: evil@attacker.test Subject: Hacked');
});

test('buildSafeWorkspaceInvitePageUrl accepts http/https only and never embeds invite tokens in URLs', () => {
  assert.equal(
    buildSafeWorkspaceInvitePageUrl('https://studio.example.com/'),
    'https://studio.example.com/team'
  );
  assert.equal(
    buildSafeWorkspaceInvitePageUrl('https://studio.example.com/app?secret=1#frag'),
    'https://studio.example.com/app/team'
  );
  assert.equal(buildSafeWorkspaceInvitePageUrl('javascript:alert(1)'), null);
  assert.equal(buildSafeWorkspaceInvitePageUrl(''), null);
});

test('validateInviteRequestPayload validates UUIDs, email format, role enum, and rejects malformed inputs', () => {
  const valid = validateInviteRequestPayload({
    workspaceId: '11111111-1111-4111-8111-111111111111',
    invitedEmail: '  Alex@Company.COM ',
    role: 'Editor',
    workspaceName: '<b>Acme</b>',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.invitedEmail, 'alex@company.com');
    assert.equal(valid.data.role, 'Editor');
  }

  assert.equal(validateInviteRequestPayload(null).ok, false);
  assert.equal(
    validateInviteRequestPayload({
      workspaceId: 'not-a-uuid',
      invitedEmail: 'a@b.com',
      role: 'Editor',
    }).ok,
    false
  );
  assert.equal(
    validateInviteRequestPayload({
      workspaceId: '11111111-1111-4111-8111-111111111111',
      invitedEmail: 'invalid-email',
      role: 'Editor',
    }).ok,
    false
  );
  assert.equal(
    validateInviteRequestPayload({
      workspaceId: '11111111-1111-4111-8111-111111111111',
      invitedEmail: 'a@b.com',
      role: 'Owner',
    }).ok,
    false
  );
});

test('buildInviteEmailPayload escapes HTML inputs and excludes raw tokens from email links', () => {
  const payload = buildInviteEmailPayload({
    fromEmail: 'invites@studio.test\r\nCc: attacker@evil.test',
    invitedEmail: 'invitee@studio.test',
    workspaceName: '<img src=x onerror=alert(1)>',
    role: 'Admin',
    appBaseUrl: 'https://studio.example.com',
  });

  assert.doesNotMatch(payload.from, /[\r\n]/);
  assert.doesNotMatch(payload.subject, /[\r\n]/);
  assert.doesNotMatch(payload.html, /<img/i);
  assert.match(payload.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(payload.html, /href="https:\/\/studio\.example\.com\/team"/);
  assert.doesNotMatch(payload.html, /inviteToken=/i);
});

test('Edge Function file never returns raw upstream errors or logs tokens', () => {
  const edgeCode = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/functions/send-workspace-invite/index.ts'),
    'utf8'
  );
  assert.doesNotMatch(edgeCode, /errText/);
  assert.doesNotMatch(edgeCode, /JSON\.stringify\(\{\s*error:\s*String\(err\)/);
  assert.doesNotMatch(edgeCode, /inviteToken=/i);
  assert.deepEqual(sanitizeProviderFailureResponse(), {
    sent: false,
    error:
      'Unable to deliver invitation email right now. Please try again or share the invitation code manually.',
  });
});
