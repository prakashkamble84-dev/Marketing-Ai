import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

type Role = 'Owner' | 'Admin' | 'Editor' | 'Viewer';
type MemberStatus = 'Active' | 'Suspended';
type InviteStatus = 'Pending' | 'Accepted' | 'Revoked' | 'Expired';

interface SimMember {
  workspaceId: string;
  userId: string;
  role: Role;
  status: MemberStatus;
}

interface SimProfile {
  id: string;
  workspaceId: string | null;
  role: Role;
}

interface SimInvitation {
  id: string;
  workspaceId: string;
  invitedEmail: string;
  role: Exclude<Role, 'Owner'>;
  status: InviteStatus;
  expiresAtMs: number;
}

// Mirrors Phase 3 authoritative membership logic (no legacy profiles fallback)
function simIsWorkspaceMember(
  members: SimMember[],
  _staleProfiles: SimProfile[],
  userId: string | null,
  workspaceId: string | null
): boolean {
  if (!userId || !workspaceId) return false;
  return members.some(
    (m) =>
      m.workspaceId === workspaceId &&
      m.userId === userId &&
      m.status === 'Active'
  );
}

function simGetWorkspaceRole(
  members: SimMember[],
  _staleProfiles: SimProfile[],
  userId: string | null,
  workspaceId: string | null
): Role | null {
  if (!userId || !workspaceId) return null;
  const match = members.find(
    (m) =>
      m.workspaceId === workspaceId &&
      m.userId === userId &&
      m.status === 'Active'
  );
  return match?.role ?? null;
}

function simCanWriteWorkspaceContent(
  members: SimMember[],
  profiles: SimProfile[],
  userId: string | null,
  workspaceId: string
): boolean {
  const role = simGetWorkspaceRole(members, profiles, userId, workspaceId);
  return role === 'Owner' || role === 'Admin' || role === 'Editor';
}

function simCanRevokeInvitation(
  members: SimMember[],
  profiles: SimProfile[],
  actorId: string | null,
  inv: SimInvitation | undefined,
  nowMs: number
): { ok: true } | { ok: false; error: string } {
  if (!actorId) return { ok: false, error: 'Authentication required' };
  if (!inv) return { ok: false, error: 'Invitation not found' };

  const actorRole = simGetWorkspaceRole(
    members,
    profiles,
    actorId,
    inv.workspaceId
  );
  if (actorRole !== 'Owner' && actorRole !== 'Admin') {
    return {
      ok: false,
      error: 'Only workspace Owners and Admins can revoke invitations',
    };
  }
  if (inv.status === 'Accepted') {
    return {
      ok: false,
      error: 'Cannot revoke an invitation that has already been accepted',
    };
  }
  if (inv.status === 'Revoked') {
    return { ok: false, error: 'This invitation has already been revoked' };
  }
  if (inv.status === 'Expired' || inv.expiresAtMs <= nowMs) {
    return {
      ok: false,
      error: 'Cannot revoke an invitation that has already expired',
    };
  }
  return { ok: true };
}

test('[Simulated] active, suspended, removed, and cross-workspace membership isolation ignores stale profiles', () => {
  const members: SimMember[] = [
    { workspaceId: 'ws-a', userId: 'u-owner', role: 'Owner', status: 'Active' },
    { workspaceId: 'ws-a', userId: 'u-multi', role: 'Editor', status: 'Active' },
    { workspaceId: 'ws-b', userId: 'u-multi', role: 'Viewer', status: 'Active' },
    { workspaceId: 'ws-a', userId: 'u-suspended', role: 'Editor', status: 'Suspended' },
  ];

  // Stale profiles entries must NEVER grant access when suspended or removed
  const staleProfiles: SimProfile[] = [
    { id: 'u-suspended', workspaceId: 'ws-a', role: 'Editor' },
    { id: 'u-removed', workspaceId: 'ws-a', role: 'Admin' },
  ];

  assert.equal(simIsWorkspaceMember(members, staleProfiles, 'u-owner', 'ws-a'), true);
  assert.equal(simIsWorkspaceMember(members, staleProfiles, 'u-owner', 'ws-b'), false);

  // Multi-workspace user gets per-workspace roles
  assert.equal(simGetWorkspaceRole(members, staleProfiles, 'u-multi', 'ws-a'), 'Editor');
  assert.equal(simGetWorkspaceRole(members, staleProfiles, 'u-multi', 'ws-b'), 'Viewer');
  assert.equal(simCanWriteWorkspaceContent(members, staleProfiles, 'u-multi', 'ws-a'), true);
  assert.equal(simCanWriteWorkspaceContent(members, staleProfiles, 'u-multi', 'ws-b'), false);

  // Suspended and removed users are completely blocked despite stale profiles rows
  assert.equal(simIsWorkspaceMember(members, staleProfiles, 'u-suspended', 'ws-a'), false);
  assert.equal(simGetWorkspaceRole(members, staleProfiles, 'u-suspended', 'ws-a'), null);
  assert.equal(simCanWriteWorkspaceContent(members, staleProfiles, 'u-suspended', 'ws-a'), false);

  assert.equal(simIsWorkspaceMember(members, staleProfiles, 'u-removed', 'ws-a'), false);
  assert.equal(simGetWorkspaceRole(members, staleProfiles, 'u-removed', 'ws-a'), null);
  assert.equal(simCanWriteWorkspaceContent(members, staleProfiles, 'u-removed', 'ws-a'), false);
});

test('[Simulated] invitation revocation enforces role checks and rejects non-pending states', () => {
  const members: SimMember[] = [
    { workspaceId: 'ws-a', userId: 'u-admin', role: 'Admin', status: 'Active' },
    { workspaceId: 'ws-a', userId: 'u-editor', role: 'Editor', status: 'Active' },
    { workspaceId: 'ws-a', userId: 'u-viewer', role: 'Viewer', status: 'Active' },
  ];
  const now = 1_700_000_000_000;

  const pendingInv: SimInvitation = {
    id: 'inv-1',
    workspaceId: 'ws-a',
    invitedEmail: 'new@example.com',
    role: 'Editor',
    status: 'Pending',
    expiresAtMs: now + 86_400_000,
  };

  assert.deepEqual(
    simCanRevokeInvitation(members, [], 'u-admin', pendingInv, now),
    { ok: true }
  );
  assert.equal(
    simCanRevokeInvitation(members, [], 'u-editor', pendingInv, now).ok,
    false
  );
  assert.equal(
    simCanRevokeInvitation(members, [], 'u-viewer', pendingInv, now).ok,
    false
  );
  assert.equal(
    simCanRevokeInvitation(
      members,
      [],
      'u-admin',
      { ...pendingInv, status: 'Accepted' },
      now
    ).ok,
    false
  );
  assert.equal(
    simCanRevokeInvitation(
      members,
      [],
      'u-admin',
      { ...pendingInv, status: 'Revoked' },
      now
    ).ok,
    false
  );
  assert.equal(
    simCanRevokeInvitation(
      members,
      [],
      'u-admin',
      { ...pendingInv, expiresAtMs: now - 1000 },
      now
    ).ok,
    false
  );
});

test('[Static SQL Audit] Phase 3 migration enforces authoritative workspace_members RLS, safe search_path, least-privilege grants, and indexes', () => {
  const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
  const migrationFiles = fs.readdirSync(migrationsDir).sort();
  const phase2Idx = migrationFiles.indexOf('20261128050000_auth_onboarding_integrity.sql');
  const phase3Idx = migrationFiles.indexOf('20261128060000_unified_rls_hardening.sql');
  const phase4Idx = migrationFiles.indexOf('20261128070000_notification_reliability.sql');
  assert.ok(phase2Idx >= 0 && phase3Idx > phase2Idx && phase4Idx > phase3Idx);

  const sql = fs.readFileSync(
    path.join(migrationsDir, '20261128060000_unified_rls_hardening.sql'),
    'utf8'
  );

  // Authoritative helpers without profiles fallback
  const isMemberMatch = sql.match(
    /create or replace function public\.is_workspace_member[\s\S]*?as \$\$([\s\S]*?)\$\$;/i
  );
  assert.ok(isMemberMatch, 'is_workspace_member definition present');
  assert.match(isMemberMatch[1], /from public\.workspace_members/i);
  assert.match(isMemberMatch[1], /status = 'Active'/i);
  assert.doesNotMatch(isMemberMatch[1], /public\.profiles/i);

  const getRoleMatch = sql.match(
    /create or replace function public\.get_workspace_role[\s\S]*?as \$\$([\s\S]*?)\$\$;/i
  );
  assert.ok(getRoleMatch, 'get_workspace_role definition present');
  assert.match(getRoleMatch[1], /from public\.workspace_members/i);
  assert.match(getRoleMatch[1], /status = 'Active'/i);
  assert.doesNotMatch(getRoleMatch[1], /public\.profiles/i);

  // Every function defined in Phase 3 sets explicit search_path
  const fnCount = (sql.match(/create or replace function public\./gi) || []).length;
  const searchPathCount = (sql.match(/set search_path = public/gi) || []).length;
  assert.ok(fnCount >= 14);
  assert.equal(searchPathCount, fnCount);

  // Unified RLS on content_assets, campaigns, calendar_events uses helpers
  for (const table of ['content_assets', 'campaigns', 'calendar_events']) {
    const policyBlocks = sql.match(
      new RegExp(`create policy "[^"]+"\\s+on public\\.${table}\\b[^;]+;`, 'gi')
    );
    assert.ok(policyBlocks && policyBlocks.length === 4, `${table} has 4 policies`);
    for (const block of policyBlocks) {
      assert.match(
        block,
        /public\.(is_workspace_member|get_workspace_role)\(/i,
        `${table} policy uses helper`
      );
      assert.doesNotMatch(block, /from public\.profiles/i);
    }
  }

  // Least-privilege anon revocations across all 8 tables
  for (const table of [
    'workspaces',
    'profiles',
    'workspace_members',
    'workspace_invitations',
    'content_assets',
    'campaigns',
    'calendar_events',
    'notifications',
  ]) {
    assert.match(
      sql,
      new RegExp(`revoke all on public\\.${table} from anon, authenticated;`, 'i')
    );
  }

  // Column-level protections preserved
  assert.match(
    sql,
    /grant select, update \(name, industry, description\) on public\.workspaces to authenticated;/i
  );
  assert.match(
    sql,
    /grant select, update \(full_name\) on public\.profiles to authenticated;/i
  );
  assert.match(
    sql,
    /grant select \(\s*id,[\s\S]*?updated_at\s*\) on public\.workspace_invitations to authenticated;/i
  );
  assert.match(
    sql,
    /grant select, update \(is_read, read_at\), delete on public\.notifications to authenticated;/i
  );

  // Required indexes created
  for (const indexName of [
    'profiles_workspace_id_idx',
    'workspace_members_user_id_idx',
    'calendar_events_campaign_id_idx',
    'calendar_events_content_asset_id_idx',
    'workspace_invitations_pending_lower_email_idx',
  ]) {
    assert.match(sql, new RegExp(`create index if not exists ${indexName}`, 'i'));
  }

  // Revocation raises explicit errors instead of silent 0-row return
  assert.match(sql, /Cannot revoke an invitation that has already been accepted/i);
  assert.match(sql, /if not found then[\s\S]*?raise exception/i);
});
