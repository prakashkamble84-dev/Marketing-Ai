import { supabase } from '../lib/supabase';
import { WorkspaceRole } from '../types/contentAsset';
import {
  InvitableRole,
  TeamMember,
  TeamMemberRpcRow,
  WorkspaceDbRow,
  WorkspaceInvitation,
  WorkspaceInvitationDbRow,
  WorkspaceSettingsData,
} from '../types/team';
import {
  mapDbInvitationToWorkspaceInvitation,
  mapDbMemberToTeamMember,
  mapDbRowToWorkspaceSettings,
  normalizeEmail,
} from '../utils/teamUtils';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

const INVITATION_SAFE_COLUMNS =
  'id, workspace_id, invited_email, role, status, invited_by, expires_at, accepted_at, revoked_at, created_at, updated_at';

const WORKSPACE_SAFE_COLUMNS =
  'id, name, industry, description, created_at, updated_at';

export async function listWorkspaceMembers(
  workspaceId: string
): Promise<TeamMember[]> {
  const client = requireSupabase();

  const { data, error } = await client.rpc('list_workspace_members', {
    p_workspace_id: workspaceId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to load workspace members.');
  }

  return ((data as TeamMemberRpcRow[]) || []).map(mapDbMemberToTeamMember);
}

export async function updateWorkspaceMemberRole(
  workspaceId: string,
  targetUserId: string,
  newRole: WorkspaceRole
): Promise<void> {
  const client = requireSupabase();

  const { error } = await client.rpc('update_workspace_member_role', {
    p_workspace_id: workspaceId,
    p_target_user_id: targetUserId,
    p_new_role: newRole,
  });

  if (error) {
    throw new Error(error.message || 'Failed to update member role.');
  }
}

export async function removeWorkspaceMember(
  workspaceId: string,
  targetUserId: string
): Promise<void> {
  const client = requireSupabase();

  const { error } = await client.rpc('remove_workspace_member', {
    p_workspace_id: workspaceId,
    p_target_user_id: targetUserId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to remove workspace member.');
  }
}

export async function listWorkspaceInvitations(
  workspaceId: string
): Promise<WorkspaceInvitation[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('workspace_invitations')
    .select(INVITATION_SAFE_COLUMNS)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load workspace invitations.');
  }

  return ((data as WorkspaceInvitationDbRow[]) || []).map(
    mapDbInvitationToWorkspaceInvitation
  );
}

export async function listIncomingInvitationsForEmail(
  email: string
): Promise<WorkspaceInvitation[]> {
  const client = requireSupabase();
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) return [];

  const { data, error } = await client
    .from('workspace_invitations')
    .select(INVITATION_SAFE_COLUMNS)
    .ilike('invited_email', cleanEmail)
    .eq('status', 'Pending')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to check pending invitations.');
  }

  return ((data as WorkspaceInvitationDbRow[]) || []).map(
    mapDbInvitationToWorkspaceInvitation
  );
}

export async function createWorkspaceInvitation(
  workspaceId: string,
  email: string,
  role: InvitableRole
): Promise<WorkspaceInvitation> {
  const client = requireSupabase();

  const { data, error } = await client.rpc('create_workspace_invitation', {
    p_workspace_id: workspaceId,
    p_email: normalizeEmail(email),
    p_role: role,
  });

  if (error) {
    throw new Error(error.message || 'Failed to create workspace invitation.');
  }

  const row = Array.isArray(data)
    ? (data[0] as WorkspaceInvitationDbRow | undefined)
    : (data as WorkspaceInvitationDbRow | null);

  if (!row) {
    throw new Error('Invitation could not be created.');
  }

  return mapDbInvitationToWorkspaceInvitation(row);
}

export async function revokeWorkspaceInvitation(
  invitationId: string
): Promise<void> {
  const client = requireSupabase();

  const { error } = await client.rpc('revoke_workspace_invitation', {
    p_invitation_id: invitationId,
  });

  if (error) {
    throw new Error(error.message || 'Failed to revoke invitation.');
  }
}

export async function acceptWorkspaceInvitation(params: {
  token?: string;
  invitationId?: string;
}): Promise<{ workspaceId: string; role: WorkspaceRole }> {
  const client = requireSupabase();

  const { data, error } = await client.rpc('accept_workspace_invitation', {
    p_token: params.token?.trim() || null,
    p_invitation_id: params.invitationId || null,
  });

  if (error) {
    throw new Error(error.message || 'Failed to accept invitation.');
  }

  const row = Array.isArray(data)
    ? (data[0] as { workspace_id: string; role: WorkspaceRole } | undefined)
    : (data as { workspace_id: string; role: WorkspaceRole } | null);

  if (!row?.workspace_id) {
    throw new Error('Invitation acceptance did not return workspace details.');
  }

  return {
    workspaceId: row.workspace_id,
    role: row.role,
  };
}

export async function fetchWorkspaceSettings(
  workspaceId: string
): Promise<WorkspaceSettingsData> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('workspaces')
    .select(WORKSPACE_SAFE_COLUMNS)
    .eq('id', workspaceId)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to load workspace settings.');
  }

  return mapDbRowToWorkspaceSettings(data as WorkspaceDbRow);
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  input: { name: string; industry: string; description: string }
): Promise<WorkspaceSettingsData> {
  const client = requireSupabase();

  const payload = {
    name: input.name.trim(),
    industry: input.industry.trim(),
    description: input.description.trim(),
  };

  const { data, error } = await client
    .from('workspaces')
    .update(payload)
    .eq('id', workspaceId)
    .select(WORKSPACE_SAFE_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to save workspace settings.');
  }

  return mapDbRowToWorkspaceSettings(data as WorkspaceDbRow);
}
