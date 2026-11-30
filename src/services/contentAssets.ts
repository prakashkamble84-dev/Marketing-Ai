import { supabase } from '../lib/supabase';
import {
  ContentAsset,
  ContentAssetDbRow,
  ContentAssetFormInput,
  WorkspaceMemberContext,
  WorkspaceRole,
} from '../types/contentAsset';
import { mapDbRowToContentAsset } from '../utils/assetFilters';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

const VALID_ROLES: readonly WorkspaceRole[] = ['Owner', 'Admin', 'Editor', 'Viewer'];

function normalizeWorkspaceRole(value: unknown): WorkspaceRole {
  if (typeof value === 'string' && (VALID_ROLES as readonly string[]).includes(value)) {
    return value as WorkspaceRole;
  }
  return 'Viewer';
}

export async function fetchWorkspaceContext(
  userId: string
): Promise<WorkspaceMemberContext> {
  const client = requireSupabase();

  const { data: memberships, error: membersError } = await client
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', userId)
    .eq('status', 'Active')
    .order('created_at', { ascending: true });

  if (membersError) {
    throw new Error(membersError.message || 'Failed to load workspace membership.');
  }

  const activeRows = (memberships || []) as Array<{
    workspace_id: string;
    role: string;
  }>;

  if (activeRows.length === 0) {
    return { workspaceId: null, role: 'Viewer' };
  }

  let selected = activeRows[0];

  if (activeRows.length > 1) {
    const { data: profileData } = await client
      .from('profiles')
      .select('workspace_id')
      .eq('id', userId)
      .maybeSingle();

    const preferredWorkspaceId = (
      profileData as { workspace_id?: string | null } | null
    )?.workspace_id;
    if (preferredWorkspaceId) {
      const matched = activeRows.find(
        (row) => row.workspace_id === preferredWorkspaceId
      );
      if (matched) {
        selected = matched;
      }
    }
  }

  return {
    workspaceId: selected.workspace_id,
    role: normalizeWorkspaceRole(selected.role),
  };
}

export async function listContentAssets(
  workspaceId: string
): Promise<ContentAsset[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('content_assets')
    .select(
      'id, workspace_id, created_by, title, description, type, status, content, platform, created_at, updated_at'
    )
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load content assets.');
  }

  return ((data as ContentAssetDbRow[]) || []).map(mapDbRowToContentAsset);
}

export async function createContentAsset(
  workspaceId: string,
  userId: string,
  input: ContentAssetFormInput
): Promise<ContentAsset> {
  const client = requireSupabase();

  const payload = {
    workspace_id: workspaceId,
    created_by: userId,
    title: input.title.trim(),
    description: input.description.trim(),
    type: input.type,
    status: input.status,
    content: input.content.trim(),
    platform: input.platform.trim(),
  };

  const { data, error } = await client
    .from('content_assets')
    .insert(payload)
    .select(
      'id, workspace_id, created_by, title, description, type, status, content, platform, created_at, updated_at'
    )
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to create content asset.');
  }

  return mapDbRowToContentAsset(data as ContentAssetDbRow);
}

export async function updateContentAsset(
  assetId: string,
  workspaceId: string,
  input: ContentAssetFormInput
): Promise<ContentAsset> {
  const client = requireSupabase();

  const payload = {
    title: input.title.trim(),
    description: input.description.trim(),
    type: input.type,
    status: input.status,
    content: input.content.trim(),
    platform: input.platform.trim(),
  };

  const { data, error } = await client
    .from('content_assets')
    .update(payload)
    .eq('id', assetId)
    .eq('workspace_id', workspaceId)
    .select(
      'id, workspace_id, created_by, title, description, type, status, content, platform, created_at, updated_at'
    )
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update content asset.');
  }

  return mapDbRowToContentAsset(data as ContentAssetDbRow);
}

export async function deleteContentAsset(
  assetId: string,
  workspaceId: string
): Promise<void> {
  const client = requireSupabase();

  const { error } = await client
    .from('content_assets')
    .delete()
    .eq('id', assetId)
    .eq('workspace_id', workspaceId);

  if (error) {
    throw new Error(error.message || 'Failed to delete content asset.');
  }
}
