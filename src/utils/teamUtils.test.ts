import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canChangeMemberRole,
  canInviteMembers,
  canRemoveMember,
  getAllowedInviteRoles,
  getAssignableRolesForMember,
  getEffectiveInvitationStatus,
  isInvitationExpired,
  isLastOwner,
  mapDbInvitationToWorkspaceInvitation,
  mapDbMemberToTeamMember,
  mapDbRowToWorkspaceSettings,
  validateInvitationInput,
  validateWorkspaceSettingsInput,
} from './teamUtils';
import {
  TeamMember,
  TeamMemberRpcRow,
  WorkspaceDbRow,
  WorkspaceInvitation,
  WorkspaceInvitationDbRow,
} from '../types/team';

const sampleMembers: TeamMember[] = [
  {
    id: 'm-1',
    workspaceId: 'ws-1',
    userId: 'u-owner',
    name: 'Alice Owner',
    email: 'alice@studio.test',
    role: 'Owner',
    status: 'Active',
    joined: '2026-01-01',
  },
  {
    id: 'm-2',
    workspaceId: 'ws-1',
    userId: 'u-admin',
    name: 'Bob Admin',
    email: 'bob@studio.test',
    role: 'Admin',
    status: 'Active',
    joined: '2026-02-01',
  },
  {
    id: 'm-3',
    workspaceId: 'ws-1',
    userId: 'u-editor',
    name: 'Charlie Editor',
    email: 'charlie@studio.test',
    role: 'Editor',
    status: 'Active',
    joined: '2026-03-01',
  },
];

test('role permissions enforce Owner/Admin boundaries and protect the last Owner', () => {
  assert.equal(canInviteMembers('Owner'), true);
  assert.equal(canInviteMembers('Admin'), true);
  assert.equal(canInviteMembers('Editor'), false);
  assert.equal(canInviteMembers('Viewer'), false);

  assert.deepEqual(getAllowedInviteRoles('Owner'), ['Admin', 'Editor', 'Viewer']);
  assert.deepEqual(getAllowedInviteRoles('Admin'), ['Editor', 'Viewer']);
  assert.deepEqual(getAllowedInviteRoles('Editor'), []);

  // Last owner cannot be demoted or removed even by themselves
  assert.equal(isLastOwner(sampleMembers[0], sampleMembers), true);
  const demoteLastOwner = canChangeMemberRole('Owner', sampleMembers[0], 'Admin', sampleMembers);
  assert.equal(demoteLastOwner.allowed, false);
  const removeLastOwner = canRemoveMember('Owner', sampleMembers[0], sampleMembers, 'u-other');
  assert.equal(removeLastOwner.allowed, false);

  // Two owners allows demoting/removing one
  const twoOwnerMembers: TeamMember[] = [
    ...sampleMembers,
    {
      id: 'm-4',
      workspaceId: 'ws-1',
      userId: 'u-owner-2',
      name: 'Second Owner',
      email: 'owner2@studio.test',
      role: 'Owner',
      status: 'Active',
      joined: '2026-04-01',
    },
  ];
  assert.equal(isLastOwner(twoOwnerMembers[0], twoOwnerMembers), false);
  assert.equal(
    canChangeMemberRole('Owner', twoOwnerMembers[3], 'Admin', twoOwnerMembers).allowed,
    true
  );

  // Admin cannot modify Owner or another Admin, nor promote Editor to Admin/Owner
  assert.equal(
    canChangeMemberRole('Admin', sampleMembers[0], 'Editor', sampleMembers).allowed,
    false
  );
  assert.equal(
    canChangeMemberRole('Admin', sampleMembers[1], 'Editor', sampleMembers).allowed,
    false
  );
  assert.equal(
    canChangeMemberRole('Admin', sampleMembers[2], 'Admin', sampleMembers).allowed,
    false
  );
  assert.equal(
    canChangeMemberRole('Admin', sampleMembers[2], 'Viewer', sampleMembers).allowed,
    true
  );
  assert.deepEqual(getAssignableRolesForMember('Admin', sampleMembers[2], sampleMembers), [
    'Editor',
    'Viewer',
  ]);

  // Admin can remove Editor, not Owner/Admin; user cannot remove self
  assert.equal(
    canRemoveMember('Admin', sampleMembers[2], sampleMembers, 'u-admin').allowed,
    true
  );
  assert.equal(
    canRemoveMember('Admin', sampleMembers[0], sampleMembers, 'u-admin').allowed,
    false
  );
  assert.equal(
    canRemoveMember('Owner', sampleMembers[1], sampleMembers, 'u-admin').allowed,
    false
  );
});

test('invitation validation & status helpers handle duplicates, invalid emails, permissions, and expiration', () => {
  const existingInvites: WorkspaceInvitation[] = [
    {
      id: 'inv-1',
      workspaceId: 'ws-1',
      invitedEmail: 'pending@studio.test',
      role: 'Editor',
      status: 'Pending',
      invitedBy: 'u-owner',
      expiresAt: '2099-01-01T00:00:00.000Z',
      createdAt: '2026-11-01T00:00:00.000Z',
    },
    {
      id: 'inv-2',
      workspaceId: 'ws-1',
      invitedEmail: 'expired@studio.test',
      role: 'Viewer',
      status: 'Pending',
      invitedBy: 'u-owner',
      expiresAt: '2020-01-01T00:00:00.000Z',
      createdAt: '2020-01-01T00:00:00.000Z',
    },
  ];

  assert.equal(isInvitationExpired(existingInvites[0], new Date('2026-11-28T00:00:00Z')), false);
  assert.equal(isInvitationExpired(existingInvites[1], new Date('2026-11-28T00:00:00Z')), true);
  assert.equal(
    getEffectiveInvitationStatus(existingInvites[1], new Date('2026-11-28T00:00:00Z')),
    'Expired'
  );

  // Valid fresh invite
  assert.deepEqual(
    validateInvitationInput('new.person@studio.test', 'Editor', 'Admin', sampleMembers, existingInvites),
    {}
  );

  // Invalid email
  assert.ok(
    validateInvitationInput('not-an-email', 'Editor', 'Owner', sampleMembers, existingInvites).email
  );

  // Existing workspace member email (case-insensitive)
  assert.ok(
    validateInvitationInput('ALICE@studio.test', 'Editor', 'Owner', sampleMembers, existingInvites).email
  );

  // Duplicate active pending invite
  assert.ok(
    validateInvitationInput('PENDING@studio.test', 'Editor', 'Owner', sampleMembers, existingInvites).email
  );

  // Expired invite allows re-inviting
  assert.deepEqual(
    validateInvitationInput('expired@studio.test', 'Viewer', 'Owner', sampleMembers, existingInvites),
    {}
  );

  // Admin cannot invite Admin
  assert.ok(
    validateInvitationInput('someone@studio.test', 'Admin', 'Admin', sampleMembers, existingInvites).role
  );
});

test('workspace settings validation and DB mappers convert rows cleanly', () => {
  assert.ok(
    validateWorkspaceSettingsInput({ name: '   ', industry: 'Tech', description: '' }).name
  );
  assert.deepEqual(
    validateWorkspaceSettingsInput({ name: 'Acme Studio', industry: 'Marketing', description: 'Agency' }),
    {}
  );

  const memberRow: TeamMemberRpcRow = {
    id: 'm-99',
    workspace_id: 'ws-9',
    user_id: 'u-99',
    email: 'jordan@acme.test',
    full_name: 'Jordan Lee',
    role: 'Editor',
    status: 'Active',
    joined_at: '2026-11-15T12:30:00.000Z',
  };
  const mappedMember = mapDbMemberToTeamMember(memberRow);
  assert.equal(mappedMember.name, 'Jordan Lee');
  assert.equal(mappedMember.joined, '2026-11-15');
  assert.equal(mappedMember.isDemo, false);

  const invRow: WorkspaceInvitationDbRow = {
    id: 'inv-99',
    workspace_id: 'ws-9',
    invited_email: 'alex@acme.test',
    role: 'Viewer',
    status: 'Pending',
    invited_by: 'u-1',
    expires_at: '2026-12-05T00:00:00.000Z',
    created_at: '2026-11-28T00:00:00.000Z',
    invite_token: 'secret-once',
  };
  const mappedInv = mapDbInvitationToWorkspaceInvitation(invRow);
  assert.equal(mappedInv.invitedEmail, 'alex@acme.test');
  assert.equal(mappedInv.inviteToken, 'secret-once');
  assert.equal(mappedInv.isDemo, false);

  const wsRow: WorkspaceDbRow = {
    id: 'ws-9',
    name: 'Acme Studio',
    industry: 'Marketing',
    description: 'Full-service creative studio',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-11-28T00:00:00.000Z',
  };
  const mappedWs = mapDbRowToWorkspaceSettings(wsRow);
  assert.equal(mappedWs.name, 'Acme Studio');
  assert.equal(mappedWs.industry, 'Marketing');
  assert.equal(mappedWs.isDemo, false);
});
