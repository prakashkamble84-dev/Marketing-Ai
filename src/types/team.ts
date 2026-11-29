import { WorkspaceRole } from './contentAsset';

export const WORKSPACE_ROLES: WorkspaceRole[] = ['Owner', 'Admin', 'Editor', 'Viewer'];
export const INVITABLE_ROLES = ['Admin', 'Editor', 'Viewer'] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export type MembershipStatus = 'Active' | 'Suspended' | 'Pending' | 'Demo';

export const INVITATION_STATUSES = [
  'Pending',
  'Accepted',
  'Revoked',
  'Expired',
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export interface TeamMember {
  id: string;
  workspaceId: string | null;
  userId: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  status: MembershipStatus;
  joined: string;
  isDemo?: boolean;
}

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string | null;
  invitedEmail: string;
  role: InvitableRole;
  status: InvitationStatus;
  invitedBy: string | null;
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string | null;
  revokedAt?: string | null;
  inviteToken?: string;
  isDemo?: boolean;
}

export interface WorkspaceSettingsData {
  id: string | null;
  name: string;
  industry: string;
  description: string;
  createdAt?: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface TeamMemberRpcRow {
  id: string;
  workspace_id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: WorkspaceRole;
  status: 'Active' | 'Suspended';
  joined_at: string;
}

export interface WorkspaceInvitationDbRow {
  id: string;
  workspace_id: string;
  invited_email: string;
  role: InvitableRole;
  status: InvitationStatus;
  invited_by: string;
  expires_at: string;
  accepted_at?: string | null;
  accepted_by?: string | null;
  revoked_at?: string | null;
  created_at: string;
  updated_at?: string;
  invite_token?: string;
}

export interface WorkspaceDbRow {
  id: string;
  name: string;
  industry: string;
  description: string;
  created_at: string;
  updated_at: string;
}
