import { WorkspaceRole } from '../types/contentAsset';
import {
  InvitableRole,
  InvitationStatus,
  TeamMember,
  TeamMemberRpcRow,
  WorkspaceDbRow,
  WorkspaceInvitation,
  WorkspaceInvitationDbRow,
  WorkspaceSettingsData,
} from '../types/team';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmailFormat(email: string): boolean {
  const clean = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

export function countActiveOwners(members: TeamMember[]): number {
  return members.filter((m) => m.role === 'Owner' && m.status === 'Active').length;
}

export function isLastOwner(member: TeamMember, members: TeamMember[]): boolean {
  return (
    member.role === 'Owner' &&
    member.status === 'Active' &&
    countActiveOwners(members) <= 1
  );
}

export function canInviteMembers(actorRole: WorkspaceRole): boolean {
  return actorRole === 'Owner' || actorRole === 'Admin';
}

export function getAllowedInviteRoles(actorRole: WorkspaceRole): InvitableRole[] {
  if (actorRole === 'Owner') {
    return ['Admin', 'Editor', 'Viewer'];
  }
  if (actorRole === 'Admin') {
    return ['Editor', 'Viewer'];
  }
  return [];
}

export function getAssignableRolesForMember(
  actorRole: WorkspaceRole,
  targetMember: TeamMember,
  allMembers: TeamMember[]
): WorkspaceRole[] {
  if (actorRole === 'Owner') {
    if (isLastOwner(targetMember, allMembers)) {
      return ['Owner'];
    }
    return ['Owner', 'Admin', 'Editor', 'Viewer'];
  }

  if (actorRole === 'Admin') {
    if (targetMember.role === 'Owner' || targetMember.role === 'Admin') {
      return [];
    }
    return ['Editor', 'Viewer'];
  }

  return [];
}

export function canChangeMemberRole(
  actorRole: WorkspaceRole,
  targetMember: TeamMember,
  nextRole: WorkspaceRole,
  allMembers: TeamMember[]
): { allowed: boolean; reason?: string } {
  if (!canInviteMembers(actorRole)) {
    return { allowed: false, reason: 'Only Owners and Admins can change roles.' };
  }

  if (targetMember.role === nextRole) {
    return { allowed: true };
  }

  if (isLastOwner(targetMember, allMembers) && nextRole !== 'Owner') {
    return {
      allowed: false,
      reason: 'Cannot demote the last active Owner of the workspace.',
    };
  }

  if (actorRole === 'Admin') {
    if (targetMember.role === 'Owner' || targetMember.role === 'Admin') {
      return {
        allowed: false,
        reason: 'Admins cannot modify Owner or other Admin roles.',
      };
    }
    if (nextRole === 'Owner' || nextRole === 'Admin') {
      return {
        allowed: false,
        reason: 'Only an Owner can promote members to Owner or Admin.',
      };
    }
  }

  return { allowed: true };
}

export function canRemoveMember(
  actorRole: WorkspaceRole,
  targetMember: TeamMember,
  allMembers: TeamMember[],
  currentUserId?: string | null
): { allowed: boolean; reason?: string } {
  if (!canInviteMembers(actorRole)) {
    return { allowed: false, reason: 'Only Owners and Admins can remove members.' };
  }

  if (isLastOwner(targetMember, allMembers)) {
    return {
      allowed: false,
      reason: 'Cannot remove the last active Owner from the workspace.',
    };
  }

  if (currentUserId && targetMember.userId === currentUserId) {
    return {
      allowed: false,
      reason: 'You cannot remove your own membership from this screen.',
    };
  }

  if (
    actorRole === 'Admin' &&
    (targetMember.role === 'Owner' || targetMember.role === 'Admin')
  ) {
    return {
      allowed: false,
      reason: 'Admins cannot remove Owners or other Admins.',
    };
  }

  return { allowed: true };
}

export function isInvitationExpired(
  invitation: Pick<WorkspaceInvitation, 'status' | 'expiresAt'>,
  now: Date = new Date()
): boolean {
  if (invitation.status === 'Expired') return true;
  if (invitation.status !== 'Pending') return false;
  const parsed = new Date(invitation.expiresAt);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() <= now.getTime();
}

export function getEffectiveInvitationStatus(
  invitation: Pick<WorkspaceInvitation, 'status' | 'expiresAt'>,
  now: Date = new Date()
): InvitationStatus {
  if (isInvitationExpired(invitation, now)) {
    return 'Expired';
  }
  return invitation.status;
}

export function validateInvitationInput(
  email: string,
  role: InvitableRole,
  actorRole: WorkspaceRole,
  existingMembers: TeamMember[],
  existingInvitations: WorkspaceInvitation[]
): { email?: string; role?: string } {
  const errors: { email?: string; role?: string } = {};
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmailFormat(cleanEmail)) {
    errors.email = 'Please enter a valid email address.';
  } else if (
    existingMembers.some((m) => normalizeEmail(m.email) === cleanEmail)
  ) {
    errors.email = 'This email already belongs to a workspace member.';
  } else if (
    existingInvitations.some(
      (inv) =>
        normalizeEmail(inv.invitedEmail) === cleanEmail &&
        getEffectiveInvitationStatus(inv) === 'Pending'
    )
  ) {
    errors.email = 'A pending invitation already exists for this email.';
  }

  const allowedRoles = getAllowedInviteRoles(actorRole);
  if (!allowedRoles.includes(role)) {
    errors.role = 'You do not have permission to assign that invitation role.';
  }

  return errors;
}

export function validateWorkspaceSettingsInput(input: {
  name: string;
  industry: string;
  description: string;
}): { name?: string; industry?: string; description?: string } {
  const errors: { name?: string; industry?: string; description?: string } = {};
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    errors.name = 'Workspace name is required.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Workspace name must be 100 characters or fewer.';
  }

  if (input.industry.trim().length > 120) {
    errors.industry = 'Industry must be 120 characters or fewer.';
  }

  if (input.description.trim().length > 2000) {
    errors.description = 'Description must be 2000 characters or fewer.';
  }

  return errors;
}

export function mapDbMemberToTeamMember(row: TeamMemberRpcRow): TeamMember {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    userId: row.user_id,
    name: row.full_name || row.email.split('@')[0] || 'Workspace Member',
    email: row.email || '',
    role: row.role,
    status: row.status,
    joined: row.joined_at ? row.joined_at.slice(0, 10) : '',
    isDemo: false,
  };
}

export function mapDbInvitationToWorkspaceInvitation(
  row: WorkspaceInvitationDbRow
): WorkspaceInvitation {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    invitedEmail: row.invited_email,
    role: row.role,
    status: row.status,
    invitedBy: row.invited_by ?? null,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    acceptedAt: row.accepted_at ?? null,
    revokedAt: row.revoked_at ?? null,
    inviteToken: row.invite_token,
    isDemo: false,
  };
}

export function mapDbRowToWorkspaceSettings(
  row: WorkspaceDbRow
): WorkspaceSettingsData {
  return {
    id: row.id,
    name: row.name,
    industry: row.industry ?? '',
    description: row.description ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDemo: false,
  };
}
